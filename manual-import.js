import fs from 'fs';
import * as cheerio from 'cheerio';

// Simple bookmark importer that works with the current setup
async function importBookmarksManually() {
  try {
    const htmlContent = fs.readFileSync('./attached_assets/b61ecb46-5840-43cc-8c90-433b74abc310.html', 'utf-8');
    const $ = cheerio.load(htmlContent);
    
    const bookmarks = [];
    let currentFolder = '';
    
    $('a[href]').each((_, element) => {
      const $element = $(element);
      const url = $element.attr('href');
      const title = $element.text().trim();
      
      if (!url || !title || url.startsWith('javascript:')) return;
      
      // Get tags from TAGS attribute
      const tagsStr = $element.attr('tags');
      const tags = tagsStr ? tagsStr.split(',').map(tag => tag.trim()).filter(Boolean) : [];
      
      // Get description from following DD element
      let description = '';
      const nextDD = $element.parent().next('dd');
      if (nextDD.length) {
        const blockquote = nextDD.find('blockquote');
        if (blockquote.length) {
          description = blockquote.text().trim();
        }
      }
      
      // Categorize bookmark
      let category = 'General';
      if (url.includes('github.com')) category = 'Development';
      else if (url.includes('youtube.com') || url.includes('youtu.be')) category = 'Videos';
      else if (url.includes('colab.research.google.com') || tags.includes('AI') || tags.includes('OpenAI')) category = 'AI Tools';
      else if (tags.includes('Travel') || tags.includes('Vacation')) category = 'Travel';
      else if (tags.includes('law') || tags.includes('legal')) category = 'Legal';
      else if (url.includes('health') || tags.includes('health')) category = 'Health';
      
      bookmarks.push({
        url,
        name: title,
        category,
        tags,
        description: description || undefined,
        status: 'Active',
        favorite: $element.attr('data-important') === 'true'
      });
    });
    
    console.log(`Found ${bookmarks.length} bookmarks`);
    
    // Import via API
    for (let i = 0; i < bookmarks.length; i++) {
      const bookmark = bookmarks[i];
      try {
        const response = await fetch('http://localhost:5000/api/knowledge-items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bookmark)
        });
        
        if (response.ok) {
          console.log(`✓ Imported: ${bookmark.name}`);
        } else {
          const error = await response.text();
          if (error.includes('already exists')) {
            console.log(`⚠ Skipped (duplicate): ${bookmark.name}`);
          } else {
            console.log(`✗ Failed: ${bookmark.name} - ${error}`);
          }
        }
      } catch (err) {
        console.log(`✗ Error importing ${bookmark.name}: ${err.message}`);
      }
    }
    
    console.log('\nImport completed! Your data will persist across updates.');
    
  } catch (error) {
    console.error('Import failed:', error.message);
  }
}

importBookmarksManually();