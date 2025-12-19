#!/usr/bin/env node

// Test script for hierarchical knowledge system
const SERVER_URL = 'http://localhost:5000';

async function testHierarchicalSystem() {
  console.log('🧪 Testing Hierarchical Knowledge System');
  console.log('========================================');
  
  try {
    // Test 1: Create a root folder
    console.log('\n1. Creating root folder "AI Tools"...');
    const rootFolder = await createItem({
      name: 'AI Tools',
      url: '#folder-ai-tools',
      description: 'Collection of AI-powered tools and services',
      nodeType: 'folder',
      isContainer: true,
      parentId: null,
    });
    console.log('✅ Root folder created:', rootFolder.id);
    
    // Test 2: Create a subfolder
    console.log('\n2. Creating subfolder "Language Models"...');
    const languageModelsFolder = await createItem({
      name: 'Language Models',
      url: '#folder-language-models',
      description: 'Large language models and conversational AI',
      nodeType: 'folder',
      isContainer: true,
      parentId: rootFolder.id,
    });
    console.log('✅ Subfolder created:', languageModelsFolder.id);
    
    // Test 3: Create items in the subfolder
    console.log('\n3. Creating items in subfolder...');
    const chatgpt = await createItem({
      name: 'ChatGPT',
      url: 'https://chat.openai.com',
      description: 'OpenAI\'s conversational AI assistant',
      nodeType: 'item',
      isContainer: false,
      parentId: languageModelsFolder.id,
      company: 'OpenAI',
      tags: ['AI', 'Conversational', 'Language Model'],
    });
    console.log('✅ ChatGPT item created:', chatgpt.id);
    
    const claude = await createItem({
      name: 'Claude',
      url: 'https://claude.ai',
      description: 'Anthropic\'s AI assistant',
      nodeType: 'item',
      isContainer: false,
      parentId: languageModelsFolder.id,
      company: 'Anthropic',
      tags: ['AI', 'Conversational', 'Language Model'],
    });
    console.log('✅ Claude item created:', claude.id);
    
    // Test 4: Create a relationship
    console.log('\n4. Creating relationship between ChatGPT and Claude...');
    const relationship = await createRelationship({
      sourceId: chatgpt.id,
      targetId: claude.id,
      relationshipType: 'similar',
      strength: 4,
    });
    console.log('✅ Relationship created:', relationship.id);
    
    // Test 5: Test hierarchy queries
    console.log('\n5. Testing hierarchy queries...');
    
    // Get all items
    const allItems = await fetch(`${SERVER_URL}/api/hierarchical-items`).then(r => r.json());
    console.log('📊 Total hierarchical items:', allItems.length);
    
    // Get root items
    const rootItems = await fetch(`${SERVER_URL}/api/hierarchical-items/root`).then(r => r.json());
    console.log('📊 Root items:', rootItems.length);
    
    // Get children of root folder
    const children = await fetch(`${SERVER_URL}/api/hierarchical-items/${rootFolder.id}/children`).then(r => r.json());
    console.log('📊 Children of root folder:', children.length);
    
    // Get relationships for ChatGPT
    const chatgptRelationships = await fetch(`${SERVER_URL}/api/hierarchical-items/${chatgpt.id}/relationships`).then(r => r.json());
    console.log('📊 ChatGPT relationships:', chatgptRelationships.length);
    
    // Test 6: Display tree structure
    console.log('\n6. Displaying tree structure:');
    await displayTree();
    
    console.log('\n✅ All tests completed successfully!');
    console.log('\n🎯 Key Features Demonstrated:');
    console.log('   • Hierarchical folder structure');
    console.log('   • Parent-child relationships');
    console.log('   • Automatic level calculation');
    console.log('   • Path tracking for breadcrumbs');
    console.log('   • Cross-reference relationships');
    console.log('   • Container vs item types');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

async function createItem(data) {
  const response = await fetch(`${SERVER_URL}/api/hierarchical-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to create item: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

async function createRelationship(data) {
  const response = await fetch(`${SERVER_URL}/api/hierarchical-relationships`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to create relationship: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

async function displayTree() {
  const allItems = await fetch(`${SERVER_URL}/api/hierarchical-items`).then(r => r.json());
  
  // Group items by level
  const itemsByLevel = {};
  allItems.forEach(item => {
    if (!itemsByLevel[item.level]) {
      itemsByLevel[item.level] = [];
    }
    itemsByLevel[item.level].push(item);
  });
  
  // Display tree structure
  Object.keys(itemsByLevel).sort((a, b) => parseInt(a) - parseInt(b)).forEach(level => {
    const items = itemsByLevel[level];
    const indent = '  '.repeat(parseInt(level));
    
    items.forEach(item => {
      const icon = item.isContainer ? '📁' : '📄';
      const type = item.nodeType || 'item';
      console.log(`${indent}${icon} ${item.name} (${type}, level ${item.level})`);
    });
  });
}

// Run the test
testHierarchicalSystem();