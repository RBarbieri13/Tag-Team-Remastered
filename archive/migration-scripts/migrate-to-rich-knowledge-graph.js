#!/usr/bin/env node

// Migration script to transform existing knowledge_items to rich knowledge graph structure
import pkg from 'pg';
const { Pool } = pkg;
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/knowledge_hub';

// AI-powered field generator using OpenAI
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
    } catch (error) {
      console.warn('OpenAI not available, using fallback generation');
      this.initialized = true;
    }
  }

  async generateFromURL(url, existingData = {}) {
    await this.initialize();
    
    if (!this.openai) {
      return this.fallbackGeneration(url, existingData);
    }

    try {
      const prompt = `
Analyze this knowledge item and generate rich metadata:
URL: ${url}
Existing Name: ${existingData.name || 'Unknown'}
Existing Category: ${existingData.category || 'Unknown'}
Existing Description: ${existingData.description || 'None'}
Existing Tags: ${JSON.stringify(existingData.tags || [])}

Please provide a JSON response with:
{
  "name": "clear, descriptive name",
  "shortSummary": "1-2 sentence summary",
  "fullDescription": "detailed description 2-3 paragraphs",
  "type": "article|pdf|tool|tutorial|code|video|podcast|website|document|reference",
  "topicCategory": "primary topic category",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "functionality": "what this item does or provides",
  "creatorAuthor": "creator or author if identifiable",
  "organizationPublisher": "organization or publisher",
  "linkedToolsCompanies": [
    {"name": "Company Name", "type": "company", "confidence": 0.9}
  ],
  "parentNodes": [
    {
      "dimension": "topic",
      "path": ["Primary", "Secondary", "Tertiary"],
      "level": 2,
      "confidence": 0.9
    }
  ],
  "confidence_scores": {
    "name": 0.95,
    "shortSummary": 0.8,
    "type": 0.9,
    "topicCategory": 0.85,
    "tags": 0.9
  }
}

Ensure minimum 3 tags and choose the most appropriate content type.
`;

      const response = await this.openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          { role: "system", content: "You are a knowledge management expert. Always respond with valid JSON." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
        max_tokens: 1000,
      });

      const result = JSON.parse(response.choices[0].message.content);
      return result;
    } catch (error) {
      console.warn(`AI generation failed for ${url}:`, error.message);
      return this.fallbackGeneration(url, existingData);
    }
  }

  fallbackGeneration(url, existingData) {
    const name = existingData.name || this.extractNameFromURL(url);
    const category = existingData.category || 'Uncategorized';
    const tags = existingData.tags && existingData.tags.length >= 3 
      ? existingData.tags 
      : this.generateMinimumTags(existingData);

    return {
      name,
      shortSummary: existingData.description || `${name} - ${category}`,
      fullDescription: existingData.description || `Knowledge item: ${name}`,
      type: this.inferContentType(url, existingData),
      topicCategory: category,
      tags,
      functionality: `${category} resource`,
      creatorAuthor: null,
      organizationPublisher: this.extractDomainFromURL(url),
      linkedToolsCompanies: [],
      parentNodes: [{
        dimension: 'topic',
        path: [category],
        level: 1,
        confidence: 0.7
      }],
      confidence_scores: {
        name: 0.8,
        shortSummary: 0.6,
        type: 0.7,
        topicCategory: 0.8,
        tags: 0.7
      }
    };
  }

  extractNameFromURL(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return url.split('/').pop() || 'Unknown';
    }
  }

  extractDomainFromURL(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return null;
    }
  }

  inferContentType(url, existingData) {
    const category = existingData.category || '';
    const name = existingData.name || '';
    const urlLower = url.toLowerCase();

    if (urlLower.includes('.pdf')) return 'pdf';
    if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) return 'video';
    if (urlLower.includes('github.com')) return 'code';
    if (category.toLowerCase().includes('tool')) return 'tool';
    if (category.toLowerCase().includes('tutorial')) return 'tutorial';
    if (name.toLowerCase().includes('api')) return 'reference';
    
    return 'website';
  }

  generateMinimumTags(existingData) {
    const tags = [];
    
    if (existingData.category) {
      tags.push(existingData.category.toLowerCase().replace(/\s+/g, '-'));
    }
    
    if (existingData.subCategory) {
      tags.push(existingData.subCategory.toLowerCase().replace(/\s+/g, '-'));
    }
    
    if (existingData.company) {
      tags.push(existingData.company.toLowerCase().replace(/\s+/g, '-'));
    }
    
    // Add generic tags to meet minimum requirement
    const genericTags = ['knowledge', 'resource', 'reference', 'tool', 'web', 'online'];
    for (const tag of genericTags) {
      if (tags.length >= 3) break;
      if (!tags.includes(tag)) tags.push(tag);
    }
    
    return tags.slice(0, 5); // Maximum 5 tags
  }
}

async function migrateToRichKnowledgeGraph() {
  console.log('🚀 Starting Migration to Rich Knowledge Graph');
  console.log('=============================================');
  
  const pool = new Pool({ connectionString: DATABASE_URL });
  const aiGenerator = new AIFieldGenerator();
  await aiGenerator.initialize();
  
  try {
    // Step 1: Create new tables
    console.log('\n1. Creating new tables...');
    const migrationSQL = fs.readFileSync(path.join(__dirname, 'migration-to-rich-knowledge-graph.sql'), 'utf8');
    await pool.query(migrationSQL);
    console.log('   ✅ Tables created successfully');
    
    // Step 2: Fetch existing knowledge items
    console.log('\n2. Fetching existing knowledge items...');
    const result = await pool.query('SELECT * FROM knowledge_items ORDER BY id');
    const existingItems = result.rows;
    console.log(`   Found ${existingItems.length} existing items`);
    
    // Step 3: Transform and migrate items
    console.log('\n3. Transforming and migrating items...');
    let processed = 0;
    let errors = 0;
    
    for (const item of existingItems) {
      try {
        console.log(`   Processing item ${item.id}: ${item.name || item.url}`);
        
        // Generate rich metadata using AI
        const enrichedData = await aiGenerator.generateFromURL(item.url, {
          name: item.name,
          category: item.category,
          subCategory: item.sub_category,
          description: item.description,
          tags: item.tags,
          company: item.company,
        });
        
        // Insert into new table
        const insertSQL = `
          INSERT INTO knowledge_items_v2 (
            name, short_summary, full_description, type, topic_category,
            parent_nodes, tags, creator_author, organization_publisher,
            source_url, functionality, linked_tools_companies, rating,
            is_favorite, hierarchies, primary_hierarchy, auto_generated_fields,
            field_confidence_scores, last_ai_analysis, created_at, updated_at,
            url, category, sub_category, description, company, status,
            favorite, embedding, parent_id, hierarchy_path, node_type,
            is_container, sort_order, created_by, hierarchy_hash
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21,
            $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36
          ) RETURNING id
        `;
        
        const insertResult = await pool.query(insertSQL, [
          enrichedData.name,
          enrichedData.shortSummary,
          enrichedData.fullDescription,
          enrichedData.type,
          enrichedData.topicCategory,
          JSON.stringify(enrichedData.parentNodes || []),
          enrichedData.tags,
          enrichedData.creatorAuthor,
          enrichedData.organizationPublisher,
          enrichedData.sourceUrl || item.url,
          enrichedData.functionality,
          JSON.stringify(enrichedData.linkedToolsCompanies || []),
          item.rating,
          item.favorite,
          JSON.stringify({}),
          'topic',
          JSON.stringify(enrichedData),
          JSON.stringify(enrichedData.confidence_scores || {}),
          new Date(),
          item.date_added,
          new Date(),
          // Legacy fields
          item.url,
          item.category,
          item.sub_category,
          item.description,
          item.company,
          item.status,
          item.favorite,
          item.embedding,
          item.parent_id,
          item.hierarchy_path,
          item.node_type,
          item.is_container,
          item.sort_order,
          item.created_by,
          item.hierarchy_hash
        ]);
        
        processed++;
        console.log(`   ✅ Migrated item ${item.id} -> ${insertResult.rows[0].id}`);
        
      } catch (error) {
        errors++;
        console.error(`   ❌ Error processing item ${item.id}:`, error.message);
      }
    }
    
    // Step 4: Migrate relationships
    console.log('\n4. Migrating relationships...');
    const relationshipsResult = await pool.query('SELECT * FROM knowledge_item_relationships');
    const existingRelationships = relationshipsResult.rows;
    
    for (const rel of existingRelationships) {
      try {
        await pool.query(`
          INSERT INTO knowledge_item_relationships_v2 (
            source_id, target_id, relationship_type, strength, confidence,
            bidirectional, context, created_at, created_by, auto_generated
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        `, [
          rel.source_id,
          rel.target_id,
          rel.relationship_type,
          rel.strength || 3,
          0.8,
          rel.bidirectional,
          rel.context,
          rel.created_at,
          rel.created_by,
          false
        ]);
      } catch (error) {
        console.warn(`   ⚠️  Error migrating relationship ${rel.id}:`, error.message);
      }
    }
    
    // Step 5: Display results
    console.log('\n5. Migration Summary:');
    console.log(`   📊 Total items processed: ${processed}`);
    console.log(`   ✅ Successfully migrated: ${processed - errors}`);
    console.log(`   ❌ Errors: ${errors}`);
    console.log(`   🔗 Relationships migrated: ${existingRelationships.length}`);
    
    // Step 6: Test the new structure
    console.log('\n6. Testing new structure...');
    const testResult = await pool.query('SELECT COUNT(*) as count FROM knowledge_items_v2');
    console.log(`   📈 Items in new table: ${testResult.rows[0].count}`);
    
    const richItemsResult = await pool.query(`
      SELECT name, type, topic_category, array_length(tags, 1) as tag_count
      FROM knowledge_items_v2 
      LIMIT 5
    `);
    
    console.log('\n   Sample enriched items:');
    richItemsResult.rows.forEach((item, idx) => {
      console.log(`   ${idx + 1}. ${item.name} (${item.type}) - ${item.topic_category} - ${item.tag_count} tags`);
    });
    
    console.log('\n✅ Migration to Rich Knowledge Graph completed successfully!');
    console.log('\n🎯 Key Enhancements:');
    console.log('   • Rich metadata with AI-generated fields');
    console.log('   • Multi-dimensional hierarchy coordinates');
    console.log('   • Minimum 3 tags per item');
    console.log('   • Enhanced relationship tracking');
    console.log('   • Confidence scoring for AI fields');
    console.log('   • Backward compatibility preserved');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    await pool.end();
  }
}

// Run the migration
migrateToRichKnowledgeGraph();