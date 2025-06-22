// PDF parsing temporarily disabled - using fallback text extraction
import mammoth from 'mammoth';
import { parse as csvParse } from 'csv-parse/sync';
import Tesseract from 'tesseract.js';
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import { Innertube } from 'youtubei.js';
import fs from 'fs';
import path from 'path';
import OpenAI from 'openai';

export interface ParsedContent {
  text: string;
  metadata: {
    title?: string;
    pages?: number;
    wordCount: number;
    contentType: string;
    source: string;
    extractionMethod?: string;
    confidence?: number;
  };
}

export interface OutlineNode {
  id: string;
  title: string;
  description: string;
  level: number;
  children: OutlineNode[];
  metadata?: {
    wordCount?: number;
    importance?: number;
  };
}

export interface OutlineTree {
  root: OutlineNode;
  metadata: {
    totalNodes: number;
    maxDepth: number;
    generatedAt: Date;
    sourceType: string;
    processingTime?: number;
  };
}

export class ContentParsingService {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({ 
      apiKey: process.env.OPENAI_API_KEY 
    });
  }

  /**
   * Main entry point for content parsing
   */
  async parseContent(source: string, contentType?: string): Promise<ParsedContent> {
    // Handle direct text input when explicitly specified as text and not a file path or URL
    if (contentType === 'text' && !source.startsWith('http') && !source.startsWith('/') && !source.includes('.txt') && !source.includes('.md')) {
      return this.parseDirectText(source);
    }
    
    const detectedType = contentType || this.detectContentType(source);
    
    switch (detectedType) {
      case 'pdf':
        return this.parsePDF(source);
      case 'docx':
        return this.parseWordDocument(source);
      case 'csv':
        return this.parseCSV(source);
      case 'text':
        // For file paths, use parseText; for direct content, use parseDirectText
        if (source.includes('/') || source.includes('\\') || source.includes('.')) {
          return this.parseText(source);
        } else {
          return this.parseDirectText(source);
        }
      case 'url':
        return this.parseWebContent(source);
      case 'image':
        return this.parseImage(source);
      case 'youtube':
        return this.parseYouTubeVideo(source);
      default:
        throw new Error(`Unsupported content type: ${detectedType}`);
    }
  }

  /**
   * Detect content type from source
   */
  private detectContentType(source: string): string {
    if (source.startsWith('http')) {
      if (source.includes('youtube.com') || source.includes('youtu.be')) {
        return 'youtube';
      }
      return 'url';
    }
    
    const extension = path.extname(source).toLowerCase();
    switch (extension) {
      case '.pdf':
        return 'pdf';
      case '.docx':
        return 'docx';
      case '.csv':
        return 'csv';
      case '.txt':
        return 'text';
      case '.jpg':
      case '.jpeg':
      case '.png':
      case '.gif':
        return 'image';
      default:
        return 'text';
    }
  }

  /**
   * Extract text from PDF buffer - fallback approach
   */
  async extractTextFromPDF(fileBuffer: Buffer): Promise<ParsedContent> {
    // PDF parsing library temporarily unavailable
    return {
      text: "PDF content extraction requires additional setup. Please convert your PDF to text format or use a web URL for the content you want to analyze.",
      metadata: {
        title: 'PDF Document',
        contentType: 'pdf',
        source: 'buffer',
        wordCount: 0,
        extractionMethod: 'fallback',
        confidence: 0.0
      }
    };
  }

  /**
   * Parse PDF documents - fallback approach
   */
  async parsePDF(filePath: string): Promise<ParsedContent> {
    return {
      text: "PDF parsing requires additional libraries. Please use web URLs, text files, or Word documents for content analysis.",
      metadata: {
        title: path.basename(filePath, '.pdf'),
        contentType: 'pdf',
        source: filePath,
        wordCount: 0,
        extractionMethod: 'fallback',
        confidence: 0.0
      }
    };
  }

  /**
   * Extract text from DOCX buffer using mammoth
   */
  async extractTextFromDocx(fileBuffer: Buffer): Promise<ParsedContent> {
    try {
      const result = await mammoth.extractRawText({ buffer: fileBuffer });
      
      return {
        text: result.value,
        metadata: {
          title: 'Word Document',
          wordCount: result.value.split(/\s+/).length,
          contentType: 'docx',
          source: 'buffer',
          extractionMethod: 'mammoth',
          confidence: 0.98
        }
      };
    } catch (error) {
      throw new Error(`Failed to extract text from DOCX: ${error.message}`);
    }
  }

  /**
   * Parse Word documents using mammoth
   */
  async parseWordDocument(filePath: string): Promise<ParsedContent> {
    try {
      const fileBuffer = await fs.promises.readFile(filePath);
      const result = await this.extractTextFromDocx(fileBuffer);
      
      return {
        ...result,
        metadata: {
          ...result.metadata,
          title: path.basename(filePath),
          source: filePath
        }
      };
    } catch (error) {
      throw new Error(`Failed to parse Word document: ${error.message}`);
    }
  }

  /**
   * Parse CSV files and generate descriptive content
   */
  async parseCSV(filePath: string): Promise<ParsedContent> {
    try {
      const csvContent = fs.readFileSync(filePath, 'utf-8');
      const records = csvParse(csvContent, { 
        columns: true,
        skip_empty_lines: true 
      }) as Record<string, any>[];
      
      // Generate descriptive text about the CSV structure
      const headers = Object.keys(records[0] || {});
      const rowCount = records.length;
      
      let description = `CSV file with ${rowCount} rows and ${headers.length} columns.\n\n`;
      description += `Columns: ${headers.join(', ')}\n\n`;
      
      // Add sample data for context
      if (records.length > 0) {
        description += `Sample data:\n`;
        records.slice(0, 3).forEach((row: Record<string, any>, index: number) => {
          description += `Row ${index + 1}: ${JSON.stringify(row)}\n`;
        });
      }
      
      return {
        text: description,
        metadata: {
          title: path.basename(filePath),
          wordCount: description.split(/\s+/).length,
          contentType: 'csv',
          source: filePath
        }
      };
    } catch (error) {
      throw new Error(`Failed to parse CSV: ${(error as Error).message}`);
    }
  }

  /**
   * Parse direct text input (not from file)
   */
  async parseDirectText(textContent: string): Promise<ParsedContent> {
    const cleanText = textContent.trim();
    const wordCount = cleanText.split(/\s+/).filter(word => word.length > 0).length;
    
    return {
      text: cleanText,
      metadata: {
        title: 'Text Input',
        wordCount,
        contentType: 'text',
        source: 'direct-input',
        extractionMethod: 'direct',
        confidence: 1.0
      }
    };
  }

  /**
   * Parse plain text files
   */
  async parseText(filePath: string): Promise<ParsedContent> {
    try {
      const text = fs.readFileSync(filePath, 'utf-8');
      
      return {
        text,
        metadata: {
          title: path.basename(filePath),
          wordCount: text.split(/\s+/).length,
          contentType: 'text',
          source: filePath,
          extractionMethod: 'file-read',
          confidence: 1.0
        }
      };
    } catch (error) {
      throw new Error(`Failed to parse text file: ${(error as Error).message}`);
    }
  }

  /**
   * Extract text from HTML string using cheerio
   */
  async extractTextFromHTML(htmlString: string, sourceUrl?: string): Promise<ParsedContent> {
    try {
      const $ = cheerio.load(htmlString);
      
      // Remove script, style, and navigation elements
      $('script, style, nav, header, footer, aside, .sidebar, .navigation, .menu').remove();
      
      // Extract title
      const title = $('title').text() || $('h1').first().text() || 'Web Content';
      
      // Extract main content using semantic selectors
      let content = '';
      const contentSelectors = [
        'main', 'article', '.content', '#content', '.post', '.entry-content',
        '.article-body', '.story-body', '[role="main"]', '.post-content',
        '.blog-content', '.page-content'
      ];
      
      for (const selector of contentSelectors) {
        const element = $(selector);
        if (element.length > 0 && element.text().trim().length > 100) {
          content = element.text();
          break;
        }
      }
      
      // Fallback to body content if no main content found
      if (!content.trim()) {
        content = $('body').text();
      }
      
      // Clean and normalize whitespace
      content = content
        .replace(/\s+/g, ' ')
        .replace(/\n\s*\n/g, '\n\n')
        .trim();
      
      return {
        text: content,
        metadata: {
          title: title.trim(),
          wordCount: content.split(/\s+/).filter(word => word.length > 0).length,
          contentType: 'html',
          source: sourceUrl || 'html-string',
          extractionMethod: 'cheerio',
          confidence: 0.90
        }
      };
    } catch (error) {
      throw new Error(`Failed to extract text from HTML: ${error}`);
    }
  }

  /**
   * Parse web content from URLs
   */
  async parseWebContent(url: string): Promise<ParsedContent> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; KnowledgeBot/1.0)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const html = await response.text();
      const result = await this.extractTextFromHTML(html, url);
      
      return {
        ...result,
        metadata: {
          ...result.metadata,
          source: url
        }
      };
    } catch (error) {
      throw new Error(`Failed to parse web content: ${error}`);
    }
  }

  /**
   * Parse images using OCR (Tesseract.js)
   */
  async parseImage(imagePath: string): Promise<ParsedContent> {
    try {
      const { data: { text } } = await Tesseract.recognize(imagePath, 'eng');
      
      return {
        text: text.trim(),
        metadata: {
          title: path.basename(imagePath),
          wordCount: text.trim().split(/\s+/).length,
          contentType: 'image',
          source: imagePath
        }
      };
    } catch (error) {
      throw new Error(`Failed to parse image: ${(error as Error).message}`);
    }
  }

  /**
   * Parse YouTube videos by extracting transcript
   */
  async parseYouTubeVideo(url: string): Promise<ParsedContent> {
    try {
      const youtube = await Innertube.create();
      const videoId = this.extractYouTubeVideoId(url);
      const video = await youtube.getInfo(videoId);
      
      const transcript = await video.getTranscript();
      const text = transcript?.transcript?.content?.body?.initial_segments
        ?.map((segment: any) => segment.snippet?.text || '')
        .join(' ') || '';
      
      const title = video.basic_info?.title || `YouTube Video: ${videoId}`;
      
      return {
        text,
        metadata: {
          title,
          wordCount: text.split(/\s+/).length,
          contentType: 'youtube',
          source: url
        }
      };
    } catch (error) {
      throw new Error(`Failed to parse YouTube video: ${(error as Error).message}`);
    }
  }

  /**
   * Extract YouTube video ID from URL
   */
  private extractYouTubeVideoId(url: string): string {
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
    return match ? match[1] : 'Unknown';
  }

  /**
   * Parse content from buffer (for uploaded files)
   */
  async parseFromBuffer(buffer: Buffer, filename: string, mimeType?: string): Promise<ParsedContent> {
    const tempPath = path.join('/tmp', filename);
    fs.writeFileSync(tempPath, buffer);
    
    try {
      const result = await this.parseContent(tempPath);
      return result;
    } finally {
      // Clean up temp file
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    }
  }

  /**
   * Validate if content type is supported
   */
  isContentTypeSupported(contentType: string): boolean {
    const supportedTypes = ['pdf', 'docx', 'csv', 'text', 'url', 'image', 'youtube'];
    return supportedTypes.includes(contentType);
  }

  /**
   * Get supported file extensions
   */
  getSupportedExtensions(): string[] {
    return ['.pdf', '.docx', '.csv', '.txt', '.jpg', '.jpeg', '.png', '.gif'];
  }

  /**
   * Generate GPT-powered hierarchical outline from parsed content
   */
  async generateOutline(content: ParsedContent): Promise<OutlineTree> {
    const startTime = Date.now();
    
    try {
      const outline = await this.generateOutlineFromText(
        content.text, 
        content.metadata.title || 'Document'
      );
      
      const processingTime = Date.now() - startTime;
      
      return {
        root: {
          id: 'root',
          title: content.metadata.title || 'Document',
          description: this.generateDocumentSummary(content),
          level: 0,
          children: outline
        },
        metadata: {
          totalNodes: this.countNodes(outline) + 1,
          maxDepth: this.getMaxDepth(outline),
          generatedAt: new Date(),
          sourceType: content.metadata.contentType,
          processingTime
        }
      };
    } catch (error) {
      throw new Error(`Failed to generate outline: ${error}`);
    }
  }

  /**
   * Generate outline from text using GPT-4o
   */
  private async generateOutlineFromText(text: string, title: string): Promise<OutlineNode[]> {
    // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
    const prompt = `Analyze the following content and create a comprehensive hierarchical outline. 

Title: ${title}

Content: ${text.substring(0, 8000)}

Create a structured outline that:
1. Identifies main topics and subtopics
2. Provides clear descriptions for each section
3. Uses proper hierarchical levels (1-4 levels max)
4. Includes key concepts and important details

Respond with JSON in this exact format:
{
  "outline": [
    {
      "id": "unique-id-1",
      "title": "Main Topic Title",
      "description": "Brief description of what this section covers",
      "level": 1,
      "children": [
        {
          "id": "unique-id-2",
          "title": "Subtopic Title",
          "description": "Description of subtopic",
          "level": 2,
          "children": []
        }
      ]
    }
  ]
}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are an expert content analyst. Create detailed, hierarchical outlines that capture the structure and key concepts of documents."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
        max_tokens: 2000
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return result.outline || [];
    } catch (error) {
      // Fallback to simple structure extraction
      return this.fallbackOutlineGeneration(text, title);
    }
  }

  /**
   * Fallback outline generation when GPT fails
   */
  private fallbackOutlineGeneration(text: string, title: string): OutlineNode[] {
    const lines = text.split('\n');
    const outline: OutlineNode[] = [];
    let currentId = 1;

    // Look for potential headings and structure
    const headingPatterns = [
      /^#+\s+(.+)$/,  // Markdown headers
      /^(\d+\.?\s+.+)$/,  // Numbered lists
      /^([A-Z][^.!?]*[:.])$/,  // Capitalized statements ending with colon
    ];

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length < 5) continue;

      for (const pattern of headingPatterns) {
        const match = trimmed.match(pattern);
        if (match) {
          outline.push({
            id: `node-${currentId++}`,
            title: match[1].replace(/^#+\s*/, '').replace(/[:.]$/, ''),
            description: `Content section: ${match[1]}`,
            level: 1,
            children: []
          });
          break;
        }
      }

      if (outline.length >= 8) break; // Limit fallback outline size
    }

    // If no structure found, create basic sections
    if (outline.length === 0) {
      const wordCount = text.split(/\s+/).length;
      const sections = Math.min(Math.ceil(wordCount / 200), 5);
      
      for (let i = 0; i < sections; i++) {
        outline.push({
          id: `section-${i + 1}`,
          title: `Section ${i + 1}`,
          description: `Part ${i + 1} of the document content`,
          level: 1,
          children: []
        });
      }
    }

    return outline;
  }

  /**
   * Generate document summary
   */
  private generateDocumentSummary(content: ParsedContent): string {
    const { text, metadata } = content;
    const wordCount = metadata.wordCount;
    const contentType = metadata.contentType;
    
    const preview = text.substring(0, 200).trim();
    return `${contentType.toUpperCase()} document containing ${wordCount} words. ${preview}...`;
  }

  /**
   * Count total nodes in outline tree
   */
  private countNodes(outline: OutlineNode[]): number {
    let count = 0;
    for (const node of outline) {
      count += 1 + this.countNodes(node.children);
    }
    return count;
  }

  /**
   * Get maximum depth of outline tree
   */
  private getMaxDepth(outline: OutlineNode[], currentDepth = 1): number {
    let maxDepth = currentDepth;
    for (const node of outline) {
      if (node.children.length > 0) {
        const childDepth = this.getMaxDepth(node.children, currentDepth + 1);
        maxDepth = Math.max(maxDepth, childDepth);
      }
    }
    return maxDepth;
  }
}

export const contentParsingService = new ContentParsingService();