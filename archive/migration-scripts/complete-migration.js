#!/usr/bin/env node

/**
 * Complete Migration: Fix remaining items and final verification
 */

import pkg from 'pg';
const { Pool } = pkg;

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/knowledge_hub';

async function completeMigration() {
  console.log('🚀 Completing Final Migration Steps');
  console.log('='.repeat(40));
  
  const pool = new Pool({ connectionString: DATABASE_URL });
  
  try {
    // Get current counts
    const v1Count = await pool.query('SELECT COUNT(*) FROM knowledge_items');
    const v2Count = await pool.query('SELECT COUNT(*) FROM knowledge_items_v2');
    
    console.log(`\n📊 Current Status:`);
    console.log(`   V1 items: ${v1Count.rows[0].count}`);
    console.log(`   V2 items: ${v2Count.rows[0].count}`);
    
    const remainingItems = parseInt(v1Count.rows[0].count) - parseInt(v2Count.rows[0].count);
    
    if (remainingItems > 0) {
      console.log(`\n🔧 Fixing ${remainingItems} remaining items...`);
      
      // Get items that haven't been migrated
      const unmigrated = await pool.query(`
        SELECT v1.* 
        FROM knowledge_items v1 
        LEFT JOIN knowledge_items_v2 v2 ON v1.url = v2.url 
        WHERE v2.id IS NULL
      `);
      
      console.log(`Found ${unmigrated.rows.length} unmigrated items`);
      
      for (const item of unmigrated.rows) {
        console.log(`\n🔧 Processing item ${item.id}: ${item.name}`);
        
        // Parse tags more carefully
        let tags = ['knowledge', 'resource', 'web']; // Default fallback
        
        if (item.tags) {
          try {
            if (typeof item.tags === 'string') {
              // Handle potential malformed JSON
              let cleanTags = item.tags;
              if (cleanTags.startsWith('"') && cleanTags.endsWith('"')) {
                cleanTags = cleanTags.slice(1, -1); // Remove surrounding quotes
              }
              cleanTags = cleanTags.replace(/\\"/g, '"'); // Unescape quotes
              
              const parsed = JSON.parse(cleanTags);
              if (Array.isArray(parsed)) {
                tags = parsed;
              }
            } else if (Array.isArray(item.tags)) {
              tags = item.tags;
            }
          } catch (e) {
            console.warn(`   ⚠️ Failed to parse tags for item ${item.id}, using fallback: ${e.message}`);
          }
        }
        
        // Ensure minimum 3 tags
        while (tags.length < 3) {
          const fallbackTags = ['knowledge', 'resource', 'web', 'tool', 'platform', 'reference'];
          const nextTag = fallbackTags.find(tag => !tags.includes(tag));
          if (nextTag) {
            tags.push(nextTag);
          } else {
            break;
          }
        }
        
        // Ensure tags are strings and clean
        tags = tags.filter(tag => typeof tag === 'string' && tag.trim().length > 0);
        
        // Determine content type
        let contentType = 'website';
        if (item.category) {
          const category = item.category.toLowerCase();
          if (category.includes('ai') || category.includes('tool')) {
            contentType = 'tool';
          } else if (category.includes('saas')) {
            contentType = 'tool';
          } else if (category.includes('code')) {
            contentType = 'code';
          } else if (category.includes('video')) {
            contentType = 'video';
          } else if (category.includes('pdf')) {
            contentType = 'pdf';
          }
        }
        
        // Fix rating
        let rating = item.rating;
        if (rating === 0 || rating < 1 || rating > 5 || rating === null) {
          rating = null;
        }
        
        // Generate parent nodes
        const parentNodes = [];
        if (item.category) {
          const topicPath = [item.category];
          if (item.subcategory) {
            topicPath.push(item.subcategory);
          }
          parentNodes.push({
            dimension: 'topic',
            path: topicPath,
            level: topicPath.length - 1,
            confidence: 0.8
          });
        }
        
        if (item.company) {
          parentNodes.push({
            dimension: 'organization',
            path: [item.company],
            level: 1,
            confidence: 0.9
          });
        }
        
        // Create the insert query with explicit field mapping
        const insertSQL = `
          INSERT INTO knowledge_items_v2 (
            name, short_summary, full_description, type, topic_category, parent_nodes, tags,
            creator_author, organization_publisher, source_url, date_added, functionality,
            linked_tools_companies, rating, is_favorite, hierarchies, primary_hierarchy,
            auto_generated_fields, field_confidence_scores, created_at, updated_at, version,
            url, category, subcategory, description, company, status, favorite, embedding,
            parent_id, hierarchy_path, node_type, is_container, sort_order, created_by, hierarchy_hash
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22,
            $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, $37
          ) RETURNING id
        `;
        
        try {
          const result = await pool.query(insertSQL, [
            item.name || `Item ${item.id}`,
            item.description ? item.description.substring(0, 200) : `${item.name} - ${item.category || 'Resource'}`,
            item.description || `${item.name} - ${item.category || 'Resource'}`,
            contentType,
            item.category || 'Uncategorized',
            JSON.stringify(parentNodes),
            tags,
            null,
            item.company || null,
            item.url,
            item.dateadded || new Date(),
            `${item.category || 'General'} resource`,
            JSON.stringify([]),
            rating,
            item.favorite || false,
            JSON.stringify({}),
            'topic',
            JSON.stringify({
              aiGenerated: false,
              generatedAt: new Date().toISOString(),
              model: 'fallback',
              finalMigration: true
            }),
            JSON.stringify({
              name: 0.8,
              shortSummary: 0.7,
              type: 0.8,
              tags: 0.7
            }),
            item.dateadded || new Date(),
            new Date(),
            1,
            item.url,
            item.category,
            item.subcategory,
            item.description,
            item.company,
            item.status || 'Active',
            item.favorite || false,
            item.embedding,
            null,
            null,
            'item',
            false,
            0,
            null,
            null
          ]);
          
          console.log(`   ✅ Successfully migrated item ${item.id} (v2 ID: ${result.rows[0].id})`);
          
        } catch (error) {
          console.error(`   ❌ Failed to migrate item ${item.id}:`, error.message);
          
          // Try to identify the specific issue
          if (error.message.includes('rating_check')) {
            console.error(`   Rating issue: ${item.rating} -> using null`);
          } else if (error.message.includes('tags_check')) {
            console.error(`   Tags issue: ${JSON.stringify(tags)} (length: ${tags.length})`);
          } else if (error.message.includes('type_check')) {
            console.error(`   Type issue: ${contentType} is not valid`);
          } else if (error.message.includes('json')) {
            console.error(`   JSON issue in parentNodes: ${JSON.stringify(parentNodes)}`);
          }
        }
      }
    }
    
    // Final verification
    const finalV1Count = await pool.query('SELECT COUNT(*) FROM knowledge_items');
    const finalV2Count = await pool.query('SELECT COUNT(*) FROM knowledge_items_v2');
    
    console.log('\n🎯 Final Migration Results:');
    console.log(`   V1 items: ${finalV1Count.rows[0].count}`);
    console.log(`   V2 items: ${finalV2Count.rows[0].count}`);
    
    const isComplete = finalV1Count.rows[0].count === finalV2Count.rows[0].count;
    console.log(`   Migration complete: ${isComplete ? '✅' : '❌'}`);
    
    if (isComplete) {
      console.log('\n🎉 All items successfully migrated to v2!');
    }
    
    // Show sample of final data
    const sampleData = await pool.query(`
      SELECT name, type, topic_category, array_length(tags, 1) as tag_count, rating
      FROM knowledge_items_v2 
      ORDER BY id DESC
      LIMIT 5
    `);
    
    console.log('\n📋 Sample migrated data:');
    sampleData.rows.forEach(row => {
      console.log(`   - ${row.name}: ${row.type} (${row.topic_category}) - ${row.tag_count} tags, rating: ${row.rating || 'none'}`);
    });
    
  } catch (error) {
    console.error('❌ Migration completion failed:', error);
  } finally {
    await pool.end();
  }
}

// Run the completion
completeMigration().catch(console.error);