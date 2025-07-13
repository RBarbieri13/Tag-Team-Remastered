import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { processKnowledgeItem, searchKnowledgeItems, getKnowledgeItemStats, getCategories } from "./services/knowledgeService";
import { addKnowledgeItemRequestSchema, searchKnowledgeRequestSchema } from "@shared/schema";
import { getSession } from "./neo4j";
import { getGraphStats } from "./services/knowledgeGraphService";

export async function registerRoutes(app: Express): Promise<Server> {
  // Knowledge Base API Routes
  
  // Get all knowledge items
  app.get("/api/knowledge-items", async (req, res) => {
    try {
      const items = await storage.getAllKnowledgeItems();
      res.json(items);
    } catch (error) {
      console.error("Error fetching knowledge items:", error);
      res.status(500).json({ error: "Failed to fetch knowledge items" });
    }
  });

  // Generate knowledge map for a specific item
  app.post("/api/knowledge-items/:id/generate-map", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const item = await storage.getKnowledgeItem(id);
      
      if (!item) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }

      // Generate knowledge map based on the actual item data
      const itemName = item.name || 'Knowledge Item';
      const itemCategory = item.category || 'General';
      const itemTags = item.tags || [];
      const itemDescription = item.description || `Analysis of ${item.url}`;
      
      // Create nodes from actual item data
      const categoryNode = itemCategory ? `category-${itemCategory.toLowerCase().replace(/\s+/g, '-')}` : 'category-general';
      const tagNodes = itemTags.slice(0, 4).map((tag, i) => `tag-${i}`);
      
      const nodes = [
        {
          id: 'root',
          label: itemName,
          description: itemDescription,
          level: 0,
          children: [categoryNode, 'overview', 'details'],
          position: { x: 250, y: 50 }
        },
        {
          id: categoryNode,
          label: `Category: ${itemCategory}`,
          description: `This item belongs to the ${itemCategory} category`,
          level: 1,
          parentId: 'root',
          children: tagNodes,
          position: { x: 100, y: 200 }
        },
        {
          id: 'overview',
          label: 'Overview',
          description: 'High-level summary and purpose',
          level: 1,
          parentId: 'root',
          children: ['purpose', 'scope'],
          position: { x: 250, y: 200 }
        },
        {
          id: 'details',
          label: 'Technical Details',
          description: 'Specific features and implementation',
          level: 1,
          parentId: 'root',
          children: ['features', 'technology'],
          position: { x: 400, y: 200 }
        }
      ];

      // Add tag nodes based on actual tags
      itemTags.slice(0, 4).forEach((tag, i) => {
        nodes.push({
          id: `tag-${i}`,
          label: tag,
          description: `Related to: ${tag}`,
          level: 2,
          parentId: categoryNode,
          children: [],
          position: { x: 50 + (i * 50), y: 350 }
        });
      });

      // Add additional detail nodes
      nodes.push(
        {
          id: 'purpose',
          label: 'Purpose',
          description: 'Primary function and objectives',
          level: 2,
          parentId: 'overview',
          children: [],
          position: { x: 200, y: 350 }
        },
        {
          id: 'scope',
          label: 'Scope',
          description: 'Application domain and use cases',
          level: 2,
          parentId: 'overview',
          children: [],
          position: { x: 300, y: 350 }
        },
        {
          id: 'features',
          label: 'Key Features',
          description: 'Main capabilities and functionality',
          level: 2,
          parentId: 'details',
          children: [],
          position: { x: 350, y: 350 }
        },
        {
          id: 'technology',
          label: 'Technology Stack',
          description: 'Technical architecture and tools',
          level: 2,
          parentId: 'details',
          children: [],
          position: { x: 450, y: 350 }
        }
      );

      // Generate edges based on the node relationships
      const edges = [
        { id: 'root-category', source: 'root', target: categoryNode, type: 'hierarchy' },
        { id: 'root-overview', source: 'root', target: 'overview', type: 'hierarchy' },
        { id: 'root-details', source: 'root', target: 'details', type: 'hierarchy' },
        { id: 'overview-purpose', source: 'overview', target: 'purpose', type: 'hierarchy' },
        { id: 'overview-scope', source: 'overview', target: 'scope', type: 'hierarchy' },
        { id: 'details-features', source: 'details', target: 'features', type: 'hierarchy' },
        { id: 'details-technology', source: 'details', target: 'technology', type: 'hierarchy' }
      ];

      // Add edges for tag nodes
      itemTags.slice(0, 4).forEach((tag, i) => {
        edges.push({
          id: `category-tag-${i}`,
          source: categoryNode,
          target: `tag-${i}`,
          type: 'hierarchy'
        });
      });

      const knowledgeMap = {
        nodes,
        edges,
        metadata: {
          title: itemName,
          summary: `Knowledge map for ${itemName} - A ${itemCategory} resource with ${itemTags.length} related topics`,
          totalNodes: nodes.length,
          maxDepth: 2,
          contentType: 'knowledge-item',
          source: item.url
        }
      };

      res.json(knowledgeMap);
    } catch (error) {
      console.error("Error generating knowledge map:", error);
      res.status(500).json({ error: "Failed to generate knowledge map" });
    }
  });

  // Get knowledge base stats
  app.get("/api/knowledge-items/stats", async (req, res) => {
    try {
      const stats = await getKnowledgeItemStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Get categories
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  // Get graph data for Cytoscape.js visualization
  app.get("/api/graph-data", async (req, res) => {
    try {
      const session = getSession();
      
      // Query all nodes and relationships from Neo4j
      const result = await session.run(`
        MATCH (n)
        OPTIONAL MATCH (n)-[r]->(m)
        RETURN n, r, m
      `);

      const elements = new Map(); // Use Map to handle duplicates

      result.records.forEach(record => {
        const nodeN = record.get('n');
        if (nodeN) {
          elements.set(nodeN.identity.toString(), {
            data: {
              id: nodeN.identity.toString(),
              label: nodeN.properties.name || nodeN.labels[0],
              // Add all properties and the first label as a 'type'
              ...nodeN.properties,
              type: nodeN.labels[0]
            }
          });
        }

        const nodeM = record.get('m');
        if (nodeM) {
          elements.set(nodeM.identity.toString(), {
            data: {
              id: nodeM.identity.toString(),
              label: nodeM.properties.name || nodeM.labels[0],
              ...nodeM.properties,
              type: nodeM.labels[0]
            }
          });
        }

        const relR = record.get('r');
        if (relR) {
          elements.set('e' + relR.identity.toString(), {
            data: {
              id: 'e' + relR.identity.toString(),
              source: relR.start.toString(),
              target: relR.end.toString(),
              label: relR.type,
              ...relR.properties
            }
          });
        }
      });

      await session.close();

      res.json({ elements: Array.from(elements.values()) });

    } catch (error) {
      console.error("Error fetching graph data:", error);
      
      // Return sample graph data if Neo4j is not available
      const sampleElements = [
        {
          data: {
            id: 'knowledge-1',
            label: 'AI Tools',
            type: 'KnowledgeItem',
            description: 'Collection of AI-powered tools',
            category: 'AI Tools'
          }
        },
        {
          data: {
            id: 'knowledge-2',
            label: 'ChatGPT',
            type: 'KnowledgeItem',
            description: 'OpenAI conversational AI',
            category: 'AI Tools'
          }
        },
        {
          data: {
            id: 'knowledge-3',
            label: 'GitHub Copilot',
            type: 'KnowledgeItem',
            description: 'AI pair programmer',
            category: 'Development'
          }
        },
        {
          data: {
            id: 'category-ai',
            label: 'AI Tools',
            type: 'Category',
            description: 'Artificial Intelligence Tools'
          }
        },
        {
          data: {
            id: 'category-dev',
            label: 'Development',
            type: 'Category',
            description: 'Software Development Tools'
          }
        },
        {
          data: {
            id: 'company-openai',
            label: 'OpenAI',
            type: 'Company',
            description: 'AI research company'
          }
        },
        {
          data: {
            id: 'tag-ai',
            label: 'AI',
            type: 'Tag'
          }
        },
        {
          data: {
            id: 'tag-coding',
            label: 'Coding',
            type: 'Tag'
          }
        },
        // Relationships
        {
          data: {
            id: 'rel-1',
            source: 'knowledge-1',
            target: 'category-ai',
            label: 'IS_A'
          }
        },
        {
          data: {
            id: 'rel-2',
            source: 'knowledge-2',
            target: 'category-ai',
            label: 'IS_A'
          }
        },
        {
          data: {
            id: 'rel-3',
            source: 'knowledge-3',
            target: 'category-dev',
            label: 'IS_A'
          }
        },
        {
          data: {
            id: 'rel-4',
            source: 'knowledge-2',
            target: 'company-openai',
            label: 'CREATED_BY'
          }
        },
        {
          data: {
            id: 'rel-5',
            source: 'knowledge-1',
            target: 'tag-ai',
            label: 'HAS_TAG'
          }
        },
        {
          data: {
            id: 'rel-6',
            source: 'knowledge-3',
            target: 'tag-coding',
            label: 'HAS_TAG'
          }
        },
        {
          data: {
            id: 'rel-7',
            source: 'knowledge-1',
            target: 'knowledge-2',
            label: 'SIMILAR_TO'
          }
        }
      ];

      res.json({ elements: sampleElements });
    }
  });

  // Get graph statistics
  app.get("/api/graph-stats", async (req, res) => {
    try {
      const stats = await getGraphStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching graph stats:", error);
      res.json({
        totalNodes: 0,
        totalRelationships: 0,
        nodeTypes: {},
        relationshipTypes: {}
      });
    }
  });

  // Hierarchical Knowledge Items API Routes
  
  // Get all hierarchical items
  app.get("/api/hierarchical-items", async (req, res) => {
    try {
      const items = await storage.getAllHierarchicalKnowledgeItems();
      res.json(items);
    } catch (error) {
      console.error("Error fetching hierarchical items:", error);
      res.status(500).json({ error: "Failed to fetch hierarchical items" });
    }
  });
  
  // Get root items only
  app.get("/api/hierarchical-items/root", async (req, res) => {
    try {
      const items = await storage.getHierarchicalRootItems();
      res.json(items);
    } catch (error) {
      console.error("Error fetching root items:", error);
      res.status(500).json({ error: "Failed to fetch root items" });
    }
  });
  
  // Get children of a specific item
  app.get("/api/hierarchical-items/:id/children", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const children = await storage.getHierarchicalChildren(id);
      res.json(children);
    } catch (error) {
      console.error("Error fetching children:", error);
      res.status(500).json({ error: "Failed to fetch children" });
    }
  });
  
  // Create a new hierarchical item
  app.post("/api/hierarchical-items", async (req, res) => {
    try {
      const item = await storage.createHierarchicalKnowledgeItem(req.body);
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating hierarchical item:", error);
      res.status(500).json({ error: "Failed to create hierarchical item" });
    }
  });
  
  // Update a hierarchical item
  app.put("/api/hierarchical-items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateHierarchicalKnowledgeItem(id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Hierarchical item not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating hierarchical item:", error);
      res.status(500).json({ error: "Failed to update hierarchical item" });
    }
  });
  
  // Delete a hierarchical item
  app.delete("/api/hierarchical-items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteHierarchicalKnowledgeItem(id);
      if (!deleted) {
        return res.status(404).json({ error: "Hierarchical item not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting hierarchical item:", error);
      res.status(500).json({ error: "Failed to delete hierarchical item" });
    }
  });
  
  // Get item relationships
  app.get("/api/hierarchical-items/:id/relationships", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const relationships = await storage.getRelationshipsForItem(id);
      res.json(relationships);
    } catch (error) {
      console.error("Error fetching relationships:", error);
      res.status(500).json({ error: "Failed to fetch relationships" });
    }
  });
  
  // Create a relationship between items
  app.post("/api/hierarchical-relationships", async (req, res) => {
    try {
      const relationship = await storage.createHierarchicalRelationship(req.body);
      res.status(201).json(relationship);
    } catch (error) {
      console.error("Error creating relationship:", error);
      res.status(500).json({ error: "Failed to create relationship" });
    }
  });

  // Create HTTP server without WebSocket for now to avoid connection issues
  const server = createServer(app);
  return server;
}