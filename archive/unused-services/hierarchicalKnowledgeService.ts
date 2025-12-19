import { eq, and, isNull, sql } from "drizzle-orm";
import { db } from "../db";
import { 
  hierarchicalKnowledgeItems, 
  hierarchicalRelationships,
  type HierarchicalKnowledgeItem,
  type InsertHierarchicalKnowledgeItem,
  type HierarchicalRelationship,
  type InsertHierarchicalRelationship
} from "@shared/schema";

export class HierarchicalKnowledgeService {
  
  // Get all root items (no parent)
  async getRootItems(): Promise<HierarchicalKnowledgeItem[]> {
    return await db
      .select()
      .from(hierarchicalKnowledgeItems)
      .where(isNull(hierarchicalKnowledgeItems.parentId))
      .orderBy(hierarchicalKnowledgeItems.sortOrder);
  }
  
  // Get children of a specific item
  async getChildren(parentId: number): Promise<HierarchicalKnowledgeItem[]> {
    return await db
      .select()
      .from(hierarchicalKnowledgeItems)
      .where(eq(hierarchicalKnowledgeItems.parentId, parentId))
      .orderBy(hierarchicalKnowledgeItems.sortOrder);
  }
  
  // Get full tree structure from root
  async getFullTree(): Promise<HierarchicalKnowledgeItem[]> {
    // Get all items sorted by level, then by sort order
    const allItems = await db
      .select()
      .from(hierarchicalKnowledgeItems)
      .orderBy(hierarchicalKnowledgeItems.level, hierarchicalKnowledgeItems.sortOrder);
    
    return allItems;
  }
  
  // Get item with its full path breadcrumbs
  async getItemWithPath(id: number): Promise<{
    item: HierarchicalKnowledgeItem;
    path: HierarchicalKnowledgeItem[];
  } | null> {
    const item = await db
      .select()
      .from(hierarchicalKnowledgeItems)
      .where(eq(hierarchicalKnowledgeItems.id, id))
      .limit(1);
    
    if (!item[0]) return null;
    
    // Build path from pathIds
    const pathIds = item[0].pathIds || [];
    const path: HierarchicalKnowledgeItem[] = [];
    
    if (pathIds.length > 0) {
      const pathItems = await db
        .select()
        .from(hierarchicalKnowledgeItems)
        .where(sql`${hierarchicalKnowledgeItems.id} = ANY(${pathIds})`);
      
      // Sort by the order in pathIds
      pathItems.sort((a, b) => {
        const aIndex = pathIds.indexOf(a.id.toString());
        const bIndex = pathIds.indexOf(b.id.toString());
        return aIndex - bIndex;
      });
      
      path.push(...pathItems);
    }
    
    return { item: item[0], path };
  }
  
  // Create a new hierarchical item
  async createItem(data: InsertHierarchicalKnowledgeItem): Promise<HierarchicalKnowledgeItem> {
    // Calculate level and pathIds based on parent
    let level = 0;
    let pathIds: string[] = [];
    
    if (data.parentId) {
      const parent = await db
        .select()
        .from(hierarchicalKnowledgeItems)
        .where(eq(hierarchicalKnowledgeItems.id, data.parentId))
        .limit(1);
      
      if (parent[0]) {
        level = parent[0].level + 1;
        pathIds = [...(parent[0].pathIds || []), parent[0].id.toString()];
      }
    }
    
    const [created] = await db
      .insert(hierarchicalKnowledgeItems)
      .values({
        ...data,
        level,
        pathIds,
        dateModified: new Date(),
      })
      .returning();
    
    return created;
  }
  
  // Update an existing item
  async updateItem(id: number, data: Partial<InsertHierarchicalKnowledgeItem>): Promise<HierarchicalKnowledgeItem | null> {
    const updates = { ...data, dateModified: new Date() };
    
    // If parent is changing, recalculate level and pathIds
    if (data.parentId !== undefined) {
      let level = 0;
      let pathIds: string[] = [];
      
      if (data.parentId) {
        const parent = await db
          .select()
          .from(hierarchicalKnowledgeItems)
          .where(eq(hierarchicalKnowledgeItems.id, data.parentId))
          .limit(1);
        
        if (parent[0]) {
          level = parent[0].level + 1;
          pathIds = [...(parent[0].pathIds || []), parent[0].id.toString()];
        }
      }
      
      updates.level = level;
      updates.pathIds = pathIds;
    }
    
    const [updated] = await db
      .update(hierarchicalKnowledgeItems)
      .set(updates)
      .where(eq(hierarchicalKnowledgeItems.id, id))
      .returning();
    
    return updated || null;
  }
  
  // Delete an item and optionally its children
  async deleteItem(id: number, deleteChildren: boolean = false): Promise<boolean> {
    if (deleteChildren) {
      // Get all descendant items
      const descendants = await db
        .select()
        .from(hierarchicalKnowledgeItems)
        .where(sql`${id} = ANY(${hierarchicalKnowledgeItems.pathIds})`);
      
      // Delete all descendants
      for (const descendant of descendants) {
        await db
          .delete(hierarchicalKnowledgeItems)
          .where(eq(hierarchicalKnowledgeItems.id, descendant.id));
      }
    } else {
      // Move children to parent of deleted item
      const item = await db
        .select()
        .from(hierarchicalKnowledgeItems)
        .where(eq(hierarchicalKnowledgeItems.id, id))
        .limit(1);
      
      if (item[0]) {
        await db
          .update(hierarchicalKnowledgeItems)
          .set({ parentId: item[0].parentId })
          .where(eq(hierarchicalKnowledgeItems.parentId, id));
      }
    }
    
    // Delete the item itself
    const result = await db
      .delete(hierarchicalKnowledgeItems)
      .where(eq(hierarchicalKnowledgeItems.id, id))
      .returning();
    
    return result.length > 0;
  }
  
  // Move an item to a new parent
  async moveItem(id: number, newParentId: number | null): Promise<HierarchicalKnowledgeItem | null> {
    return await this.updateItem(id, { parentId: newParentId });
  }
  
  // Create a folder/container item
  async createFolder(name: string, parentId: number | null = null): Promise<HierarchicalKnowledgeItem> {
    return await this.createItem({
      name,
      url: `#folder-${Date.now()}`, // Unique URL for folder
      description: `Folder: ${name}`,
      parentId,
      nodeType: "folder",
      isContainer: true,
      status: "Active",
    });
  }
  
  // Add a relationship between two items
  async createRelationship(data: InsertHierarchicalRelationship): Promise<HierarchicalRelationship> {
    const [created] = await db
      .insert(hierarchicalRelationships)
      .values(data)
      .returning();
    
    return created;
  }
  
  // Get all relationships for an item
  async getRelationships(itemId: number): Promise<{
    outgoing: HierarchicalRelationship[];
    incoming: HierarchicalRelationship[];
  }> {
    const outgoing = await db
      .select()
      .from(hierarchicalRelationships)
      .where(eq(hierarchicalRelationships.sourceId, itemId));
    
    const incoming = await db
      .select()
      .from(hierarchicalRelationships)
      .where(eq(hierarchicalRelationships.targetId, itemId));
    
    return { outgoing, incoming };
  }
  
  // Search within hierarchy
  async searchItems(query: string, parentId?: number): Promise<HierarchicalKnowledgeItem[]> {
    let baseQuery = db
      .select()
      .from(hierarchicalKnowledgeItems)
      .where(
        sql`${hierarchicalKnowledgeItems.name} ILIKE ${`%${query}%`} 
            OR ${hierarchicalKnowledgeItems.description} ILIKE ${`%${query}%`}`
      );
    
    if (parentId !== undefined) {
      baseQuery = baseQuery.where(eq(hierarchicalKnowledgeItems.parentId, parentId));
    }
    
    return await baseQuery.orderBy(hierarchicalKnowledgeItems.level, hierarchicalKnowledgeItems.sortOrder);
  }
  
  // Get item statistics
  async getStats(): Promise<{
    totalItems: number;
    totalFolders: number;
    totalLevels: number;
    itemsByLevel: Record<number, number>;
  }> {
    const allItems = await db.select().from(hierarchicalKnowledgeItems);
    
    const stats = {
      totalItems: allItems.length,
      totalFolders: allItems.filter(item => item.isContainer).length,
      totalLevels: Math.max(...allItems.map(item => item.level)) + 1,
      itemsByLevel: {} as Record<number, number>,
    };
    
    // Count items by level
    allItems.forEach(item => {
      const level = item.level;
      stats.itemsByLevel[level] = (stats.itemsByLevel[level] || 0) + 1;
    });
    
    return stats;
  }
}

// Export singleton instance
export const hierarchicalKnowledgeService = new HierarchicalKnowledgeService();