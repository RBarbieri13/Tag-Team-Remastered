import OpenAI from "openai";
import type { KnowledgeItem, InsertKnowledgeItem } from "@shared/schema";
import { categorizeItem, preserveExistingCategories } from "./categoryMappingService";
import { storage } from "../storage";
import { updateKnowledgeGraph, createSemanticRelationships } from "./knowledgeGraphService";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface CategorySuggestion {
  category: string;
  subCategory?: string;
  tags: string[];
  confidence: number;
  reasoning: string;
  description?: string;
}

export async function categorizeKnowledgeItem(item: KnowledgeItem): Promise<CategorySuggestion> {
  try {
    // Generate a smart description if missing
    let description = item.description;
    if (!description && item.url) {
      description = generateSmartDescription(item.name || '', item.url);
    }

    const prompt = `Analyze this bookmark/knowledge item and categorize it:
    
Title: ${item.name || 'N/A'}
URL: ${item.url}
Description: ${description || 'N/A'}

Based on the content, provide a JSON response with:
1. A primary category from these AI Tool Categories: "AI Chatbots & Conversational AI", "AI Code Generation & Development", "AI Writing & Content Creation", "AI Image Generation & Editing", "AI Voice & Audio Tools", "AI Video Generation & Editing", "AI Research & Academic Tools", "AI Data Analysis & Visualization", "AI Agents & Automation", "AI Training & Education Platforms", "Prompt Engineering & Optimization", "Machine Learning Platforms & APIs", "AI Business & Productivity Tools", "AI Security & Safety Tools", "AI Infrastructure & DevOps"
OR from these General Categories: "Developer Tools & Resources", "Healthcare & Medical Services", "Real Estate & Home Services", "Finance & Insurance", "News & Media Publications", "Education & Online Learning", "Business & Professional Tools", "Social Media & Communities", "E-commerce & Shopping", "Government & Legal Resources", "Entertainment & Gaming", "Personal Productivity & Organization", "Home Automation & IoT", "Research & Reference", "Miscellaneous & Uncategorized"
2. A brief 6-10 word description summarizing the resource
3. 3-5 relevant tags as an array
4. Confidence score (0-1)

Respond only with valid JSON in this format:
{
  "category": "Primary Category",
  "description": "Brief 6-10 word description",
  "tags": ["tag1", "tag2", "tag3"],
  "confidence": 0.85
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 200
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      category: result.category || "Tools",
      subCategory: result.subCategory,
      tags: result.tags || [],
      confidence: result.confidence || 0.5,
      reasoning: "AI categorization",
      description: result.description
    };
  } catch (error) {
    console.error("Error categorizing knowledge item:", error);
    return fallbackCategorization(item);
  }
}

function generateSmartDescription(name: string, url: string): string {
  if (name && name.length > 10 && name.length <= 60) {
    return name.substring(0, 60);
  }
  
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname.replace('www.', '');
    const path = urlObj.pathname;
    
    if (domain.includes('github')) return "Code repository and development tools";
    if (domain.includes('youtube')) return "Video tutorials and educational content";
    if (domain.includes('stackoverflow')) return "Programming questions and solutions";
    if (domain.includes('docs.') || path.includes('docs')) return "Technical documentation and guides";
    if (domain.includes('blog')) return "Blog articles and insights";
    if (domain.includes('npm')) return "JavaScript package and library";
    if (domain.includes('medium')) return "Medium articles and stories";
    
    const company = domain.split('.')[0];
    return `${company.charAt(0).toUpperCase() + company.slice(1)} platform resource`;
  } catch {
    return name?.substring(0, 60) || "Web resource and tools";
  }
}

function fallbackCategorization(item: KnowledgeItem): CategorySuggestion {
  const url = item.url?.toLowerCase() || '';
  const name = item.name?.toLowerCase() || '';
  
  // AI Tool Categories (15 categories)
  if (name.includes('chatgpt') || name.includes('claude') || name.includes('gemini') || name.includes('perplexity')) {
    return {
      category: "AI Chatbots & Conversational AI",
      subCategory: "Conversational AI",
      tags: ["chatbot", "conversation", "ai"],
      confidence: 0.8,
      reasoning: "Conversational AI platform detected"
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
    
    // Get all items that need categorization
    const allItems = await storage.getAllKnowledgeItems();
    const itemsToProcess = allItems.filter(item => 
      !item.category || 
      item.category === 'Unsorted' || 
      item.category === 'Other' ||
      !item.subCategory ||
      !item.description ||
      !item.tags || 
      item.tags.length === 0
    );
    
    console.log(`Found ${itemsToProcess.length} items needing categorization out of ${allItems.length} total items`);
    
    let processed = 0;
    let updated = 0;
    
    for (const item of itemsToProcess) {
      try {
        console.log(`Processing item ${item.id}: ${item.name || item.url}`);
        
        const suggestion = await categorizeKnowledgeItem(item);
        
        // Lower threshold to ensure everything gets categorized
        if (suggestion.confidence > 0.3) {
          const updates: Partial<InsertKnowledgeItem> = {
            category: suggestion.category,
            subCategory: suggestion.subCategory,
            tags: suggestion.tags,
            description: suggestion.description || generateSmartDescription(item.name || '', item.url)
          };
          
          const updatedItem = await storage.updateKnowledgeItem(item.id, updates);
          if (updatedItem) {
            updated++;
            console.log(`✓ Updated item ${item.id}: ${suggestion.category} / ${suggestion.subCategory}`);
            
            // Update the graph database (non-blocking)
            try {
              await updateKnowledgeGraph(item.id, {
                ...suggestion,
                name: item.name,
                url: item.url,
                description: updates.description,
                company: item.company
              });
              
              // Create semantic relationships (async)
              createSemanticRelationships(item.id).catch(err => 
                console.log(`Warning: Could not create semantic relationships for item ${item.id}:`, err.message)
              );
            } catch (graphError) {
              console.log(`Warning: Could not update graph for item ${item.id}:`, graphError.message);
            }
          }
        }
        
        processed++;
        
        // Rate limiting to avoid overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 150));
        
      } catch (error) {
        console.error(`Error processing item ${item.id}:`, error);
        processed++;
      }
    }
    
    console.log(`Batch categorization complete: ${updated}/${processed} items updated`);
    return { processed, updated };
  } catch (error) {
    console.error("Error in batch categorization:", error);
    return { processed: 0, updated: 0 };
  }
}

/**
 * Enhanced categorization function that performs both PostgreSQL and Neo4j operations
 * This is used for new items and ensures graph database synchronization
 */
export async function categorizeAndStoreWithGraph(item: KnowledgeItem): Promise<KnowledgeItem> {
  try {
    // First, perform AI categorization
    const suggestion = await categorizeKnowledgeItem(item);
    
    // Update the PostgreSQL database
    const updates: Partial<InsertKnowledgeItem> = {
      category: suggestion.category,
      subCategory: suggestion.subCategory,
      tags: suggestion.tags,
      description: suggestion.description || generateSmartDescription(item.name || '', item.url)
    };
    
    const updatedItem = await storage.updateKnowledgeItem(item.id, updates);
    if (!updatedItem) {
      throw new Error(`Failed to update item ${item.id} in PostgreSQL`);
    }
    
    // Update the graph database (non-blocking)
    try {
      await updateKnowledgeGraph(item.id, {
        ...suggestion,
        name: item.name,
        url: item.url,
        description: updates.description,
        company: item.company
      });
      
      // Create semantic relationships (async)
      createSemanticRelationships(item.id).catch(err => 
        console.log(`Warning: Could not create semantic relationships for item ${item.id}:`, err.message)
      );
      
      console.log(`✓ Categorized and stored item ${item.id} with graph integration`);
    } catch (graphError) {
      console.log(`Warning: Could not update graph for item ${item.id}:`, graphError.message);
    }
    
    return updatedItem;
  } catch (error) {
    console.error(`Error in categorizeAndStoreWithGraph for item ${item.id}:`, error);
    throw error;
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