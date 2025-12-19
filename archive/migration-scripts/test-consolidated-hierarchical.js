#!/usr/bin/env node

// Simple test to demonstrate the consolidated hierarchical system
const SERVER_URL = 'http://localhost:5000';

async function testConsolidatedHierarchical() {
  console.log('🧪 Testing Consolidated Hierarchical System');
  console.log('===========================================');
  
  try {
    // Test 1: Create a root folder
    console.log('\n1. Creating root folder "AI Tools"...');
    const rootFolder = await createKnowledgeItem({
      name: 'AI Tools',
      url: '#folder-ai-tools',
      description: 'Root folder for AI tools',
      nodeType: 'folder',
      isContainer: true,
      parentId: null,
      status: 'Active',
    });
    
    console.log(`   ✅ Root folder created: ${rootFolder.name} (ID: ${rootFolder.id})`);
    
    // Test 2: Create a subfolder
    console.log('\n2. Creating subfolder "Language Models"...');
    const subfolder = await createKnowledgeItem({
      name: 'Language Models',
      url: '#folder-language-models',
      description: 'Subfolder for language models',
      nodeType: 'folder',
      isContainer: true,
      parentId: rootFolder.id,
      status: 'Active',
    });
    
    console.log(`   ✅ Subfolder created: ${subfolder.name} (ID: ${subfolder.id})`);
    
    // Test 3: Create items in the subfolder
    console.log('\n3. Creating items in subfolder...');
    const item1 = await createKnowledgeItem({
      name: 'ChatGPT',
      url: 'https://chat.openai.com',
      description: 'OpenAI ChatGPT interface',
      nodeType: 'item',
      isContainer: false,
      parentId: subfolder.id,
      category: 'AI Tools',
      subCategory: 'Language Models',
      tags: ['ai', 'language-model', 'openai'],
      status: 'Active',
    });
    
    const item2 = await createKnowledgeItem({
      name: 'Claude',
      url: 'https://claude.ai',
      description: 'Anthropic Claude AI assistant',
      nodeType: 'item',
      isContainer: false,
      parentId: subfolder.id,
      category: 'AI Tools',
      subCategory: 'Language Models',
      tags: ['ai', 'language-model', 'anthropic'],
      status: 'Active',
    });
    
    console.log(`   ✅ Items created: ${item1.name} (ID: ${item1.id}) & ${item2.name} (ID: ${item2.id})`);
    
    // Test 4: Create a relationship between items
    console.log('\n4. Creating relationship between items...');
    const relationship = await createRelationship({
      sourceId: item1.id,
      targetId: item2.id,
      relationshipType: 'similar',
      strength: 4,
      bidirectional: true,
    });
    
    console.log(`   ✅ Relationship created: ${relationship.relationshipType} (ID: ${relationship.id})`);
    
    // Test 5: Test hierarchical queries
    console.log('\n5. Testing hierarchical queries...');
    
    // Get root items
    const rootItems = await fetch(`${SERVER_URL}/api/knowledge-items/root`).then(r => r.json());
    console.log(`   📊 Root items found: ${rootItems.length}`);
    
    // Get children of root folder
    const rootChildren = await fetch(`${SERVER_URL}/api/knowledge-items/by-parent/${rootFolder.id}`).then(r => r.json());
    console.log(`   📊 Root folder children: ${rootChildren.length}`);
    
    // Get children of subfolder
    const subfolderChildren = await fetch(`${SERVER_URL}/api/knowledge-items/by-parent/${subfolder.id}`).then(r => r.json());
    console.log(`   📊 Subfolder children: ${subfolderChildren.length}`);
    
    // Get relationships
    const item1Relationships = await fetch(`${SERVER_URL}/api/knowledge-items/${item1.id}/relationships`).then(r => r.json());
    console.log(`   📊 Item 1 relationships: ${item1Relationships.length}`);
    
    // Test 6: Display the tree structure
    console.log('\n6. Final tree structure:');
    await displayTree();
    
    console.log('\n✅ All tests completed successfully!');
    console.log('\n🎯 Key Features Demonstrated:');
    console.log('   • Consolidated single-table architecture');
    console.log('   • Hierarchical folder structure');
    console.log('   • Parent-child relationships');
    console.log('   • Cross-reference relationships');
    console.log('   • Proper tree queries');
    console.log('   • Container vs item distinction');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

async function createKnowledgeItem(data) {
  const response = await fetch(`${SERVER_URL}/api/knowledge-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to create knowledge item: ${response.status} ${response.statusText}`);
  }
  
  return await response.json();
}

async function createRelationship(data) {
  const response = await fetch(`${SERVER_URL}/api/knowledge-item-relationships`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to create relationship: ${response.status} ${response.statusText}`);
  }
  
  return await response.json();
}

async function displayTree() {
  const rootItems = await fetch(`${SERVER_URL}/api/knowledge-items/root`).then(r => r.json());
  
  for (const rootItem of rootItems) {
    await displayTreeNode(rootItem, 0);
  }
}

async function displayTreeNode(item, depth) {
  const indent = '  '.repeat(depth);
  const icon = item.isContainer ? '📁' : '📄';
  console.log(`${indent}${icon} ${item.name || item.url} (${item.nodeType}, level ${depth})`);
  
  if (item.isContainer) {
    const children = await fetch(`${SERVER_URL}/api/knowledge-items/by-parent/${item.id}`).then(r => r.json());
    for (const child of children) {
      await displayTreeNode(child, depth + 1);
    }
  }
}

// Run the test
testConsolidatedHierarchical();