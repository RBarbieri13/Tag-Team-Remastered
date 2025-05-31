import { storage } from "../storage";
import { analyzeWebContent, generateEmbedding } from "./openaiService";
import { addToVectorDatabase, updateVectorDatabase, removeFromVectorDatabase, semanticSearch } from "./vectorService";
import type { KnowledgeItem, InsertKnowledgeItem } from "@shared/schema";

export async function fetchWebContent(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    
    // Extract text content from HTML (basic implementation)
    const textContent = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return textContent.substring(0, 5000); // Limit content length
  } catch (error) {
    console.error("Error fetching web content:", error);
    throw new Error(`Failed to fetch content from ${url}: ${error.message}`);
  }
}

export async function processKnowledgeItem(url: string, overrides: Partial<InsertKnowledgeItem> = {}): Promise<KnowledgeItem> {
  try {
    // Check if item already exists
    const existing = await storage.getKnowledgeItemByUrl(url);
    if (existing) {
      throw new Error("Knowledge item with this URL already exists");
    }

    // Create initial item with pending status
    const initialItem: InsertKnowledgeItem = {
      url,
      name: overrides.name || "Processing...",
      category: overrides.category || "Other",
      subCategory: overrides.subCategory || "",
      description: overrides.description || "Processing content...",
      company: overrides.company || "",
      tags: overrides.tags || [],
      status: "Pending",
      favorite: false,
    };

    const knowledgeItem = await storage.createKnowledgeItem(initialItem);

    // Process content in background (simulate async processing)
    processContentAsync(knowledgeItem.id, url, overrides);

    return knowledgeItem;
  } catch (error) {
    console.error("Error processing knowledge item:", error);
    throw error;
  }
}

async function processContentAsync(itemId: number, url: string, overrides: Partial<InsertKnowledgeItem>) {
  try {
    console.log(`Starting content analysis for item ${itemId}, URL: ${url}`);
    
    // Fetch and analyze content
    console.log("Fetching web content...");
    const content = await fetchWebContent(url);
    console.log(`Fetched ${content.length} characters of content`);
    
    console.log("Starting OpenAI analysis...");
    const analysis = await analyzeWebContent(url, content);
    console.log("OpenAI analysis completed:", analysis);

    // Generate embedding for semantic search
    console.log("Generating embedding...");
    const embeddingText = `${analysis.name} ${analysis.description} ${analysis.tags.join(' ')}`;
    const embedding = await generateEmbedding(embeddingText);
    console.log("Embedding generated successfully");

    // Update item with analyzed content
    const updates: Partial<InsertKnowledgeItem> = {
      name: overrides.name || analysis.name,
      category: overrides.category || analysis.category,
      subCategory: overrides.subCategory || analysis.subCategory,
      description: overrides.description || analysis.description,
      company: overrides.company || analysis.company,
      tags: overrides.tags || analysis.tags,
      status: "Active",
    };

    console.log("Updating knowledge item with:", updates);
    await storage.updateKnowledgeItem(itemId, updates);

    // Store embedding separately (in a real implementation, this would go to vector DB)
    // For now, we'll store it in the database
    await storage.updateKnowledgeItem(itemId, { ...updates, embedding } as any);

    console.log(`Successfully processed knowledge item ${itemId}`);
  } catch (error) {
    console.error(`Error processing content for item ${itemId}:`, error);
    console.error("Full error details:", error.message, error.stack);
    
    // Update item with error status
    await storage.updateKnowledgeItem(itemId, {
      status: "Error",
      description: `Failed to process: ${error.message}`,
    });
  }
}

export async function searchKnowledgeItems(query: string): Promise<KnowledgeItem[]> {
  // For basic search, use the storage search functionality
  // In a production app, this would use vector similarity search
  return await storage.searchKnowledgeItems(query);
}

export async function getKnowledgeItemStats() {
  const allItems = await storage.getAllKnowledgeItems();
  
  return {
    total: allItems.length,
    active: allItems.filter(item => item.status === "Active").length,
    pending: allItems.filter(item => item.status === "Pending").length,
    favorites: allItems.filter(item => item.favorite).length,
  };
}

export async function getCategories() {
  const allItems = await storage.getAllKnowledgeItems();
  const categoryMap = new Map<string, number>();
  
  allItems.forEach(item => {
    if (item.category) {
      categoryMap.set(item.category, (categoryMap.get(item.category) || 0) + 1);
    }
  });

  return Array.from(categoryMap.entries()).map(([name, count]) => ({
    name,
    count
  }));
}
