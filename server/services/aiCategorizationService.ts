import OpenAI from "openai";
import type { KnowledgeItem, InsertKnowledgeItem } from "@shared/schema";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface CategorySuggestion {
  category: string;
  subCategory?: string;
  tags: string[];
  confidence: number;
  reasoning: string;
}

export async function categorizeKnowledgeItem(item: KnowledgeItem): Promise<CategorySuggestion> {
  try {
    const prompt = `Analyze this bookmark/knowledge item and categorize it:
    
Title: ${item.name}
URL: ${item.url}
Description: ${item.description || 'N/A'}
Current Category: ${item.category}

Based on the content, provide a JSON response with:
1. A primary category (e.g., "Programming", "AI Tools", "Documentation", "News", "Research", "Design", "Business", "Learning")
2. Optional subcategory for more specific classification
3. 3-5 relevant tags as an array
4. Confidence score (0-1)
5. Brief reasoning for the categorization

Respond only with valid JSON in this format:
{
  "category": "Primary Category",
  "subCategory": "Optional Subcategory",
  "tags": ["tag1", "tag2", "tag3"],
  "confidence": 0.85,
  "reasoning": "Brief explanation"
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 300
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      category: result.category || "General",
      subCategory: result.subCategory,
      tags: result.tags || [],
      confidence: result.confidence || 0.5,
      reasoning: result.reasoning || "AI categorization"
    };
  } catch (error) {
    console.error("Error categorizing knowledge item:", error);
    
    // Fallback categorization based on URL patterns
    return fallbackCategorization(item);
  }
}

function fallbackCategorization(item: KnowledgeItem): CategorySuggestion {
  const url = item.url?.toLowerCase() || '';
  const name = item.name?.toLowerCase() || '';
  
  // URL-based categorization patterns
  if (url.includes('github.com') || url.includes('gitlab.com')) {
    return {
      category: "Programming",
      subCategory: "Code Repository",
      tags: ["github", "code", "development"],
      confidence: 0.8,
      reasoning: "GitHub/GitLab repository"
    };
  }
  
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    return {
      category: "Videos",
      subCategory: "Educational",
      tags: ["video", "tutorial", "learning"],
      confidence: 0.7,
      reasoning: "YouTube video content"
    };
  }
  
  if (url.includes('stackoverflow.com') || url.includes('stackexchange.com')) {
    return {
      category: "Programming",
      subCategory: "Q&A",
      tags: ["stackoverflow", "programming", "help"],
      confidence: 0.8,
      reasoning: "Stack Overflow Q&A"
    };
  }
  
  if (url.includes('docs.') || url.includes('documentation') || name.includes('doc')) {
    return {
      category: "Documentation",
      subCategory: "Technical",
      tags: ["documentation", "reference", "guide"],
      confidence: 0.7,
      reasoning: "Documentation website"
    };
  }
  
  if (url.includes('news') || url.includes('blog') || url.includes('medium.com')) {
    return {
      category: "News",
      subCategory: "Articles",
      tags: ["news", "article", "blog"],
      confidence: 0.6,
      reasoning: "News or blog content"
    };
  }
  
  return {
    category: "General",
    subCategory: undefined,
    tags: ["bookmark", "reference"],
    confidence: 0.4,
    reasoning: "General categorization fallback"
  };
}

export async function batchCategorizeUnsortedItems(): Promise<{ processed: number; updated: number }> {
  try {
    const { storage } = await import("../storage");
    const unsortedItems = await storage.getKnowledgeItemsByCategory("Unsorted");
    
    let processed = 0;
    let updated = 0;
    
    for (const item of unsortedItems) {
      try {
        const suggestion = await categorizeKnowledgeItem(item);
        
        if (suggestion.confidence > 0.6) {
          const updates: Partial<InsertKnowledgeItem> = {
            category: suggestion.category,
            tags: suggestion.tags,
          };
          
          const updatedItem = await storage.updateKnowledgeItem(item.id, updates);
          if (updatedItem) {
            updated++;
          }
        }
        
        processed++;
        
        // Rate limiting - pause between requests
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`Error processing item ${item.id}:`, error);
      }
    }
    
    return { processed, updated };
  } catch (error) {
    console.error("Error in batch categorization:", error);
    return { processed: 0, updated: 0 };
  }
}

export async function generateSmartTags(item: KnowledgeItem): Promise<string[]> {
  try {
    const prompt = `Generate 3-5 relevant tags for this bookmark:
    
Title: ${item.name}
URL: ${item.url}
Category: ${item.category}
Description: ${item.description || 'N/A'}

Provide tags that are:
- Specific and descriptive
- Useful for searching and filtering
- Not redundant with the category
- Lowercase and hyphenated if multiple words

Respond with a JSON array of strings only:
["tag1", "tag2", "tag3"]`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.4,
      max_tokens: 150
    });

    const result = JSON.parse(response.choices[0].message.content || '{"tags": []}');
    return result.tags || result || [];
    
  } catch (error) {
    console.error("Error generating tags:", error);
    return [];
  }
}