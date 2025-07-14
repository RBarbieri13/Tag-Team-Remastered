#!/usr/bin/env node

/**
 * Fix Rating Constraint Issue
 * Handle rating field constraint (1-5) properly for failed migrations
 */

import pkg from 'pg';
const { Pool } = pkg;

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/knowledge_hub';

async function fixRatingConstraint() {
  console.log('🔧 Fixing Rating Constraint Issues');
  console.log('='.repeat(35));
  
  const pool = new Pool({ connectionString: DATABASE_URL });
  
  try {
    // Get the failed items
    const failedItems = await pool.query('SELECT * FROM knowledge_items WHERE id IN (172, 173)');
    
    console.log(`Found ${failedItems.rows.length} failed items to fix`);
    
    for (const item of failedItems.rows) {
      console.log(`\n🔧 Fixing item ${item.id}: ${item.name}`);
      
      // Safely parse tags
      let tags = [];
      if (item.tags) {
        try {
          if (typeof item.tags === 'string') {
            tags = JSON.parse(item.tags);
          } else if (Array.isArray(item.tags)) {
            tags = item.tags;
          }
        } catch (e) {
          console.warn(`   ⚠️ Failed to parse tags for item ${item.id}, using fallback`);
          tags = ['knowledge', 'resource', 'web'];
        }
      }
      
      // Ensure minimum 3 tags
      if (tags.length < 3) {
        const fallbackTags = ['knowledge', 'resource', 'web', 'tool', 'platform'];
        while (tags.length < 3) {
          const nextTag = fallbackTags[tags.length];
          if (!tags.includes(nextTag)) {
            tags.push(nextTag);
          }
        }
      }
      
      // Fix rating constraint - convert 0 to null
      let rating = item.rating;
      if (rating === 0) {
        rating = null; // Use null instead of 0
      } else if (rating < 1 || rating > 5) {
        rating = null; // Invalid ratings become null
      }
      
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
        }
      }
      
      // Generate parent nodes
      const parentNodes = [];
      if (item.category) {
        const topicPath = [item.category];
        if (item.subCategory) {
          topicPath.push(item.subCategory);
        }
        parentNodes.push({
          dimension: 'topic',
          path: topicPath,
          level: topicPath.length - 1,
          confidence: 0.8
        });
      }
      
      // Generate organization node
      if (item.company) {
        parentNodes.push({
          dimension: 'organization',
          path: [item.company],
          level: 1,
          confidence: 0.9
        });
      }
      
      // Insert into v2 table with proper rating handling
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
      
      try {
        const result = await pool.query(insertSQL, [
          item.name || `Item ${item.id}`,
          item.description ? item.description.substring(0, 200) : `${item.name} - ${item.category || 'Resource'}`,
          item.description || `${item.name} - ${item.category || 'Resource'}`,
          contentType,
          item.category || 'Uncategorized',
          JSON.stringify(parentNodes),
          tags,
          [],
          null,
          item.company || null,
          item.url,
          item.dateAdded || new Date(),
          `${item.category || 'General'} resource`,
          JSON.stringify([]),
          null,
          rating, // This is now null instead of 0
          item.favorite || false,
          JSON.stringify({}),
          'topic',
          JSON.stringify({
            aiGenerated: false,
            generatedAt: new Date().toISOString(),
            model: 'fallback',
            fixedMigration: true
          }),
          JSON.stringify({
            name: 0.8,
            shortSummary: 0.7,
            type: 0.8,
            tags: 0.7
          }),
          null,
          item.dateAdded || new Date(),
          new Date(),
          1,
          item.url,
          item.category,
          item.subCategory,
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
        console.error('   Error details:', error.code, error.detail);
      }
    }
    
    // Verify final counts
    const v1Count = await pool.query('SELECT COUNT(*) FROM knowledge_items');
    const v2Count = await pool.query('SELECT COUNT(*) FROM knowledge_items_v2');
    
    console.log('\n📊 Final Migration Results:');
    console.log(`   V1 items: ${v1Count.rows[0].count}`);
    console.log(`   V2 items: ${v2Count.rows[0].count}`);
    console.log(`   Migration complete: ${v1Count.rows[0].count === v2Count.rows[0].count ? '✅' : '❌'}`);
    
    // Show sample migrated data
    const sampleV2 = await pool.query(`
      SELECT name, type, topic_category, array_length(tags, 1) as tag_count, rating
      FROM knowledge_items_v2 
      WHERE name IN ('AutoGPT', 'Epiphany')
      ORDER BY id DESC
    `);
    
    if (sampleV2.rows.length > 0) {
      console.log('\n📋 Sample migrated items:');
      sampleV2.rows.forEach(row => {
        console.log(`   - ${row.name}: ${row.type} (${row.topic_category}) - ${row.tag_count} tags, rating: ${row.rating || 'none'}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Fix failed:', error);
  } finally {
    await pool.end();
  }
}

// Run the fix
fixRatingConstraint().catch(console.error);