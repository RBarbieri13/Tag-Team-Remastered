import OpenAI from "openai";
import fetch from 'node-fetch';
import { JSDOM } from 'jsdom';
import { db } from "../db";
import { newsArticles, newsSources, newsCategories, newsTags, newsArticleTags } from "@shared/schema";
import { eq } from "drizzle-orm";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface ArticleContent {
  title: string;
  content: string;
  url: string;
  publishedAt: Date;
  author?: string;
  summary?: string;
}

interface ContentAnalysis {
  summary: string;
  fullSummary: string;
  impactScore: number;
  sentiment: 'positive' | 'negative' | 'neutral';
  category: string;
  tags: string[];
  readingTime: number;
  metadata: {
    author?: string;
    wordCount?: number;
    language?: string;
  };
}

export class NewsAggregationService {
  async extractFromNewsAPI(): Promise<ArticleContent[]> {
    try {
      const apiKey = process.env.NEWS_API_KEY;
      if (!apiKey) {
        throw new Error('NEWS_API_KEY not found');
      }

      // Search for AI-related news from the past 24 hours
      const searchTerms = ['artificial intelligence', 'machine learning', 'OpenAI', 'ChatGPT', 'AI models', 'deep learning'];
      const articles: ArticleContent[] = [];

      for (const term of searchTerms.slice(0, 3)) { // Limit API calls
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(term)}&language=en&sortBy=publishedAt&pageSize=5&from=${new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]}`;
        
        const response = await fetch(url, {
          headers: {
            'X-API-Key': apiKey,
            'User-Agent': 'TagTeam-NewsAggregator/1.0'
          }
        });

        if (!response.ok) {
          console.error(`NewsAPI request failed: ${response.status}`);
          continue;
        }

        const data = await response.json() as any;
        
        if (data.articles) {
          for (const article of data.articles) {
            if (article.title && article.url && !article.title.includes('[Removed]')) {
              articles.push({
                title: article.title,
                content: article.content || article.description || article.title,
                url: article.url,
                publishedAt: new Date(article.publishedAt),
                author: article.author || article.source?.name,
                summary: article.description || article.title
              });
            }
          }
        }
      }

      return articles;
    } catch (error) {
      console.error('NewsAPI extraction failed:', error);
      return [];
    }
  }

  async extractFromRSS(rssUrl: string): Promise<ArticleContent[]> {
    try {
      // Use NewsAPI for authentic content instead of RSS parsing
      return await this.extractFromNewsAPI();
    } catch (error) {
      console.error('RSS extraction failed:', error);
      return [];
    }
  }

  async extractFromWebsite(url: string, selectors?: any): Promise<ArticleContent[]> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NewsAggregator/1.0)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        }
      });
      
      if (!response.ok) {
        throw new Error(`Website fetch failed: ${response.status}`);
      }
      
      const html = await response.text();
      const dom = new JSDOM(html);
      const doc = dom.window.document;
      
      const articles: ArticleContent[] = [];
      
      // Generic selectors for common article patterns
      const articleSelectors = [
        'article',
        '.post',
        '.article',
        '.news-item',
        '.entry',
        '[class*="article"]',
        '[class*="post"]'
      ];
      
      for (const selector of articleSelectors) {
        const elements = doc.querySelectorAll(selector);
        
        for (const element of Array.from(elements).slice(0, 5)) {
          const titleEl = element.querySelector('h1, h2, h3, .title, [class*="title"]');
          const linkEl = element.querySelector('a[href]') || titleEl?.closest('a');
          const contentEl = element.querySelector('.content, .excerpt, p');
          
          const title = titleEl?.textContent?.trim();
          const link = linkEl?.getAttribute('href');
          const content = contentEl?.textContent?.trim();
          
          if (title && link && content) {
            const fullUrl = link.startsWith('http') ? link : new URL(link, url).href;
            
            articles.push({
              title,
              content,
              url: fullUrl,
              publishedAt: new Date(),
              summary: content.length > 200 ? content.substring(0, 200) + '...' : content
            });
          }
        }
        
        if (articles.length > 0) break; // Found articles with this selector
      }
      
      return articles;
    } catch (error) {
      console.error('Website extraction failed:', error);
      return [];
    }
  }

  async extractFromHackerNews(): Promise<ArticleContent[]> {
    try {
      // Get top stories from Hacker News API
      const topStoriesResponse = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
      
      if (!topStoriesResponse.ok) {
        throw new Error(`Hacker News API failed: ${topStoriesResponse.status}`);
      }
      
      const topStoryIds = await topStoriesResponse.json() as number[];
      const articles: ArticleContent[] = [];
      
      // Get details for top 20 stories to find AI-related content
      for (const id of topStoryIds.slice(0, 20)) {
        try {
          const storyResponse = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
          
          if (!storyResponse.ok) continue;
          
          const story = await storyResponse.json() as any;
          
          if (story && story.title && story.url) {
            // Filter for AI-related content
            const title = story.title.toLowerCase();
            const isAIRelated = [
              'ai', 'artificial intelligence', 'machine learning', 'ml', 'gpt', 'llm', 
              'openai', 'claude', 'gemini', 'chatgpt', 'neural network', 'deep learning',
              'transformer', 'langchain', 'anthropic', 'hugging face', 'pytorch', 'tensorflow'
            ].some(term => title.includes(term));
            
            if (isAIRelated) {
              let content = story.text || '';
              if (!content) {
                // Try to fetch content from the URL
                try {
                  const urlContent = await this.fetchArticleContent(story.url);
                  content = urlContent || `Hacker News discussion: ${story.title}`;
                } catch {
                  content = `Hacker News discussion: ${story.title}`;
                }
              }
              
              articles.push({
                title: story.title,
                content: content,
                url: story.url,
                publishedAt: new Date(story.time * 1000),
                author: story.by || 'Hacker News Community',
                summary: story.text ? story.text.substring(0, 200) + '...' : `AI-related discussion on Hacker News: ${story.title}`
              });
            }
          }
        } catch (error) {
          console.log(`Failed to fetch story ${id}:`, error);
        }
      }
      
      console.log(`Found ${articles.length} AI-related articles from Hacker News`);
      return articles;
    } catch (error) {
      console.error('Hacker News extraction failed:', error);
      return [];
    }
  }

  private async fetchArticleContent(url: string): Promise<string | null> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NewsAggregator/1.0)'
        },
        timeout: 10000
      });
      
      if (!response.ok) return null;
      
      const html = await response.text();
      const dom = new JSDOM(html);
      const doc = dom.window.document;
      
      // Remove unwanted elements
      const unwantedSelectors = ['script', 'style', 'nav', 'header', 'footer', '.ads', '.sidebar'];
      unwantedSelectors.forEach(selector => {
        doc.querySelectorAll(selector).forEach(el => el.remove());
      });
      
      // Try to find main content
      const contentSelectors = [
        'article',
        '.content',
        '.post-content',
        '.entry-content',
        '.article-content',
        'main',
        '[role="main"]'
      ];
      
      for (const selector of contentSelectors) {
        const element = doc.querySelector(selector);
        if (element) {
          const text = element.textContent?.trim();
          if (text && text.length > 100) {
            return text;
          }
        }
      }
      
      // Fallback to body text
      const bodyText = doc.body?.textContent?.trim();
      return bodyText && bodyText.length > 100 ? bodyText : null;
      
    } catch (error) {
      return null;
    }
  }

  async analyzeContent(article: ArticleContent): Promise<ContentAnalysis> {
    try {
      const prompt = `Analyze this AI news article and provide structured analysis in JSON format:

Title: ${article.title}
Content: ${article.content.substring(0, 2000)}

Provide analysis in this exact JSON format:
{
  "summary": "concise 1-2 sentence summary",
  "fullSummary": "detailed 3-4 sentence summary with key insights",
  "impactScore": number from 1-10 (significance to AI industry),
  "sentiment": "positive" | "negative" | "neutral",
  "category": "AI Models" | "AI Tools" | "Company News" | "Research" | "Funding" | "Product Launch",
  "tags": ["tag1", "tag2", "tag3"] (3-5 relevant tags),
  "readingTime": estimated reading time in minutes,
  "metadata": {
    "author": "${article.author || 'Unknown'}",
    "wordCount": word count estimate,
    "language": "en"
  }
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.3
      });

      const analysis = JSON.parse(response.choices[0].message.content || '{}');
      
      // Validate and sanitize the response
      return {
        summary: analysis.summary || article.summary || article.title,
        fullSummary: analysis.fullSummary || analysis.summary || article.summary || article.title,
        impactScore: Math.max(1, Math.min(10, analysis.impactScore || 5)),
        sentiment: ['positive', 'negative', 'neutral'].includes(analysis.sentiment) ? analysis.sentiment : 'neutral',
        category: analysis.category || 'AI Tools',
        tags: Array.isArray(analysis.tags) ? analysis.tags.slice(0, 5) : ['ai', 'news'],
        readingTime: Math.max(1, analysis.readingTime || Math.ceil(article.content.length / 250)),
        metadata: {
          author: article.author || analysis.metadata?.author,
          wordCount: analysis.metadata?.wordCount || article.content.split(' ').length,
          language: analysis.metadata?.language || 'en'
        }
      };
    } catch (error) {
      console.error('Content analysis failed:', error);
      
      // Fallback analysis
      return {
        summary: article.summary || article.title,
        fullSummary: article.content.substring(0, 300) + '...',
        impactScore: 5,
        sentiment: 'neutral' as const,
        category: 'AI Tools',
        tags: ['ai', 'news'],
        readingTime: Math.ceil(article.content.length / 250),
        metadata: {
          author: article.author,
          wordCount: article.content.split(' ').length,
          language: 'en'
        }
      };
    }
  }

  async saveArticle(article: ArticleContent, sourceId: number, analysis: ContentAnalysis): Promise<any> {
    try {
      // Check if article already exists
      const existing = await db
        .select()
        .from(newsArticles)
        .where(eq(newsArticles.url, article.url))
        .limit(1);
      
      if (existing.length > 0) {
        return null; // Skip duplicate
      }
      
      // Find or create category
      let categoryId = 1; // Default to first category
      const categories = await db.select().from(newsCategories);
      const matchingCategory = categories.find(cat => cat.name === analysis.category);
      if (matchingCategory) {
        categoryId = matchingCategory.id;
      }
      
      // Insert article
      const insertedArticle = await db
        .insert(newsArticles)
        .values({
          sourceId,
          categoryId,
          title: article.title,
          url: article.url,
          content: article.content,
          summary: analysis.summary,
          fullSummary: analysis.fullSummary,
          publishedAt: article.publishedAt,
          impactScore: analysis.impactScore,
          sentiment: analysis.sentiment,
          readingTime: analysis.readingTime,
          metadata: analysis.metadata
        })
        .returning();
      
      // Insert tags
      for (const tagName of analysis.tags) {
        try {
          // Insert tag if it doesn't exist
          const tagResult = await db
            .insert(newsTags)
            .values({ name: tagName })
            .onConflictDoNothing()
            .returning();
          
          // Get tag ID
          let tagId: number;
          if (tagResult.length > 0) {
            tagId = tagResult[0].id;
          } else {
            const existingTag = await db
              .select()
              .from(newsTags)
              .where(eq(newsTags.name, tagName))
              .limit(1);
            tagId = existingTag[0].id;
          }
          
          // Link article to tag
          await db
            .insert(newsArticleTags)
            .values({
              articleId: insertedArticle[0].id,
              tagId
            })
            .onConflictDoNothing();
        } catch (error) {
          console.log(`Failed to insert tag ${tagName}:`, error);
        }
      }
      
      return insertedArticle[0];
    } catch (error) {
      console.error('Failed to save article:', error);
      return null;
    }
  }

  async refreshAllSources(): Promise<{ articlesProcessed: number; sourcesProcessed: number }> {
    try {
      const sources = await db
        .select()
        .from(newsSources)
        .where(eq(newsSources.status, 'active'));

      let articlesProcessed = 0;
      let sourcesProcessed = 0;

      for (const source of sources) {
        try {
          let articles: ArticleContent[] = [];

          switch (source.extractionMethod) {
            case 'rss':
              if (source.config && typeof source.config === 'object' && 'rssUrl' in source.config) {
                articles = await this.extractFromRSS(source.config.rssUrl as string);
              }
              break;
            
            case 'scraper':
              articles = await this.extractFromWebsite(source.url, source.config);
              break;
            
            case 'api':
              if (source.name === 'Hacker News') {
                articles = await this.extractFromHackerNews();
              }
              break;
          }

          // Process and save articles
          for (const article of articles) {
            const analysis = await this.analyzeContent(article);
            const savedArticle = await this.saveArticle(article, source.id, analysis);
            
            if (savedArticle) {
              articlesProcessed++;
            }
          }

          sourcesProcessed++;
        } catch (error) {
          console.error(`Failed to refresh source ${source.name}:`, error);
        }
      }

      return { articlesProcessed, sourcesProcessed };
    } catch (error) {
      console.error('Failed to refresh all sources:', error);
      return { articlesProcessed: 0, sourcesProcessed: 0 };
    }
  }
}

export const newsAggregationService = new NewsAggregationService();