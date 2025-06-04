import { eq, desc, and, gte, lte, like, sql } from "drizzle-orm";
import { db } from "../db";
import { 
  newsSources, 
  newsArticles, 
  newsCategories, 
  newsTags, 
  newsArticleTags,
  newsletterSubscriptions,
  type NewsSource,
  type NewsArticle,
  type InsertNewsSource,
  type InsertNewsArticle,
  type SearchNewsRequest 
} from "@shared/schema";
import * as cheerio from "cheerio";
import { generateEmbedding } from "./openaiService";

interface ScrapingResult {
  title: string;
  content: string;
  summary: string;
  publishedAt: Date;
  url: string;
  metadata?: {
    author?: string;
    wordCount?: number;
    language?: string;
  };
}

interface NewsletterExtractResult {
  articles: ScrapingResult[];
  source: string;
  extractedAt: Date;
}

export class NewsAggregationService {
  private userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  ];

  // RSS Feed Processing
  async extractFromRSS(rssUrl: string): Promise<ScrapingResult[]> {
    try {
      const response = await fetch(rssUrl, {
        headers: {
          'User-Agent': this.getRandomUserAgent(),
          'Accept': 'application/rss+xml, application/xml, text/xml',
        }
      });

      if (!response.ok) {
        throw new Error(`RSS fetch failed: ${response.status}`);
      }

      const rssText = await response.text();
      const $ = cheerio.load(rssText, { xmlMode: true });

      const articles: ScrapingResult[] = [];

      $('item').each((_, element) => {
        const $item = $(element);
        const title = $item.find('title').text().trim();
        const link = $item.find('link').text().trim();
        const description = $item.find('description').text().trim();
        const pubDate = $item.find('pubDate').text().trim();

        if (title && link) {
          articles.push({
            title,
            content: description,
            summary: this.generateSummary(description),
            publishedAt: pubDate ? new Date(pubDate) : new Date(),
            url: link,
            metadata: {
              wordCount: description.split(' ').length,
              language: 'en'
            }
          });
        }
      });

      return articles;
    } catch (error) {
      console.error('RSS extraction failed:', error);
      return [];
    }
  }

  // Website Scraping with Anti-Bot Detection
  async extractFromWebsite(url: string, selectors?: { title?: string; content?: string; date?: string }): Promise<ScrapingResult[]> {
    try {
      await this.randomDelay();
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': this.getRandomUserAgent(),
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'DNT': '1',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        }
      });

      if (!response.ok) {
        throw new Error(`Website fetch failed: ${response.status}`);
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      // Remove script tags, ads, and navigation
      $('script, style, nav, header, footer, .ad, .advertisement, .sidebar').remove();

      const articles: ScrapingResult[] = [];

      if (selectors?.title && selectors?.content) {
        // Use custom selectors
        $(selectors.title).each((_, element) => {
          const title = $(element).text().trim();
          const contentElement = $(element).closest('article, .post, .entry').find(selectors.content!);
          const content = contentElement.text().trim();
          
          if (title && content) {
            articles.push({
              title,
              content,
              summary: this.generateSummary(content),
              publishedAt: new Date(),
              url,
              metadata: {
                wordCount: content.split(' ').length
              }
            });
          }
        });
      } else {
        // Auto-detect article structure
        const articleSelectors = [
          'article h1, article h2',
          '.post-title, .entry-title',
          'h1.title, h2.title',
          '.headline'
        ];

        for (const selector of articleSelectors) {
          if (articles.length > 0) break;

          $(selector).each((_, element) => {
            const title = $(element).text().trim();
            const $article = $(element).closest('article, .post, .entry, .content');
            const content = $article.find('p').text().trim() || $article.text().trim();

            if (title && content && content.length > 100) {
              articles.push({
                title,
                content,
                summary: this.generateSummary(content),
                publishedAt: new Date(),
                url,
                metadata: {
                  wordCount: content.split(' ').length
                }
              });
            }
          });
        }
      }

      return articles;
    } catch (error) {
      console.error('Website extraction failed:', error);
      return [];
    }
  }

  // Newsletter Email Processing
  async processNewsletterEmail(emailContent: string, sourceId: number): Promise<NewsletterExtractResult> {
    try {
      const $ = cheerio.load(emailContent);
      
      // Remove tracking pixels, unsubscribe links, and headers/footers
      $('img[width="1"], img[height="1"]').remove(); // Tracking pixels
      $('a[href*="unsubscribe"], a[href*="opt-out"]').remove();
      $('.header, .footer, .email-header, .email-footer').remove();

      const articles: ScrapingResult[] = [];
      
      // Extract main content sections
      const contentSections = [
        '.article, .story, .news-item',
        'tr td[style*="padding"]', // Email table cells
        'div[style*="font-family"]' // Styled divs
      ];

      for (const selector of contentSections) {
        $(selector).each((_, element) => {
          const $element = $(element);
          const text = $element.text().trim();
          
          if (text.length > 200) { // Substantial content
            const title = this.extractTitleFromContent(text);
            const content = text;
            
            articles.push({
              title: title || 'Newsletter Update',
              content,
              summary: this.generateSummary(content),
              publishedAt: new Date(),
              url: `newsletter://source-${sourceId}/${Date.now()}`,
              metadata: {
                wordCount: content.split(' ').length,
                contentType: 'newsletter'
              }
            });
          }
        });
      }

      // If no structured content found, process as single article
      if (articles.length === 0) {
        const bodyText = $('body').text().trim();
        if (bodyText.length > 100) {
          articles.push({
            title: 'Newsletter Update',
            content: bodyText,
            summary: this.generateSummary(bodyText),
            publishedAt: new Date(),
            url: `newsletter://source-${sourceId}/${Date.now()}`,
            metadata: {
              wordCount: bodyText.split(' ').length,
              contentType: 'newsletter'
            }
          });
        }
      }

      return {
        articles,
        source: `source-${sourceId}`,
        extractedAt: new Date()
      };
    } catch (error) {
      console.error('Newsletter processing failed:', error);
      return {
        articles: [],
        source: `source-${sourceId}`,
        extractedAt: new Date()
      };
    }
  }

  // Hacker News API Integration
  async extractFromHackerNews(): Promise<ScrapingResult[]> {
    try {
      // Get top stories
      const topStoriesResponse = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
      const topStoryIds = await topStoriesResponse.json();
      
      const articles: ScrapingResult[] = [];
      
      // Get first 10 stories
      for (const id of topStoryIds.slice(0, 10)) {
        try {
          const storyResponse = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
          const story = await storyResponse.json();
          
          if (story && story.title && !story.deleted) {
            articles.push({
              title: story.title,
              content: story.text || story.title,
              summary: story.text ? this.generateSummary(story.text) : story.title,
              publishedAt: new Date(story.time * 1000),
              url: story.url || `https://news.ycombinator.com/item?id=${story.id}`,
              metadata: {
                author: story.by,
                wordCount: (story.text || story.title).split(' ').length
              }
            });
          }
        } catch (error) {
          console.error(`Failed to fetch story ${id}:`, error);
        }
      }
      
      return articles;
    } catch (error) {
      console.error('Hacker News extraction failed:', error);
      return [];
    }
  }

  // AI-powered content analysis and categorization
  async analyzeContent(article: ScrapingResult): Promise<{ 
    category: string; 
    tags: string[]; 
    impactScore: number; 
    sentiment: string 
  }> {
    try {
      const prompt = `Analyze this AI/tech news article and provide:
1. Category (one of: AI Models, AI Tools, Company News, Research, Funding, Product Launch, Industry Analysis)
2. Relevant tags (3-5 keywords)
3. Impact score (0-10, where 10 is major industry news)
4. Sentiment (positive, negative, neutral)

Title: ${article.title}
Content: ${article.content.substring(0, 1000)}

Respond in JSON format: {"category": "...", "tags": ["..."], "impactScore": 0, "sentiment": "..."}`;

      // Use OpenAI for analysis - the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: "gpt-4o",
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
          max_tokens: 200,
        }),
      });

      if (!response.ok) {
        throw new Error('OpenAI API request failed');
      }

      const data = await response.json();
      const analysis = JSON.parse(data.choices[0].message.content);

      return {
        category: analysis.category || 'General',
        tags: analysis.tags || [],
        impactScore: Math.min(Math.max(analysis.impactScore || 5, 0), 10),
        sentiment: analysis.sentiment || 'neutral'
      };
    } catch (error) {
      console.error('Content analysis failed:', error);
      return {
        category: 'General',
        tags: [],
        impactScore: 5,
        sentiment: 'neutral'
      };
    }
  }

  // Database operations
  async saveArticle(article: ScrapingResult, sourceId: number, analysis: any): Promise<NewsArticle | null> {
    try {
      // Check for duplicates
      const existingArticle = await db
        .select()
        .from(newsArticles)
        .where(and(
          eq(newsArticles.title, article.title),
          eq(newsArticles.sourceId, sourceId)
        ))
        .limit(1);

      if (existingArticle.length > 0) {
        return null; // Skip duplicate
      }

      // Get or create category
      let categoryId: number | null = null;
      if (analysis.category) {
        const category = await this.getOrCreateCategory(analysis.category);
        categoryId = category.id;
      }

      // Generate embedding for semantic search
      const embedding = await generateEmbedding(`${article.title} ${article.summary}`);

      const insertedArticle = await db
        .insert(newsArticles)
        .values({
          sourceId,
          categoryId,
          title: article.title,
          url: article.url,
          content: article.content,
          summary: article.summary,
          fullSummary: article.content.length > 500 ? article.content.substring(0, 500) + '...' : article.content,
          publishedAt: article.publishedAt,
          impactScore: analysis.impactScore,
          sentiment: analysis.sentiment,
          embedding,
          metadata: article.metadata,
        })
        .returning();

      // Save tags
      if (analysis.tags && analysis.tags.length > 0) {
        await this.saveArticleTags(insertedArticle[0].id, analysis.tags);
      }

      return insertedArticle[0];
    } catch (error) {
      console.error('Failed to save article:', error);
      return null;
    }
  }

  async getOrCreateCategory(name: string): Promise<{ id: number; name: string }> {
    const existing = await db
      .select()
      .from(newsCategories)
      .where(eq(newsCategories.name, name))
      .limit(1);

    if (existing.length > 0) {
      return existing[0];
    }

    const inserted = await db
      .insert(newsCategories)
      .values({ name })
      .returning();

    return inserted[0];
  }

  async saveArticleTags(articleId: number, tagNames: string[]): Promise<void> {
    for (const tagName of tagNames) {
      try {
        // Get or create tag
        let tag = await db
          .select()
          .from(newsTags)
          .where(eq(newsTags.name, tagName))
          .limit(1);

        if (tag.length === 0) {
          const inserted = await db
            .insert(newsTags)
            .values({ name: tagName })
            .returning();
          tag = inserted;
        }

        // Link article to tag
        await db
          .insert(newsArticleTags)
          .values({
            articleId,
            tagId: tag[0].id,
          })
          .onConflictDoNothing();
      } catch (error) {
        console.error(`Failed to save tag ${tagName}:`, error);
      }
    }
  }

  // Utility methods
  private getRandomUserAgent(): string {
    return this.userAgents[Math.floor(Math.random() * this.userAgents.length)];
  }

  private async randomDelay(): Promise<void> {
    const delay = Math.random() * 3000 + 1000; // 1-4 seconds
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  private generateSummary(content: string): string {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);
    return sentences.slice(0, 3).join('. ').trim() + (sentences.length > 3 ? '...' : '');
  }

  private extractTitleFromContent(content: string): string | null {
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    for (const line of lines.slice(0, 5)) { // Check first 5 lines
      if (line.length > 20 && line.length < 200 && !line.includes('@')) {
        return line.trim();
      }
    }
    return null;
  }
}

export const newsAggregationService = new NewsAggregationService();