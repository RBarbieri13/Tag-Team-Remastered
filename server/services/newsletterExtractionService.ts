import cheerio from "cheerio";
import { newsAggregationService } from "./newsAggregationService";
import { db } from "@/db";
import { newsSources, newsletterSubscriptions, eq } from "@shared/schema";

interface EmailParseResult {
  subject: string;
  content: string;
  htmlContent: string;
  sender: string;
  receivedAt: Date;
  links: string[];
}

interface NewsletterConfig {
  extractionRules: {
    titleSelectors: string[];
    contentSelectors: string[];
    linkSelectors: string[];
    excludeSelectors: string[];
  };
  contentFilters: {
    minWordCount: number;
    excludePatterns: string[];
    includePatterns: string[];
  };
}

export class NewsletterExtractionService {
  private defaultConfig: NewsletterConfig = {
    extractionRules: {
      titleSelectors: [
        'h1', 'h2', 'h3',
        '.title', '.headline', '.subject',
        'td[style*="font-size: 18px"]',
        'td[style*="font-size: 20px"]',
        'div[style*="font-size: 18px"]'
      ],
      contentSelectors: [
        'p', '.content', '.body', '.description',
        'td[style*="padding"]',
        'div[style*="font-family"]'
      ],
      linkSelectors: [
        'a[href^="http"]',
        'a[href^="https"]'
      ],
      excludeSelectors: [
        '.footer', '.header', '.unsubscribe',
        'a[href*="unsubscribe"]',
        'a[href*="opt-out"]',
        'img[width="1"]', 'img[height="1"]', // tracking pixels
        '.advertisement', '.ad', '.promo'
      ]
    },
    contentFilters: {
      minWordCount: 50,
      excludePatterns: [
        'unsubscribe', 'opt-out', 'privacy policy',
        'terms of service', 'contact us', 'follow us'
      ],
      includePatterns: [
        'ai', 'artificial intelligence', 'machine learning',
        'tech', 'technology', 'startup', 'funding'
      ]
    }
  };

  // Parse incoming newsletter emails
  async parseNewsletterEmail(emailData: EmailParseResult): Promise<{
    articles: Array<{
      title: string;
      content: string;
      summary: string;
      url?: string;
      publishedAt: Date;
    }>;
    source: string;
    metadata: any;
  }> {
    try {
      const $ = cheerio.load(emailData.htmlContent);
      
      // Remove unwanted elements
      this.cleanEmailContent($);
      
      // Extract articles from newsletter
      const articles = this.extractArticlesFromEmail($, emailData);
      
      return {
        articles,
        source: emailData.sender,
        metadata: {
          subject: emailData.subject,
          receivedAt: emailData.receivedAt,
          linkCount: emailData.links.length,
          processingMethod: 'email_parse'
        }
      };
    } catch (error) {
      console.error('Email parsing failed:', error);
      return {
        articles: [],
        source: emailData.sender,
        metadata: { error: error.message }
      };
    }
  }

  // Newsletter-specific extraction patterns
  private extractArticlesFromEmail($: cheerio.CheerioAPI, emailData: EmailParseResult): Array<{
    title: string;
    content: string;
    summary: string;
    url?: string;
    publishedAt: Date;
  }> {
    const articles: Array<{
      title: string;
      content: string;
      summary: string;
      url?: string;
      publishedAt: Date;
    }> = [];

    // Method 1: Look for structured article blocks
    this.extractStructuredArticles($, articles, emailData);
    
    // Method 2: Extract from common newsletter patterns
    if (articles.length === 0) {
      this.extractFromNewsletterPatterns($, articles, emailData);
    }
    
    // Method 3: Fallback to content sections
    if (articles.length === 0) {
      this.extractFromContentSections($, articles, emailData);
    }

    return articles;
  }

  private extractStructuredArticles($: cheerio.CheerioAPI, articles: any[], emailData: EmailParseResult): void {
    // Look for article-like structures
    const articleContainers = [
      'article', '.article', '.story', '.news-item',
      'tr:has(td[style*="padding"])', // Email table rows
      'div:has(h1, h2, h3)', // Divs with headers
    ];

    articleContainers.forEach(selector => {
      $(selector).each((_, element) => {
        const $element = $(element);
        const title = this.extractTitle($element);
        const content = this.extractContent($element);
        const url = this.extractUrl($element);

        if (title && content && content.split(' ').length >= this.defaultConfig.contentFilters.minWordCount) {
          articles.push({
            title,
            content,
            summary: this.generateSummary(content),
            url,
            publishedAt: emailData.receivedAt
          });
        }
      });
    });
  }

  private extractFromNewsletterPatterns($: cheerio.CheerioAPI, articles: any[], emailData: EmailParseResult): void {
    // Common newsletter patterns
    
    // Pattern 1: The Rundown AI style (numbered items)
    $('td:contains("1."), td:contains("2."), td:contains("3.")').each((_, element) => {
      const $element = $(element);
      const text = $element.text().trim();
      
      if (text.length > 100) {
        const lines = text.split('\n').filter(line => line.trim());
        const title = lines[0]?.replace(/^\d+\.\s*/, '') || 'Newsletter Item';
        const content = lines.slice(1).join(' ').trim() || text;
        
        articles.push({
          title,
          content,
          summary: this.generateSummary(content),
          publishedAt: emailData.receivedAt
        });
      }
    });

    // Pattern 2: TLDR style (bullet points)
    $('td:contains("•"), td:contains("◦"), td:contains("-")').each((_, element) => {
      const $element = $(element);
      const text = $element.text().trim();
      
      if (text.length > 100 && this.isRelevantContent(text)) {
        const title = this.extractTitleFromBulletPoint(text);
        
        articles.push({
          title,
          content: text,
          summary: this.generateSummary(text),
          publishedAt: emailData.receivedAt
        });
      }
    });

    // Pattern 3: Header + paragraph style
    $('h1, h2, h3').each((_, element) => {
      const $header = $(element);
      const title = $header.text().trim();
      
      if (title.length > 10 && title.length < 200) {
        const $content = $header.next('p, div, td');
        const content = $content.text().trim();
        
        if (content.length > 50) {
          articles.push({
            title,
            content,
            summary: this.generateSummary(content),
            url: this.extractUrl($header.parent()),
            publishedAt: emailData.receivedAt
          });
        }
      }
    });
  }

  private extractFromContentSections($: cheerio.CheerioAPI, articles: any[], emailData: EmailParseResult): void {
    // Last resort: extract large content blocks
    $('td, div').each((_, element) => {
      const $element = $(element);
      const text = $element.text().trim();
      
      if (text.length > 200 && text.length < 2000 && this.isRelevantContent(text)) {
        const title = this.extractTitleFromContent(text) || 'Newsletter Update';
        
        articles.push({
          title,
          content: text,
          summary: this.generateSummary(text),
          publishedAt: emailData.receivedAt
        });
      }
    });
  }

  private cleanEmailContent($: cheerio.CheerioAPI): void {
    // Remove tracking elements
    $('img[width="1"], img[height="1"]').remove();
    
    // Remove unsubscribe and footer content
    $('a[href*="unsubscribe"], a[href*="opt-out"]').remove();
    $('.footer, .header, .unsubscribe').remove();
    
    // Remove social media links section
    $('a[href*="twitter.com"], a[href*="facebook.com"], a[href*="linkedin.com"]')
      .closest('td, div').remove();
    
    // Remove advertisement sections
    $('.advertisement, .ad, .promo, .sponsor').remove();
    
    // Remove inline styles that might interfere
    $('*').removeAttr('style');
  }

  private extractTitle($element: cheerio.Cheerio<cheerio.Element>): string | null {
    // Try different title extraction methods
    const titleCandidates = [
      $element.find('h1, h2, h3').first().text().trim(),
      $element.find('.title, .headline').first().text().trim(),
      $element.find('strong').first().text().trim(),
      $element.find('b').first().text().trim()
    ];

    for (const candidate of titleCandidates) {
      if (candidate && candidate.length > 10 && candidate.length < 200) {
        return candidate;
      }
    }

    // Extract from beginning of text content
    const text = $element.text().trim();
    const lines = text.split('\n').filter(line => line.trim());
    
    for (const line of lines.slice(0, 3)) {
      if (line.length > 10 && line.length < 200 && !line.includes('@')) {
        return line.trim();
      }
    }

    return null;
  }

  private extractContent($element: cheerio.Cheerio<cheerio.Element>): string {
    // Remove title elements to get just content
    const $clone = $element.clone();
    $clone.find('h1, h2, h3, .title, .headline').remove();
    
    return $clone.text().trim();
  }

  private extractUrl($element: cheerio.Cheerio<cheerio.Element>): string | undefined {
    const link = $element.find('a[href^="http"]').first().attr('href');
    return link || undefined;
  }

  private extractTitleFromContent(text: string): string | null {
    const lines = text.split('\n').filter(line => line.trim());
    
    for (const line of lines.slice(0, 5)) {
      const trimmed = line.trim();
      if (trimmed.length > 15 && trimmed.length < 150 && 
          !trimmed.includes('@') && 
          !trimmed.toLowerCase().includes('unsubscribe')) {
        return trimmed;
      }
    }
    
    return null;
  }

  private extractTitleFromBulletPoint(text: string): string {
    // Remove bullet points and extract title
    const cleaned = text.replace(/^[•◦\-\*]\s*/, '').trim();
    const lines = cleaned.split('\n');
    return lines[0]?.trim() || cleaned.substring(0, 100) + '...';
  }

  private isRelevantContent(text: string): boolean {
    const lowerText = text.toLowerCase();
    
    // Check for AI/tech relevance
    const relevantKeywords = [
      'ai', 'artificial intelligence', 'machine learning', 'ml',
      'technology', 'tech', 'startup', 'funding', 'venture',
      'software', 'app', 'platform', 'tool', 'algorithm',
      'data', 'automation', 'innovation', 'digital'
    ];

    const hasRelevantContent = relevantKeywords.some(keyword => 
      lowerText.includes(keyword)
    );

    // Check for exclusion patterns
    const excludePatterns = this.defaultConfig.contentFilters.excludePatterns;
    const hasExcludedContent = excludePatterns.some(pattern => 
      lowerText.includes(pattern.toLowerCase())
    );

    return hasRelevantContent && !hasExcludedContent;
  }

  private generateSummary(content: string): string {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);
    const summary = sentences.slice(0, 2).join('. ').trim();
    return summary.length > 0 ? summary + '.' : content.substring(0, 150) + '...';
  }

  // RSS Detection for newsletters that offer feeds
  async detectRSSFeed(url: string): Promise<string | null> {
    const commonRSSPaths = [
      '/rss',
      '/feed',
      '/rss.xml',
      '/atom.xml',
      '/feed.xml',
      '/feeds/all.atom.xml'
    ];

    for (const path of commonRSSPaths) {
      try {
        const rssUrl = new URL(path, url).toString();
        const response = await fetch(rssUrl, { 
          method: 'HEAD',
          headers: { 'User-Agent': 'Mozilla/5.0 NewsBot/1.0' }
        });
        
        if (response.ok) {
          const contentType = response.headers.get('content-type');
          if (contentType && (
            contentType.includes('xml') || 
            contentType.includes('rss') || 
            contentType.includes('atom')
          )) {
            return rssUrl;
          }
        }
      } catch (error) {
        // Continue trying other paths
      }
    }

    return null;
  }

  // Newsletter subscription management
  async setupNewsletterSubscription(sourceId: number, email: string): Promise<boolean> {
    try {
      // Create email forwarding webhook
      const webhookUrl = `${process.env.BASE_URL}/api/newsletters/webhook/${sourceId}`;
      
      await db.insert(newsletterSubscriptions).values({
        sourceId,
        email,
        webhookUrl,
        status: 'pending'
      });

      return true;
    } catch (error) {
      console.error('Newsletter subscription setup failed:', error);
      return false;
    }
  }

  // Process incoming newsletter webhook
  async processNewsletterWebhook(sourceId: number, emailData: any): Promise<void> {
    try {
      const parseResult: EmailParseResult = {
        subject: emailData.subject || '',
        content: emailData.text || '',
        htmlContent: emailData.html || '',
        sender: emailData.from || '',
        receivedAt: new Date(emailData.timestamp || Date.now()),
        links: this.extractLinksFromEmail(emailData.html || '')
      };

      const extractionResult = await this.parseNewsletterEmail(parseResult);
      
      // Process each extracted article
      for (const article of extractionResult.articles) {
        const analysis = await newsAggregationService.analyzeContent({
          title: article.title,
          content: article.content,
          summary: article.summary,
          publishedAt: article.publishedAt,
          url: article.url || `newsletter://source-${sourceId}/${Date.now()}`
        });

        await newsAggregationService.saveArticle(
          {
            title: article.title,
            content: article.content,
            summary: article.summary,
            publishedAt: article.publishedAt,
            url: article.url || `newsletter://source-${sourceId}/${Date.now()}`
          },
          sourceId,
          analysis
        );
      }

      // Update subscription status
      await db
        .update(newsletterSubscriptions)
        .set({ 
          lastEmailReceived: new Date(),
          status: 'active'
        })
        .where(eq(newsletterSubscriptions.sourceId, sourceId));

    } catch (error) {
      console.error('Newsletter webhook processing failed:', error);
    }
  }

  private extractLinksFromEmail(html: string): string[] {
    const $ = cheerio.load(html);
    const links: string[] = [];
    
    $('a[href^="http"]').each((_, element) => {
      const href = $(element).attr('href');
      if (href && !href.includes('unsubscribe') && !href.includes('opt-out')) {
        links.push(href);
      }
    });
    
    return [...new Set(links)]; // Remove duplicates
  }
}

export const newsletterExtractionService = new NewsletterExtractionService();