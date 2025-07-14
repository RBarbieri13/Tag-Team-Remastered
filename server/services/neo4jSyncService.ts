import { Session } from "neo4j-driver";
import { getSession, checkNeo4jHealth } from "../neo4j";
import { db } from "../db";
import { knowledgeItemsV2, knowledgeItemRelationshipsV2 } from "@shared/schema";
import { eq } from "drizzle-orm";
import type { KnowledgeItemV2, KnowledgeItemRelationshipV2 } from "@shared/schema";

export interface Neo4jSyncStats {
  nodesCreated: number;
  relationshipsCreated: number;
  categoriesCreated: number;
  companiesCreated: number;
  tagsCreated: number;
  errors: string[];
}

export class Neo4jSyncService {
  private session: Session | null = null;
  private healthCheck: boolean = false;

  constructor() {
    this.initializeConnection();
  }

  private async initializeConnection() {
    try {
      this.healthCheck = await checkNeo4jHealth();
      if (this.healthCheck) {
        this.session = getSession();
        console.log('✅ Neo4j connection established');
      } else {
        console.warn('⚠️ Neo4j not available - sync operations will be skipped');
      }
    } catch (error) {
      console.error('❌ Neo4j connection failed:', error);
      this.healthCheck = false;
    }
  }

  /**
   * Initialize Neo4j schema and constraints
   */
  async initializeSchema(): Promise<void> {
    if (!this.session) {
      throw new Error('Neo4j connection not available');
    }

    try {
      // Create constraints
      await this.session.run(`
        CREATE CONSTRAINT knowledge_item_id IF NOT EXISTS
        FOR (k:KnowledgeItem) REQUIRE k.id IS UNIQUE
      `);

      await this.session.run(`
        CREATE CONSTRAINT category_name IF NOT EXISTS
        FOR (c:Category) REQUIRE c.name IS UNIQUE
      `);

      await this.session.run(`
        CREATE CONSTRAINT company_name IF NOT EXISTS
        FOR (co:Company) REQUIRE co.name IS UNIQUE
      `);

      await this.session.run(`
        CREATE CONSTRAINT tag_name IF NOT EXISTS
        FOR (t:Tag) REQUIRE t.name IS UNIQUE
      `);

      // Create indexes
      await this.session.run(`
        CREATE INDEX knowledge_item_type IF NOT EXISTS
        FOR (k:KnowledgeItem) ON (k.type)
      `);

      await this.session.run(`
        CREATE INDEX knowledge_item_url IF NOT EXISTS
        FOR (k:KnowledgeItem) ON (k.url)
      `);

      console.log('✅ Neo4j schema initialized');
    } catch (error) {
      console.error('❌ Failed to initialize Neo4j schema:', error);
      throw error;
    }
  }

  /**
   * Sync all knowledge items from PostgreSQL to Neo4j
   */
  async syncAllItems(): Promise<Neo4jSyncStats> {
    if (!this.session) {
      throw new Error('Neo4j connection not available');
    }

    const stats: Neo4jSyncStats = {
      nodesCreated: 0,
      relationshipsCreated: 0,
      categoriesCreated: 0,
      companiesCreated: 0,
      tagsCreated: 0,
      errors: []
    };

    try {
      // Clear existing data
      await this.session.run('MATCH (n) DETACH DELETE n');
      console.log('🗑️ Cleared existing Neo4j data');

      // Get all items from PostgreSQL
      const items = await db.select().from(knowledgeItemsV2);
      console.log(`📊 Found ${items.length} items to sync`);

      // Process items in batches
      const batchSize = 20;
      for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);
        console.log(`📤 Syncing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(items.length / batchSize)}`);
        
        await Promise.all(batch.map(async (item) => {
          try {
            await this.syncItem(item, stats);
          } catch (error) {
            stats.errors.push(`Item ${item.id}: ${error.message}`);
            console.error(`❌ Failed to sync item ${item.id}:`, error);
          }
        }));
      }

      // Sync relationships
      await this.syncRelationships(stats);

      // Create category hierarchy
      await this.createCategoryHierarchy(stats);

      console.log('✅ Neo4j sync completed');
      return stats;
    } catch (error) {
      console.error('❌ Neo4j sync failed:', error);
      stats.errors.push(`Sync failed: ${error.message}`);
      return stats;
    }
  }

  /**
   * Sync a single knowledge item to Neo4j
   */
  private async syncItem(item: KnowledgeItemV2, stats: Neo4jSyncStats): Promise<void> {
    if (!this.session) return;

    try {
      // Create KnowledgeItem node
      await this.session.run(`
        CREATE (k:KnowledgeItem {
          id: $id,
          name: $name,
          shortSummary: $shortSummary,
          fullDescription: $fullDescription,
          type: $type,
          topicCategory: $topicCategory,
          sourceUrl: $sourceUrl,
          functionality: $functionality,
          creatorAuthor: $creatorAuthor,
          organizationPublisher: $organizationPublisher,
          rating: $rating,
          isFavorite: $isFavorite,
          dateAdded: $dateAdded,
          url: $url,
          category: $category,
          subCategory: $subCategory,
          description: $description,
          company: $company,
          status: $status
        })
      `, {
        id: item.id,
        name: item.name,
        shortSummary: item.shortSummary,
        fullDescription: item.fullDescription,
        type: item.type,
        topicCategory: item.topicCategory,
        sourceUrl: item.sourceUrl,
        functionality: item.functionality,
        creatorAuthor: item.creatorAuthor,
        organizationPublisher: item.organizationPublisher,
        rating: item.rating,
        isFavorite: item.isFavorite,
        dateAdded: item.dateAdded?.toISOString(),
        url: item.url,
        category: item.category,
        subCategory: item.subCategory,
        description: item.description,
        company: item.company,
        status: item.status
      });

      stats.nodesCreated++;

      // Create Category node and relationship
      if (item.topicCategory) {
        await this.session.run(`
          MERGE (c:Category {name: $categoryName})
          SET c.dimension = 'topic'
          WITH c
          MATCH (k:KnowledgeItem {id: $itemId})
          MERGE (k)-[:BELONGS_TO]->(c)
        `, {
          categoryName: item.topicCategory,
          itemId: item.id
        });
        stats.categoriesCreated++;
        stats.relationshipsCreated++;
      }

      // Create Company node and relationship
      if (item.organizationPublisher) {
        await this.session.run(`
          MERGE (co:Company {name: $companyName})
          WITH co
          MATCH (k:KnowledgeItem {id: $itemId})
          MERGE (k)-[:PUBLISHED_BY]->(co)
        `, {
          companyName: item.organizationPublisher,
          itemId: item.id
        });
        stats.companiesCreated++;
        stats.relationshipsCreated++;
      }

      // Create Tag nodes and relationships
      if (item.tags && item.tags.length > 0) {
        for (const tag of item.tags) {
          await this.session.run(`
            MERGE (t:Tag {name: $tagName})
            WITH t
            MATCH (k:KnowledgeItem {id: $itemId})
            MERGE (k)-[:TAGGED_WITH]->(t)
          `, {
            tagName: tag,
            itemId: item.id
          });
          stats.tagsCreated++;
          stats.relationshipsCreated++;
        }
      }

      // Create hierarchy relationships from parent_nodes
      if (item.parentNodes && Array.isArray(item.parentNodes)) {
        for (const node of item.parentNodes) {
          if (node.path && node.path.length > 0) {
            // Create hierarchy path
            let previousCategory = null;
            for (let i = 0; i < node.path.length; i++) {
              const categoryName = node.path[i];
              
              await this.session.run(`
                MERGE (c:Category {name: $categoryName})
                SET c.dimension = $dimension, c.level = $level
              `, {
                categoryName,
                dimension: node.dimension,
                level: i
              });

              if (previousCategory) {
                await this.session.run(`
                  MATCH (parent:Category {name: $parentName})
                  MATCH (child:Category {name: $childName})
                  MERGE (parent)-[:PARENT_OF]->(child)
                `, {
                  parentName: previousCategory,
                  childName: categoryName
                });
                stats.relationshipsCreated++;
              }

              previousCategory = categoryName;
            }

            // Connect item to leaf category
            await this.session.run(`
              MATCH (k:KnowledgeItem {id: $itemId})
              MATCH (c:Category {name: $categoryName})
              MERGE (k)-[:BELONGS_TO {confidence: $confidence}]->(c)
            `, {
              itemId: item.id,
              categoryName: node.path[node.path.length - 1],
              confidence: node.confidence
            });
            stats.relationshipsCreated++;
          }
        }
      }

    } catch (error) {
      throw new Error(`Failed to sync item ${item.id}: ${error.message}`);
    }
  }

  /**
   * Sync relationships between knowledge items
   */
  private async syncRelationships(stats: Neo4jSyncStats): Promise<void> {
    if (!this.session) return;

    try {
      const relationships = await db.select().from(knowledgeItemRelationshipsV2);
      console.log(`🔗 Syncing ${relationships.length} relationships`);

      for (const rel of relationships) {
        await this.session.run(`
          MATCH (source:KnowledgeItem {id: $sourceId})
          MATCH (target:KnowledgeItem {id: $targetId})
          MERGE (source)-[r:RELATED_TO {
            type: $relationshipType,
            strength: $strength,
            confidence: $confidence,
            bidirectional: $bidirectional,
            context: $context,
            autoGenerated: $autoGenerated
          }]->(target)
        `, {
          sourceId: rel.sourceId,
          targetId: rel.targetId,
          relationshipType: rel.relationshipType,
          strength: rel.strength,
          confidence: rel.confidence,
          bidirectional: rel.bidirectional,
          context: rel.context,
          autoGenerated: rel.autoGenerated
        });

        stats.relationshipsCreated++;
      }
    } catch (error) {
      console.error('❌ Failed to sync relationships:', error);
    }
  }

  /**
   * Create category hierarchy in Neo4j
   */
  private async createCategoryHierarchy(stats: Neo4jSyncStats): Promise<void> {
    if (!this.session) return;

    try {
      // Create main category hierarchy
      const hierarchyData = [
        { parent: null, child: 'AI Tools', dimension: 'topic', level: 0 },
        { parent: 'AI Tools', child: 'Language Models', dimension: 'topic', level: 1 },
        { parent: 'AI Tools', child: 'Computer Vision', dimension: 'topic', level: 1 },
        { parent: 'AI Tools', child: 'Code Generation', dimension: 'topic', level: 1 },
        { parent: null, child: 'SaaS', dimension: 'topic', level: 0 },
        { parent: 'SaaS', child: 'Productivity', dimension: 'topic', level: 1 },
        { parent: 'SaaS', child: 'Analytics', dimension: 'topic', level: 1 },
        { parent: null, child: 'Development', dimension: 'topic', level: 0 },
        { parent: 'Development', child: 'Frontend', dimension: 'topic', level: 1 },
        { parent: 'Development', child: 'Backend', dimension: 'topic', level: 1 },
        { parent: 'Development', child: 'DevOps', dimension: 'topic', level: 1 }
      ];

      for (const item of hierarchyData) {
        await this.session.run(`
          MERGE (c:Category {name: $childName})
          SET c.dimension = $dimension, c.level = $level
        `, {
          childName: item.child,
          dimension: item.dimension,
          level: item.level
        });

        if (item.parent) {
          await this.session.run(`
            MATCH (parent:Category {name: $parentName})
            MATCH (child:Category {name: $childName})
            MERGE (parent)-[:PARENT_OF]->(child)
          `, {
            parentName: item.parent,
            childName: item.child
          });
          stats.relationshipsCreated++;
        }
      }

      console.log('✅ Category hierarchy created');
    } catch (error) {
      console.error('❌ Failed to create category hierarchy:', error);
    }
  }

  /**
   * Query Neo4j for knowledge items
   */
  async queryKnowledgeItems(query: string, params: any = {}): Promise<any[]> {
    if (!this.session) {
      throw new Error('Neo4j connection not available');
    }

    try {
      const result = await this.session.run(query, params);
      return result.records.map(record => record.toObject());
    } catch (error) {
      console.error('❌ Neo4j query failed:', error);
      throw error;
    }
  }

  /**
   * Find related items using graph traversal
   */
  async findRelatedItems(itemId: number, maxDepth: number = 2): Promise<any[]> {
    if (!this.session) {
      throw new Error('Neo4j connection not available');
    }

    try {
      const result = await this.session.run(`
        MATCH (source:KnowledgeItem {id: $itemId})
        MATCH (source)-[r:RELATED_TO|BELONGS_TO|TAGGED_WITH*1..$maxDepth]-(related:KnowledgeItem)
        WHERE related.id <> $itemId
        RETURN DISTINCT related.id as id, related.name as name, related.type as type, 
               related.topicCategory as category, related.rating as rating,
               length(r) as distance
        ORDER BY distance, related.rating DESC
        LIMIT 20
      `, { itemId, maxDepth });

      return result.records.map(record => record.toObject());
    } catch (error) {
      console.error('❌ Failed to find related items:', error);
      throw error;
    }
  }

  /**
   * Get category statistics
   */
  async getCategoryStats(): Promise<any[]> {
    if (!this.session) {
      throw new Error('Neo4j connection not available');
    }

    try {
      const result = await this.session.run(`
        MATCH (c:Category)<-[:BELONGS_TO]-(k:KnowledgeItem)
        RETURN c.name as category, count(k) as itemCount, 
               avg(k.rating) as avgRating, c.dimension as dimension
        ORDER BY itemCount DESC
      `);

      return result.records.map(record => record.toObject());
    } catch (error) {
      console.error('❌ Failed to get category stats:', error);
      throw error;
    }
  }

  /**
   * Get company statistics
   */
  async getCompanyStats(): Promise<any[]> {
    if (!this.session) {
      throw new Error('Neo4j connection not available');
    }

    try {
      const result = await this.session.run(`
        MATCH (co:Company)<-[:PUBLISHED_BY]-(k:KnowledgeItem)
        RETURN co.name as company, count(k) as itemCount, 
               avg(k.rating) as avgRating
        ORDER BY itemCount DESC
        LIMIT 20
      `);

      return result.records.map(record => record.toObject());
    } catch (error) {
      console.error('❌ Failed to get company stats:', error);
      throw error;
    }
  }

  /**
   * Find knowledge gaps using graph analysis
   */
  async findKnowledgeGaps(): Promise<any[]> {
    if (!this.session) {
      throw new Error('Neo4j connection not available');
    }

    try {
      const result = await this.session.run(`
        MATCH (c:Category)
        OPTIONAL MATCH (c)<-[:BELONGS_TO]-(k:KnowledgeItem)
        WITH c, count(k) as itemCount
        WHERE itemCount < 5
        RETURN c.name as category, itemCount, c.dimension as dimension
        ORDER BY itemCount
      `);

      return result.records.map(record => record.toObject());
    } catch (error) {
      console.error('❌ Failed to find knowledge gaps:', error);
      throw error;
    }
  }

  /**
   * Sync a single item (for real-time updates)
   */
  async syncSingleItem(item: KnowledgeItemV2): Promise<void> {
    if (!this.session) {
      console.warn('⚠️ Neo4j not available - skipping item sync');
      return;
    }

    const stats: Neo4jSyncStats = {
      nodesCreated: 0,
      relationshipsCreated: 0,
      categoriesCreated: 0,
      companiesCreated: 0,
      tagsCreated: 0,
      errors: []
    };

    try {
      // Delete existing item and relationships
      await this.session.run(`
        MATCH (k:KnowledgeItem {id: $itemId})
        DETACH DELETE k
      `, { itemId: item.id });

      // Sync the updated item
      await this.syncItem(item, stats);
      console.log(`✅ Item ${item.id} synced to Neo4j`);
    } catch (error) {
      console.error(`❌ Failed to sync item ${item.id} to Neo4j:`, error);
    }
  }

  /**
   * Check if Neo4j is available
   */
  isAvailable(): boolean {
    return this.healthCheck && this.session !== null;
  }

  /**
   * Close the Neo4j session
   */
  async close(): Promise<void> {
    if (this.session) {
      await this.session.close();
      this.session = null;
    }
  }
}

export const neo4jSyncService = new Neo4jSyncService();