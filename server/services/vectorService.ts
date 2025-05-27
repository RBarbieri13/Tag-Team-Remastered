import { generateEmbedding } from './openaiService';
import type { KnowledgeItem } from '@shared/schema';

// In-memory vector storage for semantic search
interface VectorItem {
  id: number;
  embedding: number[];
  text: string;
  metadata: {
    name: string;
    category: string;
    url: string;
    status: string;
  };
}

let vectorStore: VectorItem[] = [];

export async function initializeVectorDatabase() {
  console.log("Vector search initialized with in-memory storage");
  return true;
}

export async function addToVectorDatabase(item: KnowledgeItem) {
  try {
    // Create searchable text from item
    const searchableText = [
      item.name,
      item.description,
      item.category,
      item.subCategory,
      item.company,
      ...(item.tags || [])
    ].filter(Boolean).join(' ');

    // Generate embedding for the text
    const embedding = await generateEmbedding(searchableText);

    // Remove existing entry if it exists
    vectorStore = vectorStore.filter(v => v.id !== item.id);

    // Add new entry
    vectorStore.push({
      id: item.id,
      embedding,
      text: searchableText,
      metadata: {
        name: item.name || '',
        category: item.category || '',
        url: item.url,
        status: item.status
      }
    });

    console.log(`Added item ${item.id} to vector search index`);
  } catch (error) {
    console.error("Error adding to vector database:", error);
  }
}

export async function updateVectorDatabase(item: KnowledgeItem) {
  try {
    // Simply call addToVectorDatabase which already handles updates
    await addToVectorDatabase(item);
  } catch (error) {
    console.error("Error updating vector database:", error);
  }
}

export async function removeFromVectorDatabase(itemId: number) {
  try {
    vectorStore = vectorStore.filter(v => v.id !== itemId);
    console.log(`Removed item ${itemId} from vector search index`);
  } catch (error) {
    console.error("Error removing from vector database:", error);
  }
}

// Calculate cosine similarity between two vectors
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function semanticSearch(query: string, limit: number = 10): Promise<{
  id: number;
  score: number;
  metadata: any;
}[]> {
  try {
    if (vectorStore.length === 0) {
      console.log("Vector store is empty");
      return [];
    }

    // Generate embedding for the query
    const queryEmbedding = await generateEmbedding(query);
    
    // Calculate similarities
    const similarities = vectorStore.map(item => ({
      id: item.id,
      score: cosineSimilarity(queryEmbedding, item.embedding),
      metadata: item.metadata
    }));
    
    // Sort by similarity score (descending) and limit results
    return similarities
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .filter(item => item.score > 0.1); // Filter out very low similarity scores

  } catch (error) {
    console.error("Error in semantic search:", error);
    return [];
  }
}

export async function getVectorDatabaseStatus() {
  return {
    available: true,
    itemCount: vectorStore.length,
    type: "in-memory"
  };
}