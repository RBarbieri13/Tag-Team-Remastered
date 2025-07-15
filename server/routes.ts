import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { processKnowledgeItem, searchKnowledgeItems, getKnowledgeItemStats, getCategories } from "./services/knowledgeService";
import { addKnowledgeItemRequestSchema, searchKnowledgeRequestSchema } from "@shared/schema";
import { z } from "zod";
import { getSession } from "./neo4j";
import { getGraphStats } from "./services/knowledgeGraphService";
import { richKnowledgeGraphService } from "./services/richKnowledgeGraphService";
import { addKnowledgeItemV2RequestSchema, knowledgeItemsV2 } from "@shared/schema";
import { db } from "./db";
import { sql } from "drizzle-orm";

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

  // Get all knowledge items for TreeGrid (hierarchical structure)
  app.get("/api/knowledge-items-treegrid", async (req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT 
          id, name, category, subcategory, short_summary, 
          functionality, tags, rating, source_url, type
        FROM knowledge_items_v2
        WHERE category IS NOT NULL
        ORDER BY category, subcategory, name
      `);
      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching knowledge items for treegrid:", error);
      res.status(500).json({ error: "Failed to fetch knowledge items for treegrid" });
    }
  });

  // Create knowledge item
  app.post("/api/knowledge-items", async (req, res) => {
    try {
      // Extended validation for hierarchical fields - allow fragment URLs for folders
      const hierarchicalSchema = z.object({
        url: z.string().refine((val) => val.startsWith('#') || z.string().url().safeParse(val).success, {
          message: "Must be a valid URL or fragment URL starting with #"
        }),
        name: z.string().optional(),
        category: z.string().optional(),
        subCategory: z.string().optional(),
        tags: z.array(z.string()).optional(),
        description: z.string().optional(),
        company: z.string().optional(),
        status: z.string().optional(),
        parentId: z.number().nullable().optional(),
        hierarchyPath: z.string().optional(),
        nodeType: z.string().optional(),
        isContainer: z.boolean().optional(),
        sortOrder: z.number().optional(),
        version: z.number().optional(),
        createdBy: z.number().optional(),
        hierarchyHash: z.string().optional(),
      });
      
      const validatedData = hierarchicalSchema.parse(req.body);
      
      const item = await storage.createKnowledgeItem(validatedData);
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating knowledge item:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Validation error", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create knowledge item" });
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

  // Function to generate hierarchical graph data from PostgreSQL
  async function getHierarchicalGraphData() {
    console.log("📊 Generating hierarchical graph data from PostgreSQL...");
    
    // Get all items with their hierarchical structure using raw SQL
    const result = await db.execute(sql`
      SELECT 
        id, name, category, subcategory, short_summary, source_url
      FROM knowledge_items_v2
      WHERE category IS NOT NULL
      ORDER BY category, subcategory, name
    `);
    
    const items = result.rows;

    const elements = [];
    const nodeIds = new Set();
    
    // Group items by category and subcategory
    const hierarchy = new Map();
    
    items.forEach(item => {
      const category = item.category || 'Uncategorized';
      const subcategory = item.subcategory;
      
      if (!hierarchy.has(category)) {
        hierarchy.set(category, new Map());
      }
      
      if (subcategory) {
        if (!hierarchy.get(category).has(subcategory)) {
          hierarchy.get(category).set(subcategory, []);
        }
        hierarchy.get(category).get(subcategory).push(item);
      } else {
        if (!hierarchy.get(category).has('_root')) {
          hierarchy.get(category).set('_root', []);
        }
        hierarchy.get(category).get('_root').push(item);
      }
    });
    
    // Create nodes and edges for hierarchical structure
    hierarchy.forEach((subcategories, category) => {
      const categoryId = `category-${category.toLowerCase().replace(/\s+/g, '-')}`;
      
      // Create category node
      if (!nodeIds.has(categoryId)) {
        elements.push({
          data: {
            id: categoryId,
            label: category,
            type: 'Category',
            description: `${category} category`,
            size: 30,
            color: '#4F46E5'
          }
        });
        nodeIds.add(categoryId);
      }
      
      subcategories.forEach((itemsArray, subcategory) => {
        if (subcategory === '_root') {
          // Items directly under category (no subcategory)
          itemsArray.forEach(item => {
            const itemId = `item-${item.id}`;
            if (!nodeIds.has(itemId)) {
              elements.push({
                data: {
                  id: itemId,
                  label: item.name || `Item ${item.id}`,
                  type: 'KnowledgeItem',
                  description: item.short_summary || 'No description',
                  url: item.source_url,
                  size: 15,
                  color: '#10B981'
                }
              });
              nodeIds.add(itemId);
              
              // Create edge from category to item
              elements.push({
                data: {
                  id: `edge-${categoryId}-${itemId}`,
                  source: categoryId,
                  target: itemId,
                  label: 'CONTAINS'
                }
              });
            }
          });
        } else {
          // Create subcategory node
          const subcategoryId = `subcategory-${category.toLowerCase().replace(/\s+/g, '-')}-${subcategory.toLowerCase().replace(/\s+/g, '-')}`;
          
          if (!nodeIds.has(subcategoryId)) {
            elements.push({
              data: {
                id: subcategoryId,
                label: subcategory,
                type: 'Subcategory',
                description: `${subcategory} subcategory under ${category}`,
                size: 20,
                color: '#8B5CF6'
              }
            });
            nodeIds.add(subcategoryId);
            
            // Create edge from category to subcategory
            elements.push({
              data: {
                id: `edge-${categoryId}-${subcategoryId}`,
                source: categoryId,
                target: subcategoryId,
                label: 'HAS_SUBCATEGORY'
              }
            });
          }
          
          // Create item nodes under subcategory
          itemsArray.forEach(item => {
            const itemId = `item-${item.id}`;
            if (!nodeIds.has(itemId)) {
              elements.push({
                data: {
                  id: itemId,
                  label: item.name || `Item ${item.id}`,
                  type: 'KnowledgeItem',
                  description: item.short_summary || 'No description',
                  url: item.source_url,
                  size: 15,
                  color: '#10B981'
                }
              });
              nodeIds.add(itemId);
              
              // Create edge from subcategory to item
              elements.push({
                data: {
                  id: `edge-${subcategoryId}-${itemId}`,
                  source: subcategoryId,
                  target: itemId,
                  label: 'CONTAINS'
                }
              });
            }
          });
        }
      });
    });
    
    console.log(`📊 Generated ${elements.length} graph elements from hierarchical structure`);
    console.log(`   - Categories: ${hierarchy.size}`);
    console.log(`   - Total items: ${items.length}`);
    
    return elements;
  }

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

      // Fallback to PostgreSQL hierarchical data
      try {
        console.log("📊 Neo4j failed, falling back to PostgreSQL hierarchical data");
        const hierarchicalElements = await getHierarchicalGraphData();
        res.json({ elements: hierarchicalElements });
      } catch (pgError) {
        console.error("Error fetching hierarchical graph data:", pgError);
        res.status(500).json({ error: "Failed to fetch graph data" });
      }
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

  // Rich Knowledge Graph V2 API Routes
  
  // Create rich knowledge item with AI enhancement
  app.post("/api/knowledge-items-v2", async (req, res) => {
    try {
      const validatedData = addKnowledgeItemV2RequestSchema.parse(req.body);
      const richItem = await richKnowledgeGraphService.createRichKnowledgeItem(validatedData);
      res.status(201).json(richItem);
    } catch (error) {
      console.error("Error creating rich knowledge item:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Validation error", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create rich knowledge item" });
    }
  });

  // Get rich knowledge items with advanced search
  app.get("/api/knowledge-items-v2", async (req, res) => {
    try {
      const { 
        q, 
        type, 
        topic_category, 
        creator_author, 
        organization_publisher, 
        tags, 
        min_rating, 
        is_favorite 
      } = req.query;
      
      const filters = {
        type: type as any,
        topicCategory: topic_category as string,
        creatorAuthor: creator_author as string,
        organizationPublisher: organization_publisher as string,
        tags: tags ? (tags as string).split(',') : undefined,
        minRating: min_rating ? parseInt(min_rating as string) : undefined,
        isFavorite: is_favorite === 'true'
      };
      
      const items = await richKnowledgeGraphService.searchRichKnowledgeItems(
        q as string || '', 
        filters
      );
      res.json(items);
    } catch (error) {
      console.error("Error searching rich knowledge items:", error);
      res.status(500).json({ error: "Failed to search rich knowledge items" });
    }
  });

  // Enhance existing item with AI
  app.post("/api/knowledge-items-v2/:id/enhance", async (req, res) => {
    try {
      const itemId = parseInt(req.params.id);
      const enhancedItem = await richKnowledgeGraphService.enhanceExistingItem(itemId);
      
      if (!enhancedItem) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }
      
      res.json(enhancedItem);
    } catch (error) {
      console.error("Error enhancing knowledge item:", error);
      res.status(500).json({ error: "Failed to enhance knowledge item" });
    }
  });

  // Discover relationships for an item
  app.get("/api/knowledge-items-v2/:id/relationships/discover", async (req, res) => {
    try {
      const itemId = parseInt(req.params.id);
      const suggestions = await richKnowledgeGraphService.discoverRelationships(itemId);
      res.json(suggestions);
    } catch (error) {
      console.error("Error discovering relationships:", error);
      res.status(500).json({ error: "Failed to discover relationships" });
    }
  });

  // Get rich knowledge graph statistics
  app.get("/api/knowledge-items-v2/stats", async (req, res) => {
    try {
      const stats = await richKnowledgeGraphService.getRichStatistics();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching rich statistics:", error);
      res.status(500).json({ error: "Failed to fetch statistics" });
    }
  });

  // Rebalancing Engine endpoints
  app.get('/api/rebalancing/analysis', async (req, res) => {
    try {
      const { GranularRebalancingEngine } = await import('./services/granularRebalancingEngine');
      const engine = new GranularRebalancingEngine();
      const analysis = await engine.getCurrentDistribution();
      res.json(analysis);
    } catch (error) {
      console.error('Error getting rebalancing analysis:', error);
      res.status(500).json({ error: 'Failed to get rebalancing analysis' });
    }
  });

  app.get('/api/rebalancing/violations', async (req, res) => {
    try {
      const { GranularRebalancingEngine } = await import('./services/granularRebalancingEngine');
      const engine = new GranularRebalancingEngine();
      const analysis = await engine.getCurrentDistribution();
      res.json({
        violations: analysis.violations,
        totalViolations: analysis.violations.length,
        needsRebalancing: analysis.violations.length > 0
      });
    } catch (error) {
      console.error('Error getting rebalancing violations:', error);
      res.status(500).json({ error: 'Failed to get rebalancing violations' });
    }
  });

  app.post('/api/rebalancing/preview', async (req, res) => {
    try {
      const { GranularRebalancingEngine } = await import('./services/granularRebalancingEngine');
      const engine = new GranularRebalancingEngine();
      const plan = await engine.createRebalancingPlan();
      res.json(plan);
    } catch (error) {
      console.error('Error creating rebalancing preview:', error);
      res.status(500).json({ error: 'Failed to create rebalancing preview' });
    }
  });

  app.post('/api/rebalancing/execute', async (req, res) => {
    try {
      const { GranularRebalancingEngine } = await import('./services/granularRebalancingEngine');
      const engine = new GranularRebalancingEngine();
      
      // Create and execute plan
      const plan = await engine.createRebalancingPlan();
      const result = await engine.executeRebalancingPlan(plan);
      
      res.json(result);
    } catch (error) {
      console.error('Error executing rebalancing:', error);
      res.status(500).json({ error: 'Failed to execute rebalancing' });
    }
  });

  app.get('/api/rebalancing/recommendation/:category', async (req, res) => {
    try {
      const { GranularRebalancingEngine } = await import('./services/granularRebalancingEngine');
      const engine = new GranularRebalancingEngine();
      const categoryPath = req.params.category.split(' > ');
      const recommendation = await engine.getRebalancingRecommendation(categoryPath);
      res.json(recommendation);
    } catch (error) {
      console.error('Error getting rebalancing recommendation:', error);
      res.status(500).json({ error: 'Failed to get rebalancing recommendation' });
    }
  });

  // Generate smart split suggestions for category rebalancing
  app.post("/api/knowledge-items-v2/smart-split", async (req, res) => {
    try {
      const { items } = req.body;
      if (!Array.isArray(items)) {
        return res.status(400).json({ error: "Items array is required" });
      }
      
      const suggestions = await richKnowledgeGraphService.generateSmartSplitSuggestions(items);
      res.json(suggestions);
    } catch (error) {
      console.error("Error generating smart split suggestions:", error);
      res.status(500).json({ error: "Failed to generate suggestions" });
    }
  });

  // Hierarchical Knowledge Items API Routes (using consolidated table)
  
  // Get knowledge items by parent
  app.get("/api/knowledge-items/by-parent/:parentId", async (req, res) => {
    try {
      const parentId = req.params.parentId === 'null' ? null : parseInt(req.params.parentId);
      const items = await storage.getKnowledgeItemsByParent(parentId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching items by parent:", error);
      res.status(500).json({ error: "Failed to fetch items by parent" });
    }
  });
  
  // Get root items (items with no parent)
  app.get("/api/knowledge-items/root", async (req, res) => {
    try {
      const items = await storage.getKnowledgeItemsByParent(null);
      res.json(items);
    } catch (error) {
      console.error("Error fetching root items:", error);
      res.status(500).json({ error: "Failed to fetch root items" });
    }
  });
  
  // Get descendants of an item by hierarchy path
  app.get("/api/knowledge-items/descendants/:hierarchyPath", async (req, res) => {
    try {
      const hierarchyPath = decodeURIComponent(req.params.hierarchyPath);
      const items = await storage.getKnowledgeItemDescendants(hierarchyPath);
      res.json(items);
    } catch (error) {
      console.error("Error fetching descendants:", error);
      res.status(500).json({ error: "Failed to fetch descendants" });
    }
  });
  
  // Move a knowledge item to a new parent
  app.put("/api/knowledge-items/:id/move", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { newParentId } = req.body;
      const updated = await storage.moveKnowledgeItem(id, newParentId);
      if (!updated) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error moving knowledge item:", error);
      res.status(500).json({ error: "Failed to move knowledge item" });
    }
  });
  
  // Get relationships for a knowledge item
  app.get("/api/knowledge-items/:id/relationships", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const relationships = await storage.getKnowledgeItemRelationships(id);
      res.json(relationships);
    } catch (error) {
      console.error("Error fetching relationships:", error);
      res.status(500).json({ error: "Failed to fetch relationships" });
    }
  });
  
  // Create a relationship between knowledge items
  app.post("/api/knowledge-item-relationships", async (req, res) => {
    try {
      const relationship = await storage.createKnowledgeItemRelationship(req.body);
      res.status(201).json(relationship);
    } catch (error) {
      console.error("Error creating relationship:", error);
      res.status(500).json({ error: "Failed to create relationship" });
    }
  });
  
  // Delete a relationship
  app.delete("/api/knowledge-item-relationships/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteKnowledgeItemRelationship(id);
      if (!deleted) {
        return res.status(404).json({ error: "Relationship not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting relationship:", error);
      res.status(500).json({ error: "Failed to delete relationship" });
    }
  });

  // Create HTTP server without WebSocket for now to avoid connection issues
  const server = createServer(app);
  return server;
}