#!/usr/bin/env node

/**
 * Test the hierarchical graph data generation
 */

import pkg from 'pg';
const { Pool } = pkg;

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/knowledge_hub';

async function testHierarchicalGraphData() {
  console.log('🧪 Testing Hierarchical Graph Data Generation');
  console.log('='.repeat(50));
  
  const pool = new Pool({ connectionString: DATABASE_URL });
  
  try {
    // Test the SQL query directly
    const items = await pool.query(`
      SELECT id, name, category, subcategory, short_summary, source_url
      FROM knowledge_items_v2 
      WHERE category IS NOT NULL 
      ORDER BY category, subcategory, name
      LIMIT 20
    `);
    
    console.log('\n📊 Database Query Results:');
    console.log('-'.repeat(40));
    
    const categoryGroups = new Map();
    
    items.rows.forEach(item => {
      const category = item.category;
      const subcategory = item.subcategory || 'NO_SUBCATEGORY';
      
      if (!categoryGroups.has(category)) {
        categoryGroups.set(category, new Map());
      }
      
      if (!categoryGroups.get(category).has(subcategory)) {
        categoryGroups.get(category).set(subcategory, []);
      }
      
      categoryGroups.get(category).get(subcategory).push(item);
    });
    
    categoryGroups.forEach((subcategories, category) => {
      console.log(`\n📁 ${category}:`);
      
      subcategories.forEach((items, subcategory) => {
        if (subcategory === 'NO_SUBCATEGORY') {
          console.log(`   📄 Direct items: ${items.length}`);
          items.forEach(item => {
            console.log(`      - ${item.name}`);
          });
        } else {
          console.log(`   📂 ${subcategory}: ${items.length} items`);
          items.forEach(item => {
            console.log(`      - ${item.name}`);
          });
        }
      });
    });
    
    // Test the graph elements generation
    console.log('\n🎯 Graph Elements Generation:');
    console.log('-'.repeat(40));
    
    const elements = [];
    const nodeIds = new Set();
    
    categoryGroups.forEach((subcategories, category) => {
      const categoryId = `category-${category.toLowerCase().replace(/\s+/g, '-')}`;
      
      // Create category node
      if (!nodeIds.has(categoryId)) {
        elements.push({
          data: {
            id: categoryId,
            label: category,
            type: 'Category',
            description: `${category} category`,
            size: 30,
            color: '#4F46E5'
          }
        });
        nodeIds.add(categoryId);
      }
      
      subcategories.forEach((itemsArray, subcategory) => {
        if (subcategory === 'NO_SUBCATEGORY') {
          // Items directly under category
          itemsArray.forEach(item => {
            const itemId = `item-${item.id}`;
            if (!nodeIds.has(itemId)) {
              elements.push({
                data: {
                  id: itemId,
                  label: item.name || `Item ${item.id}`,
                  type: 'KnowledgeItem',
                  description: item.short_summary || 'No description',
                  url: item.source_url,
                  size: 15,
                  color: '#10B981'
                }
              });
              nodeIds.add(itemId);
              
              // Create edge from category to item
              elements.push({
                data: {
                  id: `edge-${categoryId}-${itemId}`,
                  source: categoryId,
                  target: itemId,
                  label: 'CONTAINS'
                }
              });
            }
          });
        } else {
          // Create subcategory node
          const subcategoryId = `subcategory-${category.toLowerCase().replace(/\s+/g, '-')}-${subcategory.toLowerCase().replace(/\s+/g, '-')}`;
          
          if (!nodeIds.has(subcategoryId)) {
            elements.push({
              data: {
                id: subcategoryId,
                label: subcategory,
                type: 'Subcategory',
                description: `${subcategory} subcategory under ${category}`,
                size: 20,
                color: '#8B5CF6'
              }
            });
            nodeIds.add(subcategoryId);
            
            // Create edge from category to subcategory
            elements.push({
              data: {
                id: `edge-${categoryId}-${subcategoryId}`,
                source: categoryId,
                target: subcategoryId,
                label: 'HAS_SUBCATEGORY'
              }
            });
          }
          
          // Create item nodes under subcategory
          itemsArray.forEach(item => {
            const itemId = `item-${item.id}`;
            if (!nodeIds.has(itemId)) {
              elements.push({
                data: {
                  id: itemId,
                  label: item.name || `Item ${item.id}`,
                  type: 'KnowledgeItem',
                  description: item.short_summary || 'No description',
                  url: item.source_url,
                  size: 15,
                  color: '#10B981'
                }
              });
              nodeIds.add(itemId);
              
              // Create edge from subcategory to item
              elements.push({
                data: {
                  id: `edge-${subcategoryId}-${itemId}`,
                  source: subcategoryId,
                  target: itemId,
                  label: 'CONTAINS'
                }
              });
            }
          });
        }
      });
    });
    
    console.log(`\n📊 Generated Graph Elements:`);
    console.log(`   Total elements: ${elements.length}`);
    console.log(`   Categories: ${Array.from(nodeIds).filter(id => id.startsWith('category-')).length}`);
    console.log(`   Subcategories: ${Array.from(nodeIds).filter(id => id.startsWith('subcategory-')).length}`);
    console.log(`   Items: ${Array.from(nodeIds).filter(id => id.startsWith('item-')).length}`);
    console.log(`   Edges: ${elements.filter(e => e.data.source).length}`);
    
    // Show sample elements
    console.log('\n🎨 Sample Elements:');
    console.log('-'.repeat(30));
    
    elements.slice(0, 10).forEach((element, i) => {
      if (element.data.source) {
        console.log(`${i + 1}. EDGE: ${element.data.source} → ${element.data.target} (${element.data.label})`);
      } else {
        console.log(`${i + 1}. NODE: ${element.data.label} (${element.data.type})`);
      }
    });
    
    console.log('\n✅ Hierarchical Graph Data Generation Complete!');
    console.log('The graph should now show the multi-level structure with:');
    console.log('- Categories (blue nodes)');
    console.log('- Subcategories (purple nodes)');
    console.log('- Individual items (green nodes)');
    console.log('- Hierarchical connections');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('Stack trace:', error.stack);
  } finally {
    await pool.end();
  }
}

// Run the test
testHierarchicalGraphData().catch(console.error);