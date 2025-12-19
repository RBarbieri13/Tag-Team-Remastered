import OpenAI from "openai";
import { db } from "../db";
import { knowledgeItemsV2, knowledgeAttachments, knowledgeItemRelationshipsV2 } from "@shared/schema";
import { eq, and, or, ilike, sql } from "drizzle-orm";
import type { 
  InsertKnowledgeItemV2, 
  KnowledgeItemV2, 
  HierarchyCoordinate, 
  LinkedEntity, 
  ContentType 
} from "@shared/schema";

// Using gpt-4o-mini for faster performance in categorization tasks
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface AIFieldGenerationResult {
  name: string;
  shortSummary: string;
  fullDescription: string;
  type: ContentType;
  topicCategory: string;
  tags: string[];
  functionality?: string;
  creatorAuthor?: string;
  organizationPublisher?: string;
  linkedToolsCompanies: LinkedEntity[];
  parentNodes: HierarchyCoordinate[];
  confidenceScores: Record<string, number>;
}

export interface RelationshipSuggestion {
  targetId: number;
  relationshipType: string;
  strength: number;
  confidence: number;
  context: string;
}

export interface SmartSplitSuggestion {
  strategy: 'tags' | 'functionality' | 'organization' | 'temporal';
  splits: {
    name: string;
    items: number[];
    confidence: number;
  }[];
}

export class RichKnowledgeGraphService {
  
  /**
   * Generate rich metadata for a knowledge item using AI
   */
  async generateRichMetadata(url: string, existingData: Partial<KnowledgeItemV2> = {}): Promise<AIFieldGenerationResult> {
    try {
      const prompt = `
Analyze this knowledge item and generate COMPLETE comprehensive metadata. EVERY field must be populated:
URL: ${url}
Existing Name: ${existingData.name || 'Unknown'}
Existing Category: ${existingData.category || 'Unknown'}
Existing Description: ${existingData.description || 'None'}
Existing Tags: ${JSON.stringify(existingData.tags || [])}
Existing Company: ${existingData.company || 'Unknown'}

IMPORTANT: Generate meaningful content for ALL fields. Never leave any field empty or null.

Please provide a JSON response with fully populated metadata:
{
  "name": "clear, descriptive name (REQUIRED)",
  "shortSummary": "1-2 sentence summary describing the main purpose (REQUIRED)",
  "fullDescription": "detailed description 2-3 paragraphs explaining what this is, how it works, and why it's useful (REQUIRED)",
  "type": "article|pdf|tool|tutorial|code|video|podcast|website|document|reference (REQUIRED)",
  "topicCategory": "primary topic category (REQUIRED)",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"] (EXACTLY 5 tags REQUIRED),
  "functionality": "detailed explanation of what this item does or provides (REQUIRED)",
  "creatorAuthor": "creator, author, or founding team (use 'Community' if open source, never null)",
  "organizationPublisher": "organization, company, or publisher (use 'Independent' if individual, never null)",
  "linkedToolsCompanies": [
    {"name": "Company/Tool Name", "type": "company|tool", "url": "https://example.com", "confidence": 0.9}
  ] (at least 1 entity REQUIRED),
  "parentNodes": [
    {
      "dimension": "topic",
      "path": ["Primary Category", "Secondary Category", "Specific Topic"],
      "level": 2,
      "confidence": 0.9
    },
    {
      "dimension": "organization",
      "path": ["Industry", "Company", "Product"],
      "level": 2,
      "confidence": 0.8
    },
    {
      "dimension": "functional",
      "path": ["Use Case", "Application", "Feature"],
      "level": 2,
      "confidence": 0.85
    },
    {
      "dimension": "temporal",
      "path": ["Era", "Year", "Quarter"],
      "level": 1,
      "confidence": 0.7
    }
  ] (ALL 4 dimensions REQUIRED),
  "confidenceScores": {
    "name": 0.95,
    "shortSummary": 0.9,
    "fullDescription": 0.85,
    "type": 0.9,
    "topicCategory": 0.85,
    "tags": 0.9,
    "functionality": 0.8,
    "creatorAuthor": 0.7,
    "organizationPublisher": 0.8
  }
}

Requirements:
- EXACTLY 5 tags required, all relevant and specific
- ALL fields must have meaningful content
- Create hierarchy coordinates for ALL 4 dimensions (topic, organization, functional, temporal)
- At least 1 linked entity required
- Provide confidence scores for all generated fields (0-1)
- Never use null, empty strings, or placeholder values
`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini", // Using faster model for better performance
        messages: [
          { role: "system", content: "You are a knowledge management expert. Always respond with valid JSON." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
        max_tokens: 1500,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      // Validate and clean the result
      return this.validateAndCleanAIResult(result, url, existingData);
      
    } catch (error) {
      console.warn(`AI generation failed for ${url}:`, error);
      return this.fallbackGeneration(url, existingData);
    }
  }

  /**
   * Create a rich knowledge item with AI-generated metadata
   */
  async createRichKnowledgeItem(data: Partial<InsertKnowledgeItemV2>): Promise<KnowledgeItemV2> {
    let enrichedData: any = data;
    
    // ALWAYS generate AI metadata if URL is provided to ensure ALL fields are populated
    if (data.sourceUrl) {
      const aiResult = await this.generateRichMetadata(data.sourceUrl, data);
      enrichedData = {
        ...data,
        // Always populate all fields with AI-generated content if not provided
        name: data.name || aiResult.name,
        shortSummary: data.shortSummary || aiResult.shortSummary,
        fullDescription: data.fullDescription || aiResult.fullDescription,
        type: data.type || aiResult.type,
        topicCategory: data.topicCategory || aiResult.topicCategory,
        tags: (data.tags && data.tags.length === 5) ? data.tags : aiResult.tags, // Ensure exactly 5 tags
        functionality: data.functionality || aiResult.functionality,
        creatorAuthor: data.creatorAuthor || aiResult.creatorAuthor || 'Community',
        organizationPublisher: data.organizationPublisher || aiResult.organizationPublisher || 'Independent',
        linkedToolsCompanies: data.linkedToolsCompanies || aiResult.linkedToolsCompanies,
        parentNodes: data.parentNodes || aiResult.parentNodes,
        
        // Populate additional fields
        relevanceScore: data.relevanceScore || 0.85,
        popularity: data.popularity || 0.5,
        trendingStatus: data.trendingStatus || 'stable',
        aiConfidenceScore: aiResult.confidenceScores.name || 0.9,
        
        // Status and tracking fields
        status: data.status || 'active',
        isActive: data.isActive !== undefined ? data.isActive : true,
        isFavorite: data.isFavorite || false,
        rating: data.rating || 3,
        usageCount: data.usageCount || 0,
        lastAccessed: data.lastAccessed || new Date(),
        
        // Metadata fields
        autoGeneratedFields: {
          aiGenerated: true,
          generatedAt: new Date().toISOString(),
          model: "gpt-4o-mini",
          ...aiResult
        },
        fieldConfidenceScores: aiResult.confidenceScores,
        lastAiAnalysis: new Date(),
      };
    }

    // Ensure minimum requirements
    if (!enrichedData.tags || enrichedData.tags.length < 3) {
      enrichedData.tags = this.generateMinimumTags(enrichedData);
    }

    // Insert the rich knowledge item
    const insertResult = await db
      .insert(knowledgeItemsV2)
      .values(enrichedData as any)
      .returning();
    
    const insertedItem = insertResult[0];

    // Generate relationships if requested
    if (enrichedData.relatedTopics && enrichedData.relatedTopics.length > 0) {
      await this.createRelationships(insertedItem.id, enrichedData.relatedTopics);
    }

    return insertedItem;
  }

  /**
   * Update existing knowledge item with AI enhancements
   */
  async enhanceExistingItem(id: number): Promise<KnowledgeItemV2 | null> {
    const [existingItem] = await db
      .select()
      .from(knowledgeItemsV2)
      .where(eq(knowledgeItemsV2.id, id));

    if (!existingItem) return null;

    // Generate AI enhancements
    const aiResult = await this.generateRichMetadata(
      existingItem.sourceUrl || existingItem.url || '',
      existingItem
    );

    // Update with AI enhancements
    const [updatedItem] = await db
      .update(knowledgeItemsV2)
      .set({
        shortSummary: existingItem.shortSummary || aiResult.shortSummary,
        fullDescription: existingItem.fullDescription || aiResult.fullDescription,
        type: existingItem.type || aiResult.type,
        topicCategory: existingItem.topicCategory || aiResult.topicCategory,
        tags: existingItem.tags && existingItem.tags.length >= 3 ? existingItem.tags : aiResult.tags,
        functionality: existingItem.functionality || aiResult.functionality,
        creatorAuthor: existingItem.creatorAuthor || aiResult.creatorAuthor,
        organizationPublisher: existingItem.organizationPublisher || aiResult.organizationPublisher,
        linkedToolsCompanies: aiResult.linkedToolsCompanies,
        parentNodes: aiResult.parentNodes,
        autoGeneratedFields: {
          ...existingItem.autoGeneratedFields,
          aiEnhanced: true,
          enhancedAt: new Date().toISOString(),
          model: "gpt-4o-mini",
          ...aiResult
        },
        fieldConfidenceScores: aiResult.confidenceScores,
        lastAiAnalysis: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(knowledgeItemsV2.id, id))
      .returning();

    return updatedItem;
  }

  /**
   * Discover relationships between knowledge items
   */
  async discoverRelationships(itemId: number): Promise<RelationshipSuggestion[]> {
    const [sourceItem] = await db
      .select()
      .from(knowledgeItemsV2)
      .where(eq(knowledgeItemsV2.id, itemId));

    if (!sourceItem) return [];

    // Get potential related items with optimized query
    const potentialRelated = await db
      .select()
      .from(knowledgeItemsV2)
      .where(
        and(
          sql`${knowledgeItemsV2.id} != ${itemId}`,
          or(
            eq(knowledgeItemsV2.topicCategory, sourceItem.topicCategory),
            eq(knowledgeItemsV2.organizationPublisher, sourceItem.organizationPublisher),
            sql`${knowledgeItemsV2.tags} && ${sourceItem.tags}` // Tag overlap
          )
        )
      )
      .limit(20);

    // Batch process relationships for better performance
    const relationships: RelationshipSuggestion[] = [];
    
    // Process all relationships in parallel instead of sequentially
    const relationshipPromises = potentialRelated.map(async (target) => {
      const relationshipSuggestion = await this.analyzeRelationship(sourceItem, target);
      if (relationshipSuggestion && relationshipSuggestion.confidence > 0.6) {
        return {
          targetId: target.id,
          ...relationshipSuggestion
        };
      }
      return null;
    });

    const results = await Promise.all(relationshipPromises);
    relationships.push(...results.filter(r => r !== null) as RelationshipSuggestion[]);

    return relationships.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Smart category rebalancing with rich context
   */
  async generateSmartSplitSuggestions(categoryItems: KnowledgeItemV2[]): Promise<SmartSplitSuggestion[]> {
    const suggestions: SmartSplitSuggestion[] = [];

    // Split by tags
    const tagSplits = this.splitByTags(categoryItems);
    if (tagSplits.splits.length > 1) {
      suggestions.push({
        strategy: 'tags',
        splits: tagSplits.splits
      });
    }

    // Split by functionality
    const functionalitySplits = this.splitByFunctionality(categoryItems);
    if (functionalitySplits.splits.length > 1) {
      suggestions.push({
        strategy: 'functionality',
        splits: functionalitySplits.splits
      });
    }

    // Split by organization
    const organizationSplits = this.splitByOrganization(categoryItems);
    if (organizationSplits.splits.length > 1) {
      suggestions.push({
        strategy: 'organization',
        splits: organizationSplits.splits
      });
    }

    return suggestions;
  }

  /**
   * Search knowledge items with rich metadata
   */
  async searchRichKnowledgeItems(query: string, filters: {
    type?: ContentType;
    topicCategory?: string;
    creatorAuthor?: string;
    organizationPublisher?: string;
    tags?: string[];
    minRating?: number;
    isFavorite?: boolean;
  } = {}): Promise<KnowledgeItemV2[]> {
    let whereConditions = [];

    if (query) {
      whereConditions.push(
        or(
          ilike(knowledgeItemsV2.name, `%${query}%`),
          ilike(knowledgeItemsV2.shortSummary, `%${query}%`),
          ilike(knowledgeItemsV2.fullDescription, `%${query}%`),
          ilike(knowledgeItemsV2.functionality, `%${query}%`)
        )
      );
    }

    if (filters.type) {
      whereConditions.push(eq(knowledgeItemsV2.type, filters.type));
    }

    if (filters.topicCategory) {
      whereConditions.push(eq(knowledgeItemsV2.topicCategory, filters.topicCategory));
    }

    if (filters.creatorAuthor) {
      whereConditions.push(eq(knowledgeItemsV2.creatorAuthor, filters.creatorAuthor));
    }

    if (filters.organizationPublisher) {
      whereConditions.push(eq(knowledgeItemsV2.organizationPublisher, filters.organizationPublisher));
    }

    if (filters.tags && filters.tags.length > 0) {
      whereConditions.push(sql`${knowledgeItemsV2.tags} && ${filters.tags}`);
    }

    if (filters.minRating) {
      whereConditions.push(sql`${knowledgeItemsV2.rating} >= ${filters.minRating}`);
    }

    if (filters.isFavorite) {
      whereConditions.push(eq(knowledgeItemsV2.isFavorite, true));
    }

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

    return await db
      .select()
      .from(knowledgeItemsV2)
      .where(whereClause)
      .orderBy(sql`${knowledgeItemsV2.rating} DESC NULLS LAST, ${knowledgeItemsV2.updatedAt} DESC`)
      .limit(50);
  }

  /**
   * Get rich statistics about the knowledge graph
   */
  async getRichStatistics(): Promise<{
    totalItems: number;
    itemsByType: Record<ContentType, number>;
    topCategories: Array<{ category: string; count: number }>;
    topCreators: Array<{ creator: string; count: number }>;
    topOrganizations: Array<{ organization: string; count: number }>;
    aiGeneratedPercentage: number;
    averageRating: number;
    totalRelationships: number;
    hierarchyDepth: number;
  }> {
    const [totalItems] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(knowledgeItemsV2);

    const itemsByType = await db
      .select({
        type: knowledgeItemsV2.type,
        count: sql<number>`COUNT(*)`
      })
      .from(knowledgeItemsV2)
      .groupBy(knowledgeItemsV2.type);

    const topCategories = await db
      .select({
        category: knowledgeItemsV2.topicCategory,
        count: sql<number>`COUNT(*)`
      })
      .from(knowledgeItemsV2)
      .where(sql`${knowledgeItemsV2.topicCategory} IS NOT NULL`)
      .groupBy(knowledgeItemsV2.topicCategory)
      .orderBy(sql`COUNT(*) DESC`)
      .limit(10);

    const topCreators = await db
      .select({
        creator: knowledgeItemsV2.creatorAuthor,
        count: sql<number>`COUNT(*)`
      })
      .from(knowledgeItemsV2)
      .where(sql`${knowledgeItemsV2.creatorAuthor} IS NOT NULL`)
      .groupBy(knowledgeItemsV2.creatorAuthor)
      .orderBy(sql`COUNT(*) DESC`)
      .limit(10);

    const topOrganizations = await db
      .select({
        organization: knowledgeItemsV2.organizationPublisher,
        count: sql<number>`COUNT(*)`
      })
      .from(knowledgeItemsV2)
      .where(sql`${knowledgeItemsV2.organizationPublisher} IS NOT NULL`)
      .groupBy(knowledgeItemsV2.organizationPublisher)
      .orderBy(sql`COUNT(*) DESC`)
      .limit(10);

    const [aiGenerated] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(knowledgeItemsV2)
      .where(sql`${knowledgeItemsV2.autoGeneratedFields} ? 'aiGenerated'`);

    const [avgRating] = await db
      .select({ avg: sql<number>`AVG(${knowledgeItemsV2.rating})` })
      .from(knowledgeItemsV2)
      .where(sql`${knowledgeItemsV2.rating} IS NOT NULL`);

    const [totalRelationships] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(knowledgeItemRelationshipsV2);

    return {
      totalItems: totalItems.count,
      itemsByType: itemsByType.reduce((acc, item) => {
        acc[item.type as ContentType] = item.count;
        return acc;
      }, {} as Record<ContentType, number>),
      topCategories: topCategories.map(c => ({ category: c.category!, count: c.count })),
      topCreators: topCreators.map(c => ({ creator: c.creator!, count: c.count })),
      topOrganizations: topOrganizations.map(o => ({ organization: o.organization!, count: o.count })),
      aiGeneratedPercentage: (aiGenerated.count / totalItems.count) * 100,
      averageRating: avgRating.avg || 0,
      totalRelationships: totalRelationships.count,
      hierarchyDepth: 5, // TODO: Calculate actual hierarchy depth
    };
  }

  // Private helper methods

  private validateAndCleanAIResult(result: any, url: string, existingData: any): AIFieldGenerationResult {
    return {
      name: result.name || this.extractNameFromURL(url),
      shortSummary: result.shortSummary || `${result.name} - ${result.topicCategory}`,
      fullDescription: result.fullDescription || result.shortSummary,
      type: result.type || this.inferContentType(url, existingData),
      topicCategory: result.topicCategory || 'Uncategorized',
      tags: Array.isArray(result.tags) && result.tags.length >= 3 
        ? result.tags.slice(0, 5)
        : this.generateMinimumTags(existingData),
      functionality: result.functionality,
      creatorAuthor: result.creatorAuthor,
      organizationPublisher: result.organizationPublisher,
      linkedToolsCompanies: Array.isArray(result.linkedToolsCompanies) 
        ? result.linkedToolsCompanies 
        : [],
      parentNodes: Array.isArray(result.parentNodes) 
        ? result.parentNodes 
        : [{
            dimension: 'topic' as const,
            path: [result.topicCategory || 'Uncategorized'],
            level: 1,
            confidence: 0.7
          }],
      confidenceScores: result.confidenceScores || {}
    };
  }

  private fallbackGeneration(url: string, existingData: any): AIFieldGenerationResult {
    const name = existingData.name || this.extractNameFromURL(url);
    const category = existingData.category || 'Uncategorized';
    const tags = this.generateMinimumTags(existingData);

    return {
      name,
      shortSummary: existingData.description || `${name} - ${category}`,
      fullDescription: existingData.description || `Knowledge item: ${name}`,
      type: this.inferContentType(url, existingData),
      topicCategory: category,
      tags,
      functionality: `${category} resource`,
      creatorAuthor: 'Unknown',
      organizationPublisher: this.extractDomainFromURL(url) || 'Unknown',
      linkedToolsCompanies: [],
      parentNodes: [{
        dimension: 'topic',
        path: [category],
        level: 1,
        confidence: 0.7
      }],
      confidenceScores: {
        name: 0.8,
        shortSummary: 0.6,
        type: 0.7,
        topicCategory: 0.8,
        tags: 0.7
      }
    };
  }

  private extractNameFromURL(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return url.split('/').pop() || 'Unknown';
    }
  }

  private extractDomainFromURL(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return 'Unknown';
    }
  }

  private inferContentType(url: string, existingData: any): ContentType {
    const category = existingData.category || '';
    const name = existingData.name || '';
    const urlLower = url.toLowerCase();

    if (urlLower.includes('.pdf')) return 'pdf';
    if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) return 'video';
    if (urlLower.includes('github.com')) return 'code';
    if (category.toLowerCase().includes('tool')) return 'tool';
    if (category.toLowerCase().includes('tutorial')) return 'tutorial';
    if (name.toLowerCase().includes('api')) return 'reference';
    
    return 'website';
  }

  private generateMinimumTags(existingData: any): string[] {
    const tags = [];
    
    if (existingData.category) {
      tags.push(existingData.category.toLowerCase().replace(/\s+/g, '-'));
    }
    
    if (existingData.subcategory) {
      tags.push(existingData.subcategory.toLowerCase().replace(/\s+/g, '-'));
    }
    
    if (existingData.company) {
      tags.push(existingData.company.toLowerCase().replace(/\s+/g, '-'));
    }
    
    // Add generic tags to meet minimum requirement
    const genericTags = ['knowledge', 'resource', 'reference', 'tool', 'web'];
    for (const tag of genericTags) {
      if (tags.length >= 3) break;
      if (!tags.includes(tag)) tags.push(tag);
    }
    
    return tags.slice(0, 5);
  }

  private async analyzeRelationship(source: KnowledgeItemV2, target: KnowledgeItemV2): Promise<Omit<RelationshipSuggestion, 'targetId'> | null> {
    // Simple relationship analysis - can be enhanced with AI
    let relationshipType = 'related';
    let strength = 1;
    let confidence = 0.5;
    let context = '';

    // Same category
    if (source.topicCategory === target.topicCategory) {
      relationshipType = 'similar';
      strength = 3;
      confidence = 0.8;
      context = `Both items are in the ${source.topicCategory} category`;
    }

    // Same organization
    if (source.organizationPublisher === target.organizationPublisher) {
      relationshipType = 'same-organization';
      strength = 4;
      confidence = 0.9;
      context = `Both items are from ${source.organizationPublisher}`;
    }

    // Tag overlap
    const commonTags = source.tags?.filter(tag => target.tags?.includes(tag)) || [];
    if (commonTags.length > 0) {
      relationshipType = 'similar';
      strength = Math.min(5, commonTags.length);
      confidence = Math.min(0.9, 0.5 + (commonTags.length * 0.1));
      context = `Share tags: ${commonTags.join(', ')}`;
    }

    return confidence > 0.6 ? { relationshipType, strength, confidence, context } : null;
  }

  private async createRelationships(sourceId: number, targetIds: number[]): Promise<void> {
    const relationshipPromises = targetIds.map(targetId => 
      db.insert(knowledgeItemRelationshipsV2).values({
        sourceId,
        targetId,
        relationshipType: 'related',
        strength: 3,
        confidence: 0.7,
        bidirectional: false,
        autoGenerated: true,
        createdAt: new Date(),
      })
    );

    await Promise.all(relationshipPromises);
  }

  private splitByTags(items: KnowledgeItemV2[]): { splits: SmartSplitSuggestion['splits'] } {
    const tagGroups = new Map<string, number[]>();
    
    items.forEach(item => {
      if (item.tags) {
        item.tags.forEach(tag => {
          if (!tagGroups.has(tag)) {
            tagGroups.set(tag, []);
          }
          tagGroups.get(tag)!.push(item.id);
        });
      }
    });

    const splits = Array.from(tagGroups.entries())
      .filter(([_, itemIds]) => itemIds.length >= 3)
      .map(([tag, itemIds]) => ({
        name: tag,
        items: itemIds,
        confidence: 0.8
      }));

    return { splits };
  }

  private splitByFunctionality(items: KnowledgeItemV2[]): { splits: SmartSplitSuggestion['splits'] } {
    const functionalityGroups = new Map<string, number[]>();
    
    items.forEach(item => {
      if (item.functionality) {
        const key = item.functionality.toLowerCase();
        if (!functionalityGroups.has(key)) {
          functionalityGroups.set(key, []);
        }
        functionalityGroups.get(key)!.push(item.id);
      }
    });

    const splits = Array.from(functionalityGroups.entries())
      .filter(([_, itemIds]) => itemIds.length >= 3)
      .map(([functionality, itemIds]) => ({
        name: functionality,
        items: itemIds,
        confidence: 0.7
      }));

    return { splits };
  }

  private splitByOrganization(items: KnowledgeItemV2[]): { splits: SmartSplitSuggestion['splits'] } {
    const organizationGroups = new Map<string, number[]>();
    
    items.forEach(item => {
      if (item.organizationPublisher) {
        const key = item.organizationPublisher.toLowerCase();
        if (!organizationGroups.has(key)) {
          organizationGroups.set(key, []);
        }
        organizationGroups.get(key)!.push(item.id);
      }
    });

    const splits = Array.from(organizationGroups.entries())
      .filter(([_, itemIds]) => itemIds.length >= 3)
      .map(([organization, itemIds]) => ({
        name: organization,
        items: itemIds,
        confidence: 0.9
      }));

    return { splits };
  }
}

export const richKnowledgeGraphService = new RichKnowledgeGraphService();