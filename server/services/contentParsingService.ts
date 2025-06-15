import PDFParse from 'pdf-parse';
import mammoth from 'mammoth';
import { parse as csvParse } from 'csv-parse/sync';
import Tesseract from 'tesseract.js';
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import { Innertube } from 'youtubei.js';
import fs from 'fs';
import path from 'path';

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
  
  /**
   * Main entry point for content parsing
   */
  async parseContent(source: string, contentType?: string): Promise<ParsedContent> {
    const detectedType = contentType || this.detectContentType(source);
    
    switch (detectedType) {
      case 'pdf':
        return this.parsePDF(source);
      case 'docx':
        return this.parseWordDocument(source);
      case 'csv':
        return this.parseCSV(source);
      case 'text':
        return this.parseText(source);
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
   * Extract text from PDF buffer using pdf-parse
   */
  async extractTextFromPDF(fileBuffer: Buffer): Promise<ParsedContent> {
    try {
      const data = await PDFParse(fileBuffer);
      
      return {
        text: data.text,
        metadata: {
          title: data.info?.Title || 'PDF Document',
          pages: data.numpages,
          contentType: 'pdf',
          source: 'buffer',
          wordCount: data.text.split(/\s+/).length,
          extractionMethod: 'pdf-parse',
          confidence: 0.95
        }
      };
    } catch (error) {
      throw new Error(`Failed to extract text from PDF: ${error.message}`);
    }
  }

  /**
   * Parse PDF documents using pdf-parse
   */
  async parsePDF(filePath: string): Promise<ParsedContent> {
    try {
      const fileBuffer = await fs.promises.readFile(filePath);
      return await this.extractTextFromPDF(fileBuffer);
    } catch (error) {
      throw new Error(`Failed to parse PDF: ${error.message}`);
    }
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
          source: filePath
        }
      };
    } catch (error) {
      throw new Error(`Failed to parse text file: ${(error as Error).message}`);
    }
  }

  /**
   * Parse web content from URLs
   */
  async parseWebContent(url: string): Promise<ParsedContent> {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const html = await response.text();
      const $ = cheerio.load(html);
      
      // Remove script and style elements
      $('script, style, nav, footer, aside').remove();
      
      // Extract title
      const title = $('title').text() || $('h1').first().text() || 'Web Content';
      
      // Extract main content
      const mainContent = $('main').text() || $('article').text() || $('body').text();
      const cleanText = mainContent.replace(/\s+/g, ' ').trim();
      
      return {
        text: cleanText,
        metadata: {
          title,
          wordCount: cleanText.split(/\s+/).length,
          contentType: 'url',
          source: url
        }
      };
    } catch (error) {
      throw new Error(`Failed to parse web content: ${(error as Error).message}`);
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
}

export const contentParsingService = new ContentParsingService();