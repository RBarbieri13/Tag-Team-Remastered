import * as cheerio from 'cheerio';
import { storage } from '../storage';
import { type InsertKnowledgeItem } from '@shared/schema';

export interface BookmarkItem {
  url: string;
  title: string;
  dateAdded?: Date;
  lastModified?: Date;
  tags?: string[];
  description?: string;
  folder?: string;
  important?: boolean;
}

export interface ImportStats {
  total: number;
  imported: number;
  skipped: number;
  errors: number;
  duplicates: number;
}

export async function parseBookmarkHTML(htmlContent: string): Promise<BookmarkItem[]> {
  const $ = cheerio.load(htmlContent);
  const bookmarks: BookmarkItem[] = [];
  
  // Track current folder path for categorization
  let currentFolder = '';
  
  function processNode(element: any, folderPath: string = '') {
    const $element = $(element);
    
    if ($element.is('h3')) {
      // This is a folder header
      currentFolder = folderPath ? `${folderPath} > ${$element.text()}` : $element.text();
      return;
    }
    
    if ($element.is('a')) {
      const url = $element.attr('href');
      const title = $element.text().trim();
      
      if (!url || !title) return;
      
      // Parse dates from ADD_DATE and LAST_MODIFIED attributes (Unix timestamps)
      const addDateStr = $element.attr('add_date');
      const lastModifiedStr = $element.attr('last_modified');
      
      const dateAdded = addDateStr ? new Date(parseInt(addDateStr) * 1000) : undefined;
      const lastModified = lastModifiedStr ? new Date(parseInt(lastModifiedStr) * 1000) : undefined;
      
      // Parse tags from TAGS attribute
      const tagsStr = $element.attr('tags');
      const tags = tagsStr ? tagsStr.split(',').map(tag => tag.trim()).filter(Boolean) : [];
      
      // Check if marked as important
      const important = $element.attr('data-important') === 'true';
      
      // Get description from following DD element with blockquote
      let description = '';
      const nextDD = $element.parent().next('dd');
      if (nextDD.length) {
        const blockquote = nextDD.find('blockquote');
        if (blockquote.length) {
          description = blockquote.text().trim();
        }
      }
      
      bookmarks.push({
        url,
        title,
        dateAdded,
        lastModified,
        tags,
        description: description || undefined,
        folder: currentFolder || 'Unsorted',
        important
      });
    }
    
    // Recursively process child elements
    $element.children().each((_, child) => {
      processNode(child, currentFolder);
    });
  }
  
  // Start processing from DL elements (bookmark lists)
  $('dl').each((_, dl) => {
    $(dl).children().each((_, child) => {
      processNode(child);
    });
  });
  
  return bookmarks;
}

function categorizeBookmark(bookmark: BookmarkItem): string {
  const { url, title, tags, folder } = bookmark;
  
  // Check URL patterns for categorization
  if (url.includes('github.com')) return 'Development';
  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'Videos';
  if (url.includes('colab.research.google.com') || (tags && (tags.includes('AI') || tags.includes('OpenAI')))) return 'AI Tools';
  if (url.includes('stackoverflow.com') || url.includes('developer.')) return 'Programming';
  if (url.includes('docs.') || url.includes('documentation')) return 'Documentation';
  if (tags && (tags.includes('Travel') || tags.includes('Vacation'))) return 'Travel';
  if (tags && (tags.includes('law') || tags.includes('legal'))) return 'Legal';
  if (tags && tags.includes('health') || url.includes('medical') || url.includes('health')) return 'Health';
  
  // Use folder as category if available
  if (folder && folder !== 'Unsorted') {
    return folder.split(' > ')[0]; // Use top-level folder
  }
  
  // Default categorization based on content
  if (title.toLowerCase().includes('api') || title.toLowerCase().includes('tool')) return 'Tools';
  if (title.toLowerCase().includes('article') || title.toLowerCase().includes('blog')) return 'Articles';
  
  return 'General';
}

export async function importBookmarks(htmlContent: string): Promise<ImportStats> {
  const stats: ImportStats = {
    total: 0,
    imported: 0,
    skipped: 0,
    errors: 0,
    duplicates: 0
  };
  
  try {
    const bookmarks = await parseBookmarkHTML(htmlContent);
    stats.total = bookmarks.length;
    
    for (const bookmark of bookmarks) {
      try {
        // Check if URL already exists
        const existing = await storage.getKnowledgeItemByUrl(bookmark.url);
        if (existing) {
          stats.duplicates++;
          continue;
        }
        
        // Create knowledge item from bookmark
        const knowledgeItem: InsertKnowledgeItem = {
          url: bookmark.url,
          name: bookmark.title,
          category: categorizeBookmark(bookmark),
          tags: bookmark.tags || [],
          description: bookmark.description,
          status: 'Active',
          favorite: bookmark.important || false,
        };
        
        await storage.createKnowledgeItem(knowledgeItem);
        stats.imported++;
        
      } catch (error) {
        console.error(`Error importing bookmark ${bookmark.url}:`, error);
        stats.errors++;
      }
    }
    
  } catch (error) {
    console.error('Error parsing bookmark HTML:', error);
    throw new Error('Failed to parse bookmark file');
  }
  
  return stats;
}

export async function importBookmarksFromFile(filePath: string): Promise<ImportStats> {
  const fs = await import('fs');
  const htmlContent = fs.readFileSync(filePath, 'utf-8');
  return await importBookmarks(htmlContent);
}