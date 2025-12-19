import fs from 'fs';
import { parseBookmarkHTML, importBookmarks } from './server/services/bookmarkImportService.js';

async function importBookmarksFromFile() {
  try {
    console.log('Reading bookmark file...');
    const htmlContent = fs.readFileSync('./attached_assets/b61ecb46-5840-43cc-8c90-433b74abc310.html', 'utf-8');
    
    console.log('Parsing and importing bookmarks...');
    const stats = await importBookmarks(htmlContent);
    
    console.log('\n=== Import Complete ===');
    console.log(`Total bookmarks found: ${stats.total}`);
    console.log(`Successfully imported: ${stats.imported}`);
    console.log(`Duplicates skipped: ${stats.duplicates}`);
    console.log(`Errors: ${stats.errors}`);
    
    if (stats.imported > 0) {
      console.log('\n✅ Your bookmarks have been imported and will persist across app updates!');
    }
    
  } catch (error) {
    console.error('Import failed:', error.message);
  }
}

importBookmarksFromFile();