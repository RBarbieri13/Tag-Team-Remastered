import { storage } from '../storage';
import { semanticSearch } from './vectorService';
import type { KnowledgeItem } from '@shared/schema';

export interface GraphNode {
  id: string;
  label: string;
  category: string;
  url: string;
  description?: string;
  company?: string;
  tags: string[];
  status: string;
  size: number;
  color: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  weight: number;
  type: 'semantic' | 'category' | 'tag';
  label?: string;
}

export interface KnowledgeWebData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  stats: {
    totalNodes: number;
    totalEdges: number;
    categories: string[];
    clusters: number;
  };
}

// Generate color based on category
function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    "AI Tools": "#8b5cf6",
    "Programming": "#3b82f6", 
    "Articles": "#10b981",
    "News": "#f59e0b",
    "Research": "#ef4444",
    "Documentation": "#6366f1",
    "YouTube": "#dc2626",
    "Other": "#6b7280"
  };
  return colors[category] || colors["Other"];
}

// Calculate node size based on connections and importance
function calculateNodeSize(item: KnowledgeItem, connectionCount: number): number {
  let size = 20; // Base size
  
  // Increase size based on connections
  size += Math.min(connectionCount * 2, 30);
  
  // Increase size for favorites
  if (item.favorite) size += 10;
  
  // Increase size based on tags count
  if (item.tags && item.tags.length > 0) {
    size += Math.min(item.tags.length * 2, 15);
  }
  
  return Math.max(size, 15); // Minimum size
}

// Find semantic connections between items
async function findSemanticConnections(items: KnowledgeItem[], threshold: number = 0.3): Promise<GraphEdge[]> {
  const edges: GraphEdge[] = [];
  
  for (const item of items) {
    try {
      // Create search text from item properties
      const searchText = [
        item.name,
        item.description,
        item.category,
        ...(item.tags || [])
      ].filter(Boolean).join(' ');
      
      if (!searchText.trim()) continue;
      
      // Find semantically similar items
      const similarItems = await semanticSearch(searchText, 8);
      
      for (const similar of similarItems) {
        // Skip self-connections and weak connections
        if (similar.id === item.id || similar.score < threshold) continue;
        
        // Create edge
        const edgeId = `${item.id}-${similar.id}`;
        const reverseEdgeId = `${similar.id}-${item.id}`;
        
        // Avoid duplicate edges
        if (!edges.find(e => e.id === edgeId || e.id === reverseEdgeId)) {
          edges.push({
            id: edgeId,
            source: item.id.toString(),
            target: similar.id.toString(),
            weight: similar.score,
            type: 'semantic',
            label: `${Math.round(similar.score * 100)}% similar`
          });
        }
      }
    } catch (error) {
      console.error(`Error finding semantic connections for item ${item.id}:`, error);
    }
  }
  
  return edges;
}

// Find category-based connections
function findCategoryConnections(items: KnowledgeItem[]): GraphEdge[] {
  const edges: GraphEdge[] = [];
  const categoryGroups: Record<string, KnowledgeItem[]> = {};
  
  // Group items by category
  items.forEach(item => {
    if (item.category) {
      if (!categoryGroups[item.category]) {
        categoryGroups[item.category] = [];
      }
      categoryGroups[item.category].push(item);
    }
  });
  
  // Create connections within categories (limit to avoid overcrowding)
  Object.values(categoryGroups).forEach(categoryItems => {
    if (categoryItems.length > 1) {
      // Connect each item to up to 3 others in the same category
      categoryItems.forEach(item => {
        const others = categoryItems
          .filter(other => other.id !== item.id)
          .slice(0, 3);
        
        others.forEach(other => {
          const edgeId = `${item.id}-${other.id}`;
          const reverseEdgeId = `${other.id}-${item.id}`;
          
          if (!edges.find(e => e.id === edgeId || e.id === reverseEdgeId)) {
            edges.push({
              id: edgeId,
              source: item.id.toString(),
              target: other.id.toString(),
              weight: 0.6,
              type: 'category',
              label: `Same category: ${item.category}`
            });
          }
        });
      });
    }
  });
  
  return edges;
}

// Find tag-based connections
function findTagConnections(items: KnowledgeItem[]): GraphEdge[] {
  const edges: GraphEdge[] = [];
  
  items.forEach(item => {
    if (!item.tags || item.tags.length === 0) return;
    
    items.forEach(other => {
      if (item.id === other.id || !other.tags || other.tags.length === 0) return;
      
      // Find common tags
      const commonTags = item.tags.filter(tag => other.tags!.includes(tag));
      
      if (commonTags.length >= 2) { // Require at least 2 common tags
        const edgeId = `${item.id}-${other.id}`;
        const reverseEdgeId = `${other.id}-${item.id}`;
        
        if (!edges.find(e => e.id === edgeId || e.id === reverseEdgeId)) {
          const weight = commonTags.length / Math.max(item.tags.length, other.tags.length);
          
          edges.push({
            id: edgeId,
            source: item.id.toString(),
            target: other.id.toString(),
            weight,
            type: 'tag',
            label: `Shared tags: ${commonTags.slice(0, 2).join(', ')}`
          });
        }
      }
    });
  });
  
  return edges;
}

// Generate complete knowledge web data
export async function generateKnowledgeWebData(): Promise<KnowledgeWebData> {
  try {
    const items = await storage.getAllKnowledgeItems();
    
    if (items.length === 0) {
      return {
        nodes: [],
        edges: [],
        stats: {
          totalNodes: 0,
          totalEdges: 0,
          categories: [],
          clusters: 0
        }
      };
    }
    
    // Find all types of connections
    const [semanticEdges, categoryEdges, tagEdges] = await Promise.all([
      findSemanticConnections(items, 0.25),
      findCategoryConnections(items),
      findTagConnections(items)
    ]);
    
    // Combine all edges
    const allEdges = [...semanticEdges, ...categoryEdges, ...tagEdges];
    
    // Count connections for each node
    const connectionCounts = new Map<number, number>();
    allEdges.forEach(edge => {
      const sourceId = parseInt(edge.source);
      const targetId = parseInt(edge.target);
      connectionCounts.set(sourceId, (connectionCounts.get(sourceId) || 0) + 1);
      connectionCounts.set(targetId, (connectionCounts.get(targetId) || 0) + 1);
    });
    
    // Create nodes
    const nodes: GraphNode[] = items.map(item => ({
      id: item.id.toString(),
      label: item.name || 'Untitled',
      category: item.category || 'Other',
      url: item.url,
      description: item.description || undefined,
      company: item.company || undefined,
      tags: item.tags || [],
      status: item.status,
      size: calculateNodeSize(item, connectionCounts.get(item.id) || 0),
      color: getCategoryColor(item.category || 'Other')
    }));
    
    // Generate statistics
    const categories = [...new Set(items.map(item => item.category).filter(Boolean))];
    const clusters = categories.length;
    
    return {
      nodes,
      edges: allEdges,
      stats: {
        totalNodes: nodes.length,
        totalEdges: allEdges.length,
        categories,
        clusters
      }
    };
    
  } catch (error) {
    console.error('Error generating knowledge web data:', error);
    throw new Error('Failed to generate knowledge web data');
  }
}

// Get focused subgraph around a specific node
export async function getFocusedKnowledgeWeb(nodeId: string, depth: number = 2): Promise<KnowledgeWebData> {
  try {
    const fullData = await generateKnowledgeWebData();
    const targetNodeId = nodeId;
    
    // Find all nodes within specified depth
    const connectedNodes = new Set<string>();
    connectedNodes.add(targetNodeId);
    
    let currentDepth = 0;
    let nodesAtCurrentDepth = new Set([targetNodeId]);
    
    while (currentDepth < depth && nodesAtCurrentDepth.size > 0) {
      const nextDepthNodes = new Set<string>();
      
      nodesAtCurrentDepth.forEach(nodeId => {
        fullData.edges.forEach(edge => {
          if (edge.source === nodeId && !connectedNodes.has(edge.target)) {
            connectedNodes.add(edge.target);
            nextDepthNodes.add(edge.target);
          } else if (edge.target === nodeId && !connectedNodes.has(edge.source)) {
            connectedNodes.add(edge.source);
            nextDepthNodes.add(edge.source);
          }
        });
      });
      
      nodesAtCurrentDepth = nextDepthNodes;
      currentDepth++;
    }
    
    // Filter nodes and edges
    const focusedNodes = fullData.nodes.filter(node => connectedNodes.has(node.id));
    const focusedEdges = fullData.edges.filter(edge => 
      connectedNodes.has(edge.source) && connectedNodes.has(edge.target)
    );
    
    return {
      nodes: focusedNodes,
      edges: focusedEdges,
      stats: {
        totalNodes: focusedNodes.length,
        totalEdges: focusedEdges.length,
        categories: [...new Set(focusedNodes.map(node => node.category))],
        clusters: Math.ceil(focusedNodes.length / 5)
      }
    };
    
  } catch (error) {
    console.error('Error generating focused knowledge web:', error);
    throw new Error('Failed to generate focused knowledge web');
  }
}