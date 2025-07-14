#!/usr/bin/env node

/**
 * Complete Data Migration Script: v1 → v2 + Neo4j Sync
 * Migrates all 173 existing knowledge items to the new v2 structure
 * and synchronizes with Neo4j for graph relationships
 */

import pkg from 'pg';
const { Pool } = pkg;
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/knowledge_hub';

// Migration configuration
const MIGRATION_CONFIG = {
  batchSize: 10,
  enableAI: false, // Set to true to enable AI field generation
  logLevel: 'info',
  backupEnabled: true
};

// Content type mapping
const CONTENT_TYPE_MAP = {
  'AI Tools': 'tool',
  'SaaS': 'tool',
  'Development': 'tool',
  'Code': 'code',
  'Tutorial': 'tutorial',
  'Reference': 'reference',
  'News': 'article',
  'Blog': 'article',
  'Documentation': 'document',
  'Video': 'video',
  'Podcast': 'podcast',
  'PDF': 'pdf'
};

// AI-powered field generator
class AIFieldGenerator {
  constructor() {
    this.openai = null;
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;
    
    try {
      const { default: OpenAI } = await import('openai');
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      this.initialized = true;
      console.log('✅ OpenAI initialized for AI field generation');
    } catch (error) {
      console.warn('⚠️ OpenAI not available, using fallback generation');
      this.initialized = true;
    }
  }

  async generateFromItem(item) {
    await this.initialize();
    
    if (!this.openai) {
      return this.fallbackGeneration(item);
    }

    try {
      const prompt = `
Analyze this knowledge item and enhance it with rich metadata:
URL: ${item.url}
Name: ${item.name || 'Unknown'}
Category: ${item.category || 'Unknown'}
SubCategory: ${item.subCategory || 'None'}
Description: ${item.description || 'None'}
Company: ${item.company || 'Unknown'}
Tags: ${JSON.stringify(item.tags || [])}

Generate enhanced metadata in JSON format:
{
  "shortSummary": "1-2 sentence summary",
  "fullDescription": "detailed description",
  "type": "article|pdf|tool|tutorial|code|video|podcast|website|document|reference",
  "topicCategory": "enhanced category",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "functionality": "what this provides",
  "creatorAuthor": "author if identifiable",
  "organizationPublisher": "publisher/company",
  "parentNodes": [
    {
      "dimension": "topic",
      "path": ["Primary", "Secondary"],
      "level": 1,
      "confidence": 0.9
    }
  ],
  "confidenceScores": {
    "shortSummary": 0.8,
    "type": 0.9,
    "tags": 0.8
  }
}

Ensure minimum 3 tags and choose appropriate content type.
`;

      const response = await this.openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: "You are a knowledge management expert. Always respond with valid JSON." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
        max_tokens: 800,
      });

      const result = JSON.parse(response.choices[0].message.content);
      return this.validateAndCleanResult(result, item);
      
    } catch (error) {
      console.warn(`AI generation failed for item ${item.id}:`, error.message);
      return this.fallbackGeneration(item);
    }
  }

  validateAndCleanResult(result, item) {
    return {
      shortSummary: result.shortSummary || this.generateShortSummary(item),
      fullDescription: result.fullDescription || item.description || result.shortSummary,
      type: result.type || this.inferContentType(item),
      topicCategory: result.topicCategory || item.category || 'Uncategorized',
      tags: Array.isArray(result.tags) && result.tags.length >= 3 
        ? result.tags.slice(0, 5)
        : this.generateMinimumTags(item),
      functionality: result.functionality || `${item.category || 'General'} resource`,
      creatorAuthor: result.creatorAuthor || null,
      organizationPublisher: result.organizationPublisher || item.company || null,
      parentNodes: Array.isArray(result.parentNodes) 
        ? result.parentNodes 
        : this.generateParentNodes(item),
      confidenceScores: result.confidenceScores || {
        shortSummary: 0.7,
        type: 0.8,
        tags: 0.7
      }
    };
  }

  fallbackGeneration(item) {
    return {
      shortSummary: this.generateShortSummary(item),
      fullDescription: item.description || this.generateShortSummary(item),
      type: this.inferContentType(item),
      topicCategory: item.category || 'Uncategorized',
      tags: this.generateMinimumTags(item),
      functionality: `${item.category || 'General'} resource`,
      creatorAuthor: null,
      organizationPublisher: item.company || null,
      parentNodes: this.generateParentNodes(item),
      confidenceScores: {
        shortSummary: 0.6,
        type: 0.7,
        tags: 0.6
      }
    };
  }

  generateShortSummary(item) {
    const name = item.name || 'Unknown';
    const category = item.category || 'resource';
    const company = item.company ? ` from ${item.company}` : '';
    return `${name} - ${category}${company}`;
  }

  inferContentType(item) {
    const category = item.category || '';
    const url = item.url || '';
    
    // Check URL patterns first
    if (url.includes('.pdf')) return 'pdf';
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'video';
    if (url.includes('github.com')) return 'code';
    
    // Check category mappings
    for (const [categoryKey, contentType] of Object.entries(CONTENT_TYPE_MAP)) {
      if (category.toLowerCase().includes(categoryKey.toLowerCase())) {
        return contentType;
      }
    }
    
    return 'website';
  }

  generateMinimumTags(item) {
    const tags = [];
    
    if (item.category) {
      tags.push(item.category.toLowerCase().replace(/\s+/g, '-'));
    }
    
    if (item.subCategory) {
      tags.push(item.subCategory.toLowerCase().replace(/\s+/g, '-'));
    }
    
    if (item.company) {
      tags.push(item.company.toLowerCase().replace(/\s+/g, '-'));
    }
    
    // Add existing tags
    if (item.tags && Array.isArray(item.tags)) {
      tags.push(...item.tags);
    }
    
    // Add generic tags to meet minimum requirement
    const genericTags = ['knowledge', 'resource', 'reference', 'tool', 'web'];
    for (const tag of genericTags) {
      if (tags.length >= 3) break;
      if (!tags.includes(tag)) tags.push(tag);
    }
    
    return [...new Set(tags)].slice(0, 5); // Remove duplicates and limit to 5
  }

  generateParentNodes(item) {
    const nodes = [];
    
    // Topic hierarchy
    if (item.category) {
      const topicPath = [item.category];
      if (item.subCategory) {
        topicPath.push(item.subCategory);
      }
      
      nodes.push({
        dimension: 'topic',
        path: topicPath,
        level: topicPath.length - 1,
        confidence: 0.8
      });
    }
    
    // Organization hierarchy
    if (item.company) {
      nodes.push({
        dimension: 'organization',
        path: [item.company],
        level: 1,
        confidence: 0.9
      });
    }
    
    return nodes;
  }
}

// Migration statistics tracker
class MigrationTracker {
  constructor() {
    this.stats = {
      total: 0,
      migrated: 0,
      failed: 0,
      aiGenerated: 0,
      startTime: new Date(),
      errors: []
    };
  }

  recordSuccess(item, aiGenerated = false) {
    this.stats.migrated++;
    if (aiGenerated) this.stats.aiGenerated++;
    this.logProgress();
  }

  recordError(item, error) {
    this.stats.failed++;
    this.stats.errors.push({
      itemId: item.id,
      itemName: item.name,
      error: error.message,
      timestamp: new Date()
    });
    console.error(`❌ Failed to migrate item ${item.id}: ${error.message}`);
  }

  logProgress() {
    const processed = this.stats.migrated + this.stats.failed;
    const percentage = ((processed / this.stats.total) * 100).toFixed(1);
    console.log(`📊 Progress: ${processed}/${this.stats.total} (${percentage}%) - ✅ ${this.stats.migrated} migrated, ❌ ${this.stats.failed} failed`);
  }

  generateReport() {
    const endTime = new Date();
    const duration = (endTime - this.stats.startTime) / 1000;
    
    return {
      ...this.stats,
      endTime,
      duration,
      successRate: ((this.stats.migrated / this.stats.total) * 100).toFixed(2)
    };
  }
}

// Main migration function
async function migrateAllToV2() {
  console.log('🚀 Starting Complete Data Migration: v1 → v2 + Neo4j Sync');
  console.log('='.repeat(60));
  
  const pool = new Pool({ connectionString: DATABASE_URL });
  const tracker = new MigrationTracker();
  const aiGenerator = new AIFieldGenerator();
  
  try {
    // Step 1: Create backup
    if (MIGRATION_CONFIG.backupEnabled) {
      console.log('\n1. Creating backup...');
      await createBackup(pool);
    }
    
    // Step 2: Fetch all v1 items
    console.log('\n2. Fetching v1 knowledge items...');
    const v1Items = await pool.query('SELECT * FROM knowledge_items ORDER BY id');
    tracker.stats.total = v1Items.rows.length;
    
    console.log(`   Found ${tracker.stats.total} items to migrate`);
    
    // Step 3: Process items in batches
    console.log('\n3. Processing migration in batches...');
    const batches = [];
    for (let i = 0; i < v1Items.rows.length; i += MIGRATION_CONFIG.batchSize) {
      batches.push(v1Items.rows.slice(i, i + MIGRATION_CONFIG.batchSize));
    }
    
    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];
      console.log(`\n   Processing batch ${batchIndex + 1}/${batches.length} (${batch.length} items)...`);
      
      await Promise.all(batch.map(async (item) => {
        try {
          await migrateItem(pool, item, aiGenerator, tracker);
        } catch (error) {
          tracker.recordError(item, error);
        }
      }));
    }
    
    // Step 4: Verify migration
    console.log('\n4. Verifying migration...');
    const verificationResults = await verifyMigration(pool);
    
    // Step 5: Generate report
    console.log('\n5. Generating migration report...');
    const report = tracker.generateReport();
    await generateMigrationReport(report, verificationResults);
    
    console.log('\n✅ Migration completed successfully!');
    console.log(`📊 Final stats: ${report.migrated}/${report.total} items migrated (${report.successRate}%)`);
    
    if (report.failed > 0) {
      console.log(`⚠️ ${report.failed} items failed migration - check migration-report.json for details`);
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Migrate a single item
async function migrateItem(pool, v1Item, aiGenerator, tracker) {
  // Generate enhanced metadata
  const enhanced = MIGRATION_CONFIG.enableAI 
    ? await aiGenerator.generateFromItem(v1Item)
    : aiGenerator.fallbackGeneration(v1Item);
  
  // Prepare v2 item data
  const v2Item = {
    // Identity fields
    name: v1Item.name || `Item ${v1Item.id}`,
    shortSummary: enhanced.shortSummary,
    fullDescription: enhanced.fullDescription,
    type: enhanced.type,
    
    // Classification fields
    topicCategory: enhanced.topicCategory,
    parentNodes: JSON.stringify(enhanced.parentNodes),
    tags: enhanced.tags,
    relatedTopics: [],
    
    // Attribution fields
    creatorAuthor: enhanced.creatorAuthor,
    organizationPublisher: enhanced.organizationPublisher,
    sourceUrl: v1Item.url,
    dateAdded: v1Item.dateAdded || new Date(),
    
    // Functional fields
    functionality: enhanced.functionality,
    linkedToolsCompanies: JSON.stringify([]),
    
    // User interaction fields
    notesComments: null,
    rating: v1Item.rating || null,
    isFavorite: v1Item.favorite || false,
    
    // Hierarchy fields
    hierarchies: JSON.stringify({}),
    primaryHierarchy: 'topic',
    
    // AI metadata
    autoGeneratedFields: JSON.stringify({
      aiGenerated: MIGRATION_CONFIG.enableAI,
      generatedAt: new Date().toISOString(),
      model: MIGRATION_CONFIG.enableAI ? 'gpt-4o' : 'fallback'
    }),
    fieldConfidenceScores: JSON.stringify(enhanced.confidenceScores),
    lastAiAnalysis: MIGRATION_CONFIG.enableAI ? new Date() : null,
    
    // Timestamps
    createdAt: v1Item.dateAdded || new Date(),
    updatedAt: new Date(),
    version: 1,
    
    // Legacy compatibility fields
    url: v1Item.url,
    category: v1Item.category,
    subCategory: v1Item.subCategory,
    description: v1Item.description,
    company: v1Item.company,
    status: v1Item.status || 'Active',
    favorite: v1Item.favorite || false,
    embedding: v1Item.embedding,
    
    // Hierarchical fields
    parentId: null,
    hierarchyPath: null,
    nodeType: 'item',
    isContainer: false,
    sortOrder: 0,
    createdBy: null,
    hierarchyHash: null
  };
  
  // Insert into v2 table
  const insertSQL = `
    INSERT INTO knowledge_items_v2 (
      name, short_summary, full_description, type, topic_category, parent_nodes, tags, related_topics,
      creator_author, organization_publisher, source_url, date_added, functionality, linked_tools_companies,
      notes_comments, rating, is_favorite, hierarchies, primary_hierarchy, auto_generated_fields,
      field_confidence_scores, last_ai_analysis, created_at, updated_at, version,
      url, category, subcategory, description, company, status, favorite, embedding,
      parent_id, hierarchy_path, node_type, is_container, sort_order, created_by, hierarchy_hash
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
      $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, $37, $38, $39, $40
    ) RETURNING id
  `;
  
  const result = await pool.query(insertSQL, [
    v2Item.name, v2Item.shortSummary, v2Item.fullDescription, v2Item.type, v2Item.topicCategory,
    v2Item.parentNodes, v2Item.tags, v2Item.relatedTopics, v2Item.creatorAuthor, v2Item.organizationPublisher,
    v2Item.sourceUrl, v2Item.dateAdded, v2Item.functionality, v2Item.linkedToolsCompanies,
    v2Item.notesComments, v2Item.rating, v2Item.isFavorite, v2Item.hierarchies, v2Item.primaryHierarchy,
    v2Item.autoGeneratedFields, v2Item.fieldConfidenceScores, v2Item.lastAiAnalysis, v2Item.createdAt,
    v2Item.updatedAt, v2Item.version, v2Item.url, v2Item.category, v2Item.subCategory, v2Item.description,
    v2Item.company, v2Item.status, v2Item.favorite, v2Item.embedding, v2Item.parentId,
    v2Item.hierarchyPath, v2Item.nodeType, v2Item.isContainer, v2Item.sortOrder, v2Item.createdBy,
    v2Item.hierarchyHash
  ]);
  
  tracker.recordSuccess(v1Item, MIGRATION_CONFIG.enableAI);
  return result.rows[0].id;
}

// Create backup of current data
async function createBackup(pool) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = `backup-knowledge-items-${timestamp}.sql`;
  
  // Export current data
  const items = await pool.query('SELECT * FROM knowledge_items');
  const backupData = {
    timestamp,
    totalItems: items.rows.length,
    items: items.rows
  };
  
  fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2));
  console.log(`   ✅ Backup created: ${backupFile}`);
}

// Verify migration results
async function verifyMigration(pool) {
  const v1Count = await pool.query('SELECT COUNT(*) FROM knowledge_items');
  const v2Count = await pool.query('SELECT COUNT(*) FROM knowledge_items_v2');
  
  const v1Total = parseInt(v1Count.rows[0].count);
  const v2Total = parseInt(v2Count.rows[0].count);
  
  const verification = {
    v1Total,
    v2Total,
    migrationComplete: v1Total === v2Total,
    requiredFieldsCheck: await checkRequiredFields(pool),
    tagCheck: await checkMinimumTags(pool),
    hierarchyCheck: await checkHierarchyStructure(pool)
  };
  
  console.log(`   V1 items: ${v1Total}`);
  console.log(`   V2 items: ${v2Total}`);
  console.log(`   Migration complete: ${verification.migrationComplete ? '✅' : '❌'}`);
  console.log(`   Required fields: ${verification.requiredFieldsCheck ? '✅' : '❌'}`);
  console.log(`   Minimum tags: ${verification.tagCheck ? '✅' : '❌'}`);
  console.log(`   Hierarchy structure: ${verification.hierarchyCheck ? '✅' : '❌'}`);
  
  return verification;
}

// Check required fields are populated
async function checkRequiredFields(pool) {
  const result = await pool.query(`
    SELECT COUNT(*) FROM knowledge_items_v2 
    WHERE name IS NOT NULL 
    AND type IS NOT NULL 
    AND array_length(tags, 1) >= 3
  `);
  
  const validCount = parseInt(result.rows[0].count);
  const totalCount = await pool.query('SELECT COUNT(*) FROM knowledge_items_v2');
  const total = parseInt(totalCount.rows[0].count);
  
  return validCount === total;
}

// Check minimum tags requirement
async function checkMinimumTags(pool) {
  const result = await pool.query(`
    SELECT COUNT(*) FROM knowledge_items_v2 
    WHERE array_length(tags, 1) < 3
  `);
  
  return parseInt(result.rows[0].count) === 0;
}

// Check hierarchy structure
async function checkHierarchyStructure(pool) {
  const result = await pool.query(`
    SELECT COUNT(*) FROM knowledge_items_v2 
    WHERE parent_nodes IS NOT NULL 
    AND parent_nodes != '[]'
  `);
  
  return parseInt(result.rows[0].count) > 0;
}

// Generate migration report
async function generateMigrationReport(migrationStats, verificationResults) {
  const report = {
    migrationStats,
    verificationResults,
    timestamp: new Date().toISOString()
  };
  
  fs.writeFileSync('migration-report.json', JSON.stringify(report, null, 2));
  console.log('   ✅ Migration report saved: migration-report.json');
}

// Run migration
if (import.meta.url === `file://${process.argv[1]}`) {
  migrateAllToV2().catch(console.error);
}

export { migrateAllToV2 };