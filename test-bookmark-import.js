import fs from 'fs';

// Test bookmark import with the provided HTML file
async function testBookmarkImport() {
  try {
    // Read the bookmark HTML file
    const htmlContent = fs.readFileSync('./attached_assets/b61ecb46-5840-43cc-8c90-433b74abc310.html', 'utf-8');
    
    // Make request to import API
    const response = await fetch('http://localhost:5000/api/import/bookmarks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ htmlContent })
    });
    
    const result = await response.json();
    console.log('Import result:', result);
    
    // Check knowledge items
    const itemsResponse = await fetch('http://localhost:5000/api/knowledge-items');
    const items = await itemsResponse.json();
    console.log(`\nImported ${items.length} knowledge items`);
    
    // Show first few items
    items.slice(0, 5).forEach((item, index) => {
      console.log(`${index + 1}. ${item.name} (${item.category})`);
      console.log(`   URL: ${item.url}`);
      console.log(`   Tags: ${item.tags?.join(', ') || 'None'}`);
      console.log('');
    });
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testBookmarkImport();