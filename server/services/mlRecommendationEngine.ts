import OpenAI from "openai";
import type { KnowledgeItem } from "@shared/schema";
import { storage } from "../storage";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface ContentRecommendation {
  id: number;
  title: string;
  url: string;
  category: string;
  similarityScore: number;
  reason: string;
  tags: string[];
  confidence: number;
}

interface SmartTagSuggestion {
  tag: string;
  confidence: number;
  reason: string;
  category: string;
}

interface RecommendationContext {
  recentViews: KnowledgeItem[];
  favoriteCategories: string[];
  frequentTags: string[];
  userInterests: string[];
}

export async function generateContentRecommendations(
  targetItem: KnowledgeItem,
  limit: number = 5
): Promise<ContentRecommendation[]> {
  try {
    const allItems = await storage.getAllKnowledgeItems();
    const otherItems = allItems.filter(item => item.id !== targetItem.id);
    
    if (otherItems.length === 0) return [];

    // Get semantic recommendations using AI
    const aiRecommendations = await getAIRecommendations(targetItem, otherItems, limit);
    
    // Get pattern-based recommendations
    const patternRecommendations = getPatternBasedRecommendations(targetItem, otherItems, limit);
    
    // Combine and rank recommendations
    const combinedRecommendations = [...aiRecommendations, ...patternRecommendations];
    const uniqueRecommendations = Array.from(
      new Map(combinedRecommendations.map(rec => [rec.id, rec])).values()
    );
    
    return uniqueRecommendations
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, limit);
      
  } catch (error) {
    console.error("Error generating recommendations:", error);
    return getFallbackRecommendations(targetItem, limit);
  }
}

async function getAIRecommendations(
  targetItem: KnowledgeItem,
  candidates: KnowledgeItem[],
  limit: number
): Promise<ContentRecommendation[]> {
  try {
    const prompt = `Given this knowledge item as context:
Title: ${targetItem.name}
Category: ${targetItem.category}
Description: ${targetItem.description || 'N/A'}
Tags: ${targetItem.tags?.join(', ') || 'N/A'}

Find the most relevant items from this list and rank them by similarity:
${candidates.slice(0, 20).map((item, idx) => 
  `${idx + 1}. ${item.name} (${item.category}) - ${item.description || 'No description'}`
).join('\n')}

Respond with JSON array of the top ${Math.min(limit, 5)} most similar items:
[{
  "itemIndex": 1,
  "similarityScore": 0.85,
  "reason": "Brief explanation of similarity",
  "confidence": 0.9
}]`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 500
    });

    const result = JSON.parse(response.choices[0].message.content || '{"recommendations": []}');
    const recommendations = result.recommendations || result || [];
    
    return recommendations.map((rec: any) => {
      const candidateItem = candidates[rec.itemIndex - 1];
      if (!candidateItem) return null;
      
      return {
        id: candidateItem.id,
        title: candidateItem.name || 'Untitled',
        url: candidateItem.url,
        category: candidateItem.category || 'General',
        similarityScore: rec.similarityScore || 0.5,
        reason: rec.reason || 'AI-detected similarity',
        tags: candidateItem.tags || [],
        confidence: rec.confidence || 0.7
      };
    }).filter(Boolean);
    
  } catch (error) {
    console.error("Error in AI recommendations:", error);
    return [];
  }
}

function getPatternBasedRecommendations(
  targetItem: KnowledgeItem,
  candidates: KnowledgeItem[],
  limit: number
): Promise<ContentRecommendation[]> {
  const recommendations: ContentRecommendation[] = [];
  
  // Category-based similarity
  const sameCategory = candidates.filter(item => 
    item.category === targetItem.category && item.id !== targetItem.id
  );
  
  sameCategory.forEach(item => {
    let score = 0.6; // Base category match score
    let reason = `Same category: ${item.category}`;
    
    // Tag overlap bonus
    const targetTags = new Set(targetItem.tags || []);
    const itemTags = new Set(item.tags || []);
    const commonTags = [...targetTags].filter(tag => itemTags.has(tag));
    
    if (commonTags.length > 0) {
      score += 0.2 * (commonTags.length / Math.max(targetTags.size, itemTags.size));
      reason += `, shared tags: ${commonTags.join(', ')}`;
    }
    
    // URL domain similarity
    if (getDomain(targetItem.url) === getDomain(item.url)) {
      score += 0.15;
      reason += ', same domain';
    }
    
    recommendations.push({
      id: item.id,
      title: item.name || 'Untitled',
      url: item.url,
      category: item.category || 'General',
      similarityScore: Math.min(score, 0.95),
      reason,
      tags: item.tags || [],
      confidence: 0.8
    });
  });
  
  return Promise.resolve(recommendations.slice(0, limit));
}

function getFallbackRecommendations(targetItem: KnowledgeItem, limit: number): ContentRecommendation[] {
  // Simple fallback based on category matching
  return [];
}

export async function generateSmartTags(item: KnowledgeItem): Promise<SmartTagSuggestion[]> {
  try {
    const prompt = `Analyze this knowledge item and suggest 5-7 smart, specific tags:

Title: ${item.name || 'N/A'}
URL: ${item.url}
Category: ${item.category || 'N/A'}
Description: ${item.description || 'N/A'}
Current Tags: ${item.tags?.join(', ') || 'None'}

Generate tags that are:
- Specific and searchable
- Not redundant with category
- Useful for discovery
- Technology/tool focused when relevant

Respond with JSON:
{
  "tags": [
    {
      "tag": "tag-name",
      "confidence": 0.85,
      "reason": "Why this tag fits",
      "category": "type of tag"
    }
  ]
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.4,
      max_tokens: 400
    });

    const result = JSON.parse(response.choices[0].message.content || '{"tags": []}');
    return result.tags || [];
    
  } catch (error) {
    console.error("Error generating smart tags:", error);
    return generateFallbackTags(item);
  }
}

function generateFallbackTags(item: KnowledgeItem): SmartTagSuggestion[] {
  const tags: SmartTagSuggestion[] = [];
  const url = item.url.toLowerCase();
  const name = (item.name || '').toLowerCase();
  
  // Technology-based tags
  if (url.includes('github') || name.includes('github')) {
    tags.push({ tag: 'open-source', confidence: 0.9, reason: 'GitHub repository', category: 'platform' });
  }
  
  if (url.includes('api') || name.includes('api')) {
    tags.push({ tag: 'api', confidence: 0.8, reason: 'API-related content', category: 'technology' });
  }
  
  if (url.includes('docs') || name.includes('documentation')) {
    tags.push({ tag: 'documentation', confidence: 0.9, reason: 'Documentation resource', category: 'content-type' });
  }
  
  return tags;
}

export async function getUserRecommendationContext(userId?: number): Promise<RecommendationContext> {
  try {
    const allItems = await storage.getAllKnowledgeItems();
    const favoriteItems = await storage.getFavoriteKnowledgeItems();
    
    // Analyze user patterns
    const categoryCount = new Map<string, number>();
    const tagCount = new Map<string, number>();
    
    allItems.forEach(item => {
      if (item.category) {
        categoryCount.set(item.category, (categoryCount.get(item.category) || 0) + 1);
      }
      item.tags?.forEach(tag => {
        tagCount.set(tag, (tagCount.get(tag) || 0) + 1);
      });
    });
    
    const favoriteCategories = Array.from(categoryCount.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([category]) => category);
      
    const frequentTags = Array.from(tagCount.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([tag]) => tag);
    
    return {
      recentViews: allItems.slice(-10), // Last 10 items as proxy for recent views
      favoriteCategories,
      frequentTags,
      userInterests: [...favoriteCategories, ...frequentTags.slice(0, 5)]
    };
    
  } catch (error) {
    console.error("Error getting user context:", error);
    return {
      recentViews: [],
      favoriteCategories: [],
      frequentTags: [],
      userInterests: []
    };
  }
}

export async function getPersonalizedRecommendations(limit: number = 10): Promise<ContentRecommendation[]> {
  try {
    const context = await getUserRecommendationContext();
    const allItems = await storage.getAllKnowledgeItems();
    
    if (allItems.length === 0) return [];
    
    // Score items based on user interests
    const scoredItems = allItems.map(item => {
      let score = 0;
      
      // Category preference
      if (context.favoriteCategories.includes(item.category || '')) {
        score += 0.3;
      }
      
      // Tag preference
      const itemTags = new Set(item.tags || []);
      const matchingTags = context.frequentTags.filter(tag => itemTags.has(tag));
      score += matchingTags.length * 0.1;
      
      // Favorite items get boost
      if (item.favorite) {
        score += 0.2;
      }
      
      // Recent items get slight penalty to promote discovery
      const isRecent = context.recentViews.some(recent => recent.id === item.id);
      if (isRecent) {
        score -= 0.1;
      }
      
      return {
        ...item,
        recommendationScore: Math.min(score, 1.0)
      };
    });
    
    // Convert to recommendation format
    return scoredItems
      .filter(item => item.recommendationScore > 0.1)
      .sort((a, b) => b.recommendationScore - a.recommendationScore)
      .slice(0, limit)
      .map(item => ({
        id: item.id,
        title: item.name || 'Untitled',
        url: item.url,
        category: item.category || 'General',
        similarityScore: item.recommendationScore,
        reason: 'Based on your interests and activity',
        tags: item.tags || [],
        confidence: 0.8
      }));
      
  } catch (error) {
    console.error("Error generating personalized recommendations:", error);
    return [];
  }
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return '';
  }
}