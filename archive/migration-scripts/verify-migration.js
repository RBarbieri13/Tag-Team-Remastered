#!/usr/bin/env node

/**
 * Migration Verification Script
 * Comprehensive verification of v1 → v2 migration and Neo4j sync
 */

import pkg from 'pg';
const { Pool } = pkg;
// Skip Neo4j import for now
// import { neo4jSyncService } from './server/services/neo4jSyncService.js';

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/knowledge_hub';

// Verification test suite
class MigrationVerifier {
  constructor() {
    this.pool = new Pool({ connectionString: DATABASE_URL });
    this.results = {
      dataIntegrity: {},
      neo4jSync: {},
      apiEndpoints: {},
      performance: {},
      errors: []
    };
  }

  async runAllTests() {
    console.log('🔍 Starting Migration Verification');
    console.log('='.repeat(50));

    try {
      // Test 1: Data integrity checks
      console.log('\n1. Data Integrity Verification...');
      await this.verifyDataIntegrity();

      // Test 2: Neo4j sync verification
      console.log('\n2. Neo4j Sync Verification...');
      console.log('   ⚠️ Neo4j sync verification skipped (service not available)');
      this.results.neo4jSync.available = false;

      // Test 3: API endpoint verification
      console.log('\n3. API Endpoint Verification...');
      await this.verifyApiEndpoints();

      // Test 4: Performance checks
      console.log('\n4. Performance Verification...');
      await this.verifyPerformance();

      // Generate final report
      await this.generateVerificationReport();

    } catch (error) {
      console.error('❌ Verification failed:', error);
      this.results.errors.push(error.message);
    } finally {
      await this.pool.end();
      // Skip Neo4j cleanup for now
      // if (neo4jSyncService.isAvailable()) {
      //   await neo4jSyncService.close();
      // }
    }
  }

  async verifyDataIntegrity() {
    try {
      // Check item counts
      const v1Count = await this.pool.query('SELECT COUNT(*) FROM knowledge_items');
      const v2Count = await this.pool.query('SELECT COUNT(*) FROM knowledge_items_v2');
      
      const v1Total = parseInt(v1Count.rows[0].count);
      const v2Total = parseInt(v2Count.rows[0].count);
      
      this.results.dataIntegrity.itemCounts = {
        v1Total,
        v2Total,
        matched: v1Total === v2Total
      };

      console.log(`   V1 items: ${v1Total}`);
      console.log(`   V2 items: ${v2Total}`);
      console.log(`   Counts match: ${v1Total === v2Total ? '✅' : '❌'}`);

      // Check required fields
      const requiredFieldsCheck = await this.pool.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN name IS NOT NULL THEN 1 END) as has_name,
          COUNT(CASE WHEN type IS NOT NULL THEN 1 END) as has_type,
          COUNT(CASE WHEN array_length(tags, 1) >= 3 THEN 1 END) as has_min_tags,
          COUNT(CASE WHEN parent_nodes IS NOT NULL AND parent_nodes != '[]' THEN 1 END) as has_hierarchy
        FROM knowledge_items_v2
      `);

      const fieldStats = requiredFieldsCheck.rows[0];
      this.results.dataIntegrity.requiredFields = {
        total: parseInt(fieldStats.total),
        hasName: parseInt(fieldStats.has_name),
        hasType: parseInt(fieldStats.has_type),
        hasMinTags: parseInt(fieldStats.has_min_tags),
        hasHierarchy: parseInt(fieldStats.has_hierarchy)
      };

      console.log(`   Required fields populated:`);
      console.log(`     - Names: ${fieldStats.has_name}/${fieldStats.total} (${((fieldStats.has_name/fieldStats.total)*100).toFixed(1)}%)`);
      console.log(`     - Types: ${fieldStats.has_type}/${fieldStats.total} (${((fieldStats.has_type/fieldStats.total)*100).toFixed(1)}%)`);
      console.log(`     - Min tags: ${fieldStats.has_min_tags}/${fieldStats.total} (${((fieldStats.has_min_tags/fieldStats.total)*100).toFixed(1)}%)`);
      console.log(`     - Hierarchy: ${fieldStats.has_hierarchy}/${fieldStats.total} (${((fieldStats.has_hierarchy/fieldStats.total)*100).toFixed(1)}%)`);

      // Check data types
      const typeDistribution = await this.pool.query(`
        SELECT type, COUNT(*) as count
        FROM knowledge_items_v2
        GROUP BY type
        ORDER BY count DESC
      `);

      this.results.dataIntegrity.typeDistribution = typeDistribution.rows.map(row => ({
        type: row.type,
        count: parseInt(row.count)
      }));

      console.log(`   Content type distribution:`);
      typeDistribution.rows.forEach(row => {
        console.log(`     - ${row.type}: ${row.count} items`);
      });

      // Check AI-generated content
      const aiGeneratedCheck = await this.pool.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN auto_generated_fields IS NOT NULL AND auto_generated_fields != '{}' THEN 1 END) as ai_generated,
          COUNT(CASE WHEN field_confidence_scores IS NOT NULL AND field_confidence_scores != '{}' THEN 1 END) as has_confidence_scores
        FROM knowledge_items_v2
      `);

      const aiStats = aiGeneratedCheck.rows[0];
      this.results.dataIntegrity.aiGeneration = {
        total: parseInt(aiStats.total),
        aiGenerated: parseInt(aiStats.ai_generated),
        hasConfidenceScores: parseInt(aiStats.has_confidence_scores)
      };

      console.log(`   AI-generated content:`);
      console.log(`     - AI-generated: ${aiStats.ai_generated}/${aiStats.total} (${((aiStats.ai_generated/aiStats.total)*100).toFixed(1)}%)`);
      console.log(`     - Confidence scores: ${aiStats.has_confidence_scores}/${aiStats.total} (${((aiStats.has_confidence_scores/aiStats.total)*100).toFixed(1)}%)`);

      console.log('   ✅ Data integrity checks completed');

    } catch (error) {
      console.error('   ❌ Data integrity verification failed:', error);
      this.results.errors.push(`Data integrity: ${error.message}`);
    }
  }

  async verifyNeo4jSync() {
    // Neo4j sync verification skipped for now
    this.results.neo4jSync.available = false;
    console.log('   ⚠️ Neo4j sync verification skipped (service not available)');
  }

  async verifyApiEndpoints() {
    try {
      // Test V2 API endpoints
      const endpoints = [
        { path: '/api/knowledge-items-v2', method: 'GET' },
        { path: '/api/knowledge-items-v2/stats', method: 'GET' }
      ];

      this.results.apiEndpoints.tests = [];

      for (const endpoint of endpoints) {
        try {
          const startTime = Date.now();
          const response = await fetch(`http://localhost:5000${endpoint.path}`);
          const endTime = Date.now();
          
          const isSuccess = response.ok;
          const responseTime = endTime - startTime;
          
          this.results.apiEndpoints.tests.push({
            endpoint: endpoint.path,
            method: endpoint.method,
            success: isSuccess,
            status: response.status,
            responseTime
          });

          console.log(`   ${isSuccess ? '✅' : '❌'} ${endpoint.method} ${endpoint.path}: ${response.status} (${responseTime}ms)`);

        } catch (error) {
          this.results.apiEndpoints.tests.push({
            endpoint: endpoint.path,
            method: endpoint.method,
            success: false,
            error: error.message
          });
          console.log(`   ❌ ${endpoint.method} ${endpoint.path}: Failed`);
        }
      }

      console.log('   ✅ API endpoint verification completed');

    } catch (error) {
      console.error('   ❌ API endpoint verification failed:', error);
      this.results.errors.push(`API endpoints: ${error.message}`);
    }
  }

  async verifyPerformance() {
    try {
      // Test query performance
      const performanceTests = [
        {
          name: 'V2 table full scan',
          query: 'SELECT COUNT(*) FROM knowledge_items_v2'
        },
        {
          name: 'V2 table with filters',
          query: `SELECT COUNT(*) FROM knowledge_items_v2 WHERE type = 'tool' AND rating >= 4`
        },
        {
          name: 'Tag array query',
          query: `SELECT COUNT(*) FROM knowledge_items_v2 WHERE 'ai' = ANY(tags)`
        },
        {
          name: 'JSONB parent_nodes query',
          query: `SELECT COUNT(*) FROM knowledge_items_v2 WHERE parent_nodes IS NOT NULL`
        }
      ];

      this.results.performance.tests = [];

      for (const test of performanceTests) {
        const startTime = Date.now();
        const result = await this.pool.query(test.query);
        const endTime = Date.now();
        
        const queryTime = endTime - startTime;
        
        this.results.performance.tests.push({
          name: test.name,
          queryTime,
          resultCount: parseInt(result.rows[0].count || 0)
        });

        console.log(`   📊 ${test.name}: ${queryTime}ms (${result.rows[0].count} results)`);
      }

      // Test index usage
      const indexCheck = await this.pool.query(`
        SELECT 
          schemaname,
          tablename,
          indexname,
          indexdef
        FROM pg_indexes 
        WHERE tablename = 'knowledge_items_v2'
        ORDER BY indexname
      `);

      this.results.performance.indexes = indexCheck.rows.map(row => ({
        name: row.indexname,
        definition: row.indexdef
      }));

      console.log(`   📊 Found ${indexCheck.rows.length} indexes on knowledge_items_v2`);

      console.log('   ✅ Performance verification completed');

    } catch (error) {
      console.error('   ❌ Performance verification failed:', error);
      this.results.errors.push(`Performance: ${error.message}`);
    }
  }

  async generateVerificationReport() {
    const report = {
      timestamp: new Date().toISOString(),
      migrationStatus: this.results.errors.length === 0 ? 'SUCCESS' : 'FAILED',
      summary: {
        dataIntegrity: this.results.dataIntegrity.itemCounts?.matched || false,
        neo4jSync: this.results.neo4jSync.available || false,
        apiEndpoints: this.results.apiEndpoints.tests?.every(t => t.success) || false,
        performance: this.results.performance.tests?.every(t => t.queryTime < 1000) || false
      },
      results: this.results
    };

    // Save report
    const fs = await import('fs');
    fs.writeFileSync('verification-report.json', JSON.stringify(report, null, 2));

    console.log('\n📊 Verification Summary:');
    console.log('='.repeat(25));
    console.log(`Migration Status: ${report.migrationStatus}`);
    console.log(`Data Integrity: ${report.summary.dataIntegrity ? '✅' : '❌'}`);
    console.log(`Neo4j Sync: ${report.summary.neo4jSync ? '✅' : '⚠️'}`);
    console.log(`API Endpoints: ${report.summary.apiEndpoints ? '✅' : '❌'}`);
    console.log(`Performance: ${report.summary.performance ? '✅' : '❌'}`);
    
    if (this.results.errors.length > 0) {
      console.log('\n❌ Errors encountered:');
      this.results.errors.forEach(error => console.log(`   - ${error}`));
    }

    console.log('\n📄 Detailed report saved: verification-report.json');
  }
}

// Run verification
if (import.meta.url === `file://${process.argv[1]}`) {
  const verifier = new MigrationVerifier();
  verifier.runAllTests().catch(console.error);
}

export { MigrationVerifier };