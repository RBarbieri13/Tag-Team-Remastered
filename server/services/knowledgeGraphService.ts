import { getSession } from '../neo4j';
import type { KnowledgeItem } from "@shared/schema";

export interface GraphNode {
  id: string;
  type: 'KnowledgeItem' | 'Category' | 'Company' | 'Tag' | 'ToolFunction';
  properties: Record<string, any>;
}

export interface GraphRelationship {
  type: 'IS_A' | 'HAS_SUBCATEGORY' | 'CREATED_BY' | 'HAS_TAG' | 'PERFORMS_FUNCTION' | 'SIMILAR_TO';
  from: string;
  to: string;
  properties?: Record<string, any>;
}

/**
 * Updates the Neo4j graph with knowledge item data
 * This creates nodes and relationships based on AI categorization output
 */
export async function updateKnowledgeGraph(pgId: number, aiOutput: any): Promise<void> {
  const session = getSession();
  
  try {
    const { category, subCategory, company, tags, name, url, description } = aiOutput;
    
    // Create the knowledge item node and its relationships in one transaction
    await session.run(`
      // Create or update the main knowledge item using its PostgreSQL ID
      MERGE (item:KnowledgeItem { pgId: $pgId })
      SET item.name = $name,
          item.url = $url,
          item.description = $description,
          item.updatedAt = datetime()

      // Create and link category hierarchy
      WITH item
      MERGE (cat:Category { name: $category })
      MERGE (item)-[:IS_A]->(cat)

      // Create subcategory if it exists and link it
      WITH item, cat
      FOREACH (subCat IN CASE WHEN $subCategory IS NOT NULL THEN [$subCategory] ELSE [] END |
        MERGE (sub:Category { name: subCat })
        MERGE (item)-[:IS_A]->(sub)
        MERGE (sub)-[:HAS_SUBCATEGORY]->(cat)
      )

      // Create and link company
      WITH item
      FOREACH (comp IN CASE WHEN $company IS NOT NULL THEN [$company] ELSE [] END |
        MERGE (company:Company { name: comp })
        MERGE (item)-[:CREATED_BY]->(company)
      )

      // Create and link tags
      WITH item
      UNWIND $tags as tagName
      MERGE (tag:Tag { name: tagName })
      MERGE (item)-[:HAS_TAG]->(tag)
    `, {
      pgId,
      name: name || 'Untitled',
      url: url || '',
      description: description || '',
      category: category || 'Uncategorized',
      subCategory: subCategory || null,
      company: company || null,
      tags: tags || []
    });

    console.log(`Updated knowledge graph for item ${pgId}`);
  } catch (error) {
    console.error('Error updating knowledge graph:', error);
    throw error;
  } finally {
    await session.close();
  }
}

/**
 * Creates semantic relationships between knowledge items
 * This finds similar items based on categories, tags, and content
 */
export async function createSemanticRelationships(pgId: number): Promise<void> {
  const session = getSession();
  
  try {
    // Find similar items based on shared categories and tags
    await session.run(`
      MATCH (item:KnowledgeItem { pgId: $pgId })
      MATCH (item)-[:IS_A]->(cat:Category)<-[:IS_A]-(similar:KnowledgeItem)
      WHERE similar.pgId <> $pgId
      
      // Count shared relationships
      WITH item, similar, count(cat) as sharedCategories
      
      // Also count shared tags
      OPTIONAL MATCH (item)-[:HAS_TAG]->(tag:Tag)<-[:HAS_TAG]-(similar)
      WITH item, similar, sharedCategories, count(tag) as sharedTags
      
      // Create similarity relationship if enough commonality
      WHERE sharedCategories >= 1 OR sharedTags >= 2
      MERGE (item)-[r:SIMILAR_TO]-(similar)
      SET r.sharedCategories = sharedCategories,
          r.sharedTags = sharedTags,
          r.strength = (sharedCategories * 2 + sharedTags) / 5.0
    `, { pgId });

    console.log(`Created semantic relationships for item ${pgId}`);
  } catch (error) {
    console.error('Error creating semantic relationships:', error);
    // Don't throw here as this is not critical
  } finally {
    await session.close();
  }
}

/**
 * Retrieves the knowledge graph data for a specific item
 */
export async function getKnowledgeItemGraph(pgId: number): Promise<{ nodes: GraphNode[]; relationships: GraphRelationship[] }> {
  const session = getSession();
  
  try {
    const result = await session.run(`
      MATCH (item:KnowledgeItem { pgId: $pgId })
      OPTIONAL MATCH (item)-[r1]-(connected)
      OPTIONAL MATCH (connected)-[r2]-(secondLevel)
      WHERE distance(item, secondLevel) <= 2
      
      WITH item, connected, secondLevel, r1, r2
      RETURN item, connected, secondLevel, r1, r2
    `, { pgId });

    const nodes = new Map<string, GraphNode>();
    const relationships: GraphRelationship[] = [];

    result.records.forEach(record => {
      // Process nodes
      [record.get('item'), record.get('connected'), record.get('secondLevel')].forEach(node => {
        if (node) {
          const nodeId = node.identity.toString();
          if (!nodes.has(nodeId)) {
            nodes.set(nodeId, {
              id: nodeId,
              type: node.labels[0] as any,
              properties: node.properties
            });
          }
        }
      });

      // Process relationships
      [record.get('r1'), record.get('r2')].forEach(rel => {
        if (rel) {
          relationships.push({
            type: rel.type as any,
            from: rel.start.toString(),
            to: rel.end.toString(),
            properties: rel.properties
          });
        }
      });
    });

    return {
      nodes: Array.from(nodes.values()),
      relationships
    };
  } catch (error) {
    console.error('Error retrieving knowledge item graph:', error);
    throw error;
  } finally {
    await session.close();
  }
}

/**
 * Gets statistics about the knowledge graph
 */
export async function getGraphStats(): Promise<{
  totalNodes: number;
  totalRelationships: number;
  nodeTypes: Record<string, number>;
  relationshipTypes: Record<string, number>;
}> {
  const session = getSession();
  
  try {
    const nodeResult = await session.run(`
      MATCH (n)
      RETURN labels(n)[0] as nodeType, count(n) as count
    `);

    const relResult = await session.run(`
      MATCH ()-[r]->()
      RETURN type(r) as relType, count(r) as count
    `);

    const nodeTypes: Record<string, number> = {};
    let totalNodes = 0;
    
    nodeResult.records.forEach(record => {
      const type = record.get('nodeType');
      const count = record.get('count').toNumber();
      nodeTypes[type] = count;
      totalNodes += count;
    });

    const relationshipTypes: Record<string, number> = {};
    let totalRelationships = 0;
    
    relResult.records.forEach(record => {
      const type = record.get('relType');
      const count = record.get('count').toNumber();
      relationshipTypes[type] = count;
      totalRelationships += count;
    });

    return {
      totalNodes,
      totalRelationships,
      nodeTypes,
      relationshipTypes
    };
  } catch (error) {
    console.error('Error getting graph stats:', error);
    throw error;
  } finally {
    await session.close();
  }
}

/**
 * Removes a knowledge item from the graph
 */
export async function removeFromGraph(pgId: number): Promise<void> {
  const session = getSession();
  
  try {
    await session.run(`
      MATCH (item:KnowledgeItem { pgId: $pgId })
      DETACH DELETE item
    `, { pgId });

    console.log(`Removed item ${pgId} from knowledge graph`);
  } catch (error) {
    console.error('Error removing from graph:', error);
    throw error;
  } finally {
    await session.close();
  }
}