const fs = require('fs');
const csv = require('csv-parser');
const fetch = require('node-fetch');

async function importCSVTools() {
  const items = [];
  
  // Parse CSV file
  return new Promise((resolve, reject) => {
    fs.createReadStream('./attached_assets/4f89974b-4167-4313-8d48-e5c3c8531e23.csv')
      .pipe(csv())
      .on('data', (row) => {
        // Skip empty rows
        if (!row.url || row.url.trim() === '') return;
        
        const item = {
          url: row.url.trim(),
          name: row.title || '',
          description: row.excerpt || row.note || '',
          tags: row.tags ? row.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
          favorite: row.favorite === 'true',
          dateAdded: row.created || new Date().toISOString()
        };
        
        items.push(item);
      })
      .on('end', async () => {
        console.log(`Found ${items.length} items to import`);
        
        // Import items one by one
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          try {
            console.log(`Importing ${i + 1}/${items.length}: ${item.name}`);
            
            const response = await fetch('http://localhost:5000/api/knowledge-items', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(item)
            });
            
            if (response.ok) {
              console.log(`✓ Successfully imported: ${item.name}`);
            } else {
              const error = await response.text();
              console.error(`✗ Failed to import ${item.name}: ${error}`);
            }
            
            // Add small delay to avoid overwhelming the server
            await new Promise(resolve => setTimeout(resolve, 100));
            
          } catch (error) {
            console.error(`✗ Error importing ${item.name}:`, error.message);
          }
        }
        
        console.log('Import completed!');
        resolve();
      })
      .on('error', reject);
  });
}

// Install required dependencies if not present
async function installDependencies() {
  try {
    require('csv-parser');
    require('node-fetch');
  } catch (error) {
    console.log('Installing required dependencies...');
    const { execSync } = require('child_process');
    execSync('npm install csv-parser node-fetch', { stdio: 'inherit' });
  }
}

async function main() {
  try {
    await installDependencies();
    await importCSVTools();
  } catch (error) {
    console.error('Import failed:', error);
  }
}

if (require.main === module) {
  main();
}