import fs from 'fs';
import { parse } from 'csv-parse';
import { db } from './server/db.js';
import { aiToolsCollection } from './shared/schema.js';

async function importAiTools() {
  console.log('Starting AI tools import...');
  
  const csvPath = './attached_assets/b9dc563f-698c-4fc3-84dd-fa720fb9e3a1 (2)_1750051063744.csv';
  
  if (!fs.existsSync(csvPath)) {
    console.error('CSV file not found:', csvPath);
    return;
  }

  const records = [];
  
  return new Promise((resolve, reject) => {
    fs.createReadStream(csvPath)
      .pipe(parse({ 
        columns: true, 
        skip_empty_lines: true,
        trim: true
      }))
      .on('data', (data) => {
        // Parse tags from string to array
        let tags = [];
        if (data.tags && data.tags.trim()) {
          tags = data.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
        }

        // Parse created date
        let createdDate = null;
        if (data.created) {
          createdDate = new Date(data.created);
        }

        // Parse favorite boolean
        const favorite = data.favorite === 'true';

        const record = {
          originalId: data.id,
          title: data.title || 'Untitled',
          note: data.note || null,
          excerpt: data.excerpt || null,
          url: data.url,
          folder: data.folder || 'Unsorted',
          tags: tags.length > 0 ? tags : null,
          created: createdDate,
          cover: data.cover || null,
          highlights: data.highlights || null,
          favorite: favorite
        };

        records.push(record);
      })
      .on('end', async () => {
        try {
          console.log(`Parsed ${records.length} records from CSV`);
          
          // Clear existing data
          await db.delete(aiToolsCollection);
          console.log('Cleared existing AI tools data');
          
          // Insert new data in batches
          const batchSize = 50;
          let imported = 0;
          
          for (let i = 0; i < records.length; i += batchSize) {
            const batch = records.slice(i, i + batchSize);
            await db.insert(aiToolsCollection).values(batch);
            imported += batch.length;
            console.log(`Imported ${imported}/${records.length} records`);
          }
          
          console.log('✅ AI tools import completed successfully');
          resolve(imported);
        } catch (error) {
          console.error('Error importing AI tools:', error);
          reject(error);
        }
      })
      .on('error', (error) => {
        console.error('Error reading CSV:', error);
        reject(error);
      });
  });
}

// Run the import
importAiTools()
  .then((count) => {
    console.log(`Successfully imported ${count} AI tools`);
    process.exit(0);
  })
  .catch((error) => {
    console.error('Import failed:', error);
    process.exit(1);
  });