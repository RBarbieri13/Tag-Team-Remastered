import OpenAI from 'openai';
import { KnowledgeItemV2 } from '../../shared/schema';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface CategorySplit {
  name: string;
  description: string;
  items: KnowledgeItemV2[];
  confidence: number;
  reasoning: string;
}

export interface SplitRecommendation {
  originalCategory: string;
  currentCount: number;
  targetSplits: number;
  splits: CategorySplit[];
  strategy: 'semantic' | 'functional' | 'alphabetical';
  confidence: number;
}

export class AICategorizer {
  /**
   * Generate intelligent subcategories using GPT-4
   */
  async generateSubcategories(
    categoryPath: string[], 
    items: KnowledgeItemV2[], 
    targetSplits: number
  ): Promise<SplitRecommendation> {
    const category = categoryPath.join(' > ');
    
    console.log(`🤖 AI Categorization for: ${category}`);
    console.log(`   Items: ${items.length}, Target splits: ${targetSplits}`);
    
    // Prepare item data for AI analysis
    const itemSummaries = items.map(item => ({
      name: item.name,
      description: item.shortSummary || item.description,
      functionality: item.functionality,
      tags: item.tags,
      url: item.sourceUrl
    }));
    
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `You are an expert knowledge management system that creates intelligent, semantic subcategories for organizing digital resources.

Your task is to analyze a collection of items from the "${category}" category and split them into exactly ${targetSplits} meaningful subcategories.

Requirements:
1. Create exactly ${targetSplits} subcategories
2. Each subcategory should have a clear, descriptive name
3. Include a 2-3 sentence description for each subcategory
4. Provide reasoning for why items belong in each subcategory
5. Ensure subcategories are semantically distinct and meaningful
6. Use industry-standard terminology when possible
7. Consider functionality, use case, and target audience

Respond with JSON in this format:
{
  "subcategories": [
    {
      "name": "Subcategory Name",
      "description": "Clear description of what belongs here",
      "criteria": "What makes items belong to this subcategory",
      "confidence": 0.9
    }
  ],
  "strategy": "semantic",
  "reasoning": "Overall explanation of the categorization approach"
}`
          },
          {
            role: "user",
            content: `Analyze these ${items.length} items from "${category}" and create ${targetSplits} intelligent subcategories:

${itemSummaries.map((item, index) => `${index + 1}. ${item.name}
   Description: ${item.description || 'No description'}
   Functionality: ${item.functionality || 'No functionality'}
   Tags: ${item.tags ? item.tags.join(', ') : 'No tags'}
   URL: ${item.url || 'No URL'}
`).join('\n')}

Please create meaningful, semantic subcategories that will help users navigate and discover these resources effectively.`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      // Process AI suggestions and assign items
      const splits = await this.assignItemsToSubcategories(items, result.subcategories);
      
      return {
        originalCategory: category,
        currentCount: items.length,
        targetSplits,
        splits,
        strategy: result.strategy || 'semantic',
        confidence: this.calculateOverallConfidence(splits)
      };
      
    } catch (error) {
      console.error('AI categorization failed:', error);
      
      // Fallback to heuristic categorization
      return this.fallbackCategorization(categoryPath, items, targetSplits);
    }
  }

  /**
   * Assign items to AI-suggested subcategories
   */
  private async assignItemsToSubcategories(items: KnowledgeItemV2[], subcategories: any[]): Promise<CategorySplit[]> {
    const splits: CategorySplit[] = [];
    
    for (const subcategory of subcategories) {
      const assignedItems = await this.findMatchingItems(items, subcategory);
      
      splits.push({
        name: subcategory.name,
        description: subcategory.description,
        items: assignedItems,
        confidence: subcategory.confidence || 0.8,
        reasoning: subcategory.criteria || 'AI-determined categorization'
      });
    }
    
    // Handle unassigned items
    const assignedItemIds = new Set(splits.flatMap(split => split.items.map(item => item.id)));
    const unassignedItems = items.filter(item => !assignedItemIds.has(item.id));
    
    if (unassignedItems.length > 0) {
      // Distribute unassigned items to the smallest subcategories
      const sortedSplits = splits.sort((a, b) => a.items.length - b.items.length);
      
      for (const item of unassignedItems) {
        const targetSplit = sortedSplits[0];
        targetSplit.items.push(item);
        
        // Re-sort to keep balance
        sortedSplits.sort((a, b) => a.items.length - b.items.length);
      }
    }
    
    return splits;
  }

  /**
   * Find items that match a subcategory using AI similarity
   */
  private async findMatchingItems(items: KnowledgeItemV2[], subcategory: any): Promise<KnowledgeItemV2[]> {
    const matchingItems: KnowledgeItemV2[] = [];
    
    // Simple keyword matching (can be enhanced with embeddings)
    const keywords = this.extractKeywords(subcategory.name, subcategory.description);
    
    for (const item of items) {
      const itemText = `${item.name} ${item.shortSummary || ''} ${item.functionality || ''} ${item.tags ? item.tags.join(' ') : ''}`.toLowerCase();
      
      const matchScore = this.calculateMatchScore(itemText, keywords);
      
      if (matchScore > 0.3) { // Threshold for inclusion
        matchingItems.push(item);
      }
    }
    
    return matchingItems;
  }

  /**
   * Extract keywords from subcategory definition
   */
  private extractKeywords(name: string, description: string): string[] {
    const text = `${name} ${description}`.toLowerCase();
    const words = text.match(/\b\w+\b/g) || [];
    
    // Filter out common words and keep meaningful terms
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'that', 'this', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'must']);
    
    return words.filter(word => word.length > 2 && !stopWords.has(word));
  }

  /**
   * Calculate match score between item text and keywords
   */
  private calculateMatchScore(itemText: string, keywords: string[]): number {
    let matches = 0;
    
    for (const keyword of keywords) {
      if (itemText.includes(keyword)) {
        matches++;
      }
    }
    
    return keywords.length > 0 ? matches / keywords.length : 0;
  }

  /**
   * Calculate overall confidence across all splits
   */
  private calculateOverallConfidence(splits: CategorySplit[]): number {
    if (splits.length === 0) return 0;
    
    const totalConfidence = splits.reduce((sum, split) => sum + split.confidence, 0);
    return totalConfidence / splits.length;
  }

  /**
   * Fallback categorization when AI fails
   */
  private fallbackCategorization(categoryPath: string[], items: KnowledgeItemV2[], targetSplits: number): SplitRecommendation {
    const category = categoryPath.join(' > ');
    const itemsPerSplit = Math.ceil(items.length / targetSplits);
    
    const splits: CategorySplit[] = [];
    
    // Create alphabetical splits as fallback
    const sortedItems = [...items].sort((a, b) => a.name.localeCompare(b.name));
    
    for (let i = 0; i < targetSplits; i++) {
      const startIndex = i * itemsPerSplit;
      const endIndex = Math.min((i + 1) * itemsPerSplit, items.length);
      const splitItems = sortedItems.slice(startIndex, endIndex);
      
      if (splitItems.length > 0) {
        const firstLetter = splitItems[0].name[0].toUpperCase();
        const lastLetter = splitItems[splitItems.length - 1].name[0].toUpperCase();
        
        splits.push({
          name: `${category} ${firstLetter}${firstLetter !== lastLetter ? '-' + lastLetter : ''}`,
          description: `Items starting with ${firstLetter}${firstLetter !== lastLetter ? ' through ' + lastLetter : ''}`,
          items: splitItems,
          confidence: 0.6,
          reasoning: 'Alphabetical fallback categorization'
        });
      }
    }
    
    return {
      originalCategory: category,
      currentCount: items.length,
      targetSplits,
      splits,
      strategy: 'alphabetical',
      confidence: 0.6
    };
  }

  /**
   * Generate deeper level subcategories for already split categories
   */
  async generateDeepSubcategories(
    parentPath: string[], 
    items: KnowledgeItemV2[], 
    targetSplits: number
  ): Promise<SplitRecommendation> {
    const fullPath = parentPath.join(' > ');
    
    console.log(`🔍 Deep categorization for: ${fullPath}`);
    console.log(`   Items: ${items.length}, Target splits: ${targetSplits}`);
    
    // Use more specific prompts for deeper categorization
    const itemSummaries = items.map(item => ({
      name: item.name,
      description: item.shortSummary || item.description,
      functionality: item.functionality,
      tags: item.tags,
      url: item.sourceUrl
    }));
    
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `You are creating very specific, granular subcategories for a knowledge management system.

You are working with items from: "${fullPath}"

This is a deep categorization task - create ${targetSplits} highly specific subcategories that distinguish between similar items in this domain.

Requirements:
1. Create exactly ${targetSplits} highly specific subcategories
2. Focus on functional differences, use cases, or technical distinctions
3. Use precise, descriptive names that clearly differentiate the subcategories
4. Each subcategory should represent a distinct niche or function
5. Consider target audience, complexity level, and specific use cases

Respond with JSON in this format:
{
  "subcategories": [
    {
      "name": "Specific Subcategory Name",
      "description": "Precise description focusing on what makes this unique",
      "criteria": "Specific criteria for item inclusion",
      "confidence": 0.9
    }
  ],
  "strategy": "semantic",
  "reasoning": "Explanation of the deep categorization approach"
}`
          },
          {
            role: "user",
            content: `Create ${targetSplits} highly specific subcategories for these ${items.length} items in "${fullPath}":

${itemSummaries.map((item, index) => `${index + 1}. ${item.name}
   Description: ${item.description || 'No description'}
   Functionality: ${item.functionality || 'No functionality'}
   Tags: ${item.tags ? item.tags.join(', ') : 'No tags'}
`).join('\n')}

Focus on creating distinct, specific subcategories that help users find exactly what they need.`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.2 // Lower temperature for more precise categorization
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      const splits = await this.assignItemsToSubcategories(items, result.subcategories);
      
      return {
        originalCategory: fullPath,
        currentCount: items.length,
        targetSplits,
        splits,
        strategy: result.strategy || 'semantic',
        confidence: this.calculateOverallConfidence(splits)
      };
      
    } catch (error) {
      console.error('Deep AI categorization failed:', error);
      
      // Fallback to functional categorization
      return this.fallbackCategorization(parentPath, items, targetSplits);
    }
  }
}