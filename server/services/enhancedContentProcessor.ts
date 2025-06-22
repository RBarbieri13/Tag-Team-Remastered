import OpenAI from 'openai';
import { contentParsingService, ParsedContent } from './contentParsingService';
import { OutlineTree, OutlineNode } from '@shared/schema';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export class EnhancedContentProcessor {
  /**
   * Main processing pipeline that extracts content and generates outline
   */
  async processContent(source: string, contentType?: string): Promise<{
    parsedContent: ParsedContent;
    outline: OutlineTree;
    summary: string;
  }> {
    const startTime = Date.now();

    // Step 1: Extract text using existing content parsing service
    const parsedContent = await contentParsingService.parseContent(source, contentType);
    
    // Step 2: Generate outline using GPT-4o
    const outline = await this.generateOutline(parsedContent.text, parsedContent.metadata.title || 'Content');
    
    // Step 3: Generate summary
    const summary = await this.generateSummary(parsedContent.text);
    
    const processingTime = Date.now() - startTime;
    
    // Update outline metadata with processing time
    outline.metadata.processingTime = processingTime;
    
    return {
      parsedContent,
      outline,
      summary
    };
  }

  /**
   * Generate hierarchical outline from text using GPT-4o
   */
  async generateOutline(text: string, title: string): Promise<OutlineTree> {
    try {
      // Handle long content by truncating or splitting
      const maxTokens = 8000; // Conservative estimate for GPT-4o context
      const processedText = this.prepareTextForProcessing(text, maxTokens);
      
      // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are a knowledge mapping assistant. You will read the user's content and produce a structured mind-map outline with brief explanations.

            Create a hierarchical outline of the key points in the content. Return the result as a JSON object with this exact structure:
            {
              "outline": {
                "id": "root",
                "title": "Main Title",
                "description": "Brief overview of the content",
                "level": 0,
                "children": [
                  {
                    "id": "unique-id",
                    "title": "Section Title",
                    "description": "Brief explanation of this section",
                    "level": 1,
                    "children": [
                      {
                        "id": "subsection-id",
                        "title": "Subsection Title", 
                        "description": "Brief explanation",
                        "level": 2,
                        "children": []
                      }
                    ]
                  }
                ]
              }
            }

            Guidelines:
            - Create 2-4 main sections (level 1)
            - Each main section can have 2-5 subsections (level 2)
            - Keep descriptions concise but informative (1-2 sentences)
            - Use descriptive, specific titles
            - Generate unique IDs using kebab-case
            - Maximum depth of 3 levels (0, 1, 2)`
          },
          {
            role: "user",
            content: `Title: ${title}\n\nContent: ${processedText}\n\nGenerate a structured outline for this content.`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
        max_tokens: 2000
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      if (!result.outline) {
        throw new Error('Invalid outline format from GPT');
      }

      return this.formatOutlineTree(result.outline, title);

    } catch (error) {
      console.error('Error generating GPT outline:', error);
      return this.generateFallbackOutline(text, title);
    }
  }

  /**
   * Generate a one-paragraph summary
   */
  async generateSummary(text: string): Promise<string> {
    try {
      const processedText = this.prepareTextForProcessing(text, 4000);
      
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are a content summarization expert. Create a clear, concise one-paragraph summary that captures the main points and key insights of the content. Keep it informative but brief (2-4 sentences)."
          },
          {
            role: "user",
            content: `Summarize this content:\n\n${processedText}`
          }
        ],
        temperature: 0.3,
        max_tokens: 200
      });

      return response.choices[0].message.content || 'Summary generation failed.';

    } catch (error) {
      console.error('Error generating summary:', error);
      return this.generateFallbackSummary(text);
    }
  }

  /**
   * Prepare text for GPT processing (handle length limits)
   */
  private prepareTextForProcessing(text: string, maxTokens: number): string {
    // Rough estimate: 1 token ≈ 4 characters
    const maxChars = maxTokens * 4;
    
    if (text.length <= maxChars) {
      return text;
    }

    // Truncate intelligently - prefer complete sentences
    const truncated = text.substring(0, maxChars);
    const lastSentence = truncated.lastIndexOf('.');
    
    if (lastSentence > maxChars * 0.8) {
      return truncated.substring(0, lastSentence + 1);
    }
    
    return truncated + '...';
  }

  /**
   * Format GPT response into OutlineTree structure
   */
  private formatOutlineTree(outline: any, title: string): OutlineTree {
    const processedOutline = this.processOutlineNode(outline);
    
    return {
      root: processedOutline,
      metadata: {
        totalNodes: this.countNodes(processedOutline),
        maxDepth: this.calculateMaxDepth(processedOutline),
        generatedAt: new Date(),
        sourceType: 'text',
        processingTime: 0 // Will be set by caller
      }
    };
  }

  /**
   * Process outline node recursively
   */
  private processOutlineNode(node: any): OutlineNode {
    return {
      id: node.id || this.generateId(),
      title: node.title || 'Untitled',
      description: node.description || '',
      level: node.level || 0,
      children: (node.children || []).map((child: any) => this.processOutlineNode(child))
    };
  }

  /**
   * Count total nodes in outline
   */
  private countNodes(node: OutlineNode): number {
    return 1 + node.children.reduce((sum, child) => sum + this.countNodes(child), 0);
  }

  /**
   * Calculate maximum depth
   */
  private calculateMaxDepth(node: OutlineNode): number {
    if (node.children.length === 0) return node.level;
    return Math.max(...node.children.map(child => this.calculateMaxDepth(child)));
  }

  /**
   * Generate fallback outline when GPT fails
   */
  private generateFallbackOutline(text: string, title: string): OutlineTree {
    const words = text.split(/\s+/).length;
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    
    const root: OutlineNode = {
      id: 'root',
      title: title,
      description: `Document with ${words} words and ${paragraphs.length} paragraphs`,
      level: 0,
      children: []
    };

    // Create simple structure based on paragraphs
    paragraphs.slice(0, 5).forEach((paragraph, index) => {
      const firstSentence = paragraph.split('.')[0] + '.';
      root.children.push({
        id: `section-${index + 1}`,
        title: firstSentence.length > 50 ? `Section ${index + 1}` : firstSentence,
        description: paragraph.substring(0, 100) + (paragraph.length > 100 ? '...' : ''),
        level: 1,
        children: []
      });
    });

    return {
      root,
      metadata: {
        totalNodes: this.countNodes(root),
        maxDepth: this.calculateMaxDepth(root),
        generatedAt: new Date(),
        sourceType: 'text',
        processingTime: 0
      }
    };
  }

  /**
   * Generate fallback summary
   */
  private generateFallbackSummary(text: string): string {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
    const firstSentences = sentences.slice(0, 3).join('. ').trim();
    return firstSentences + (firstSentences.endsWith('.') ? '' : '.');
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return 'node-' + Math.random().toString(36).substr(2, 9);
  }
}

export const enhancedContentProcessor = new EnhancedContentProcessor();