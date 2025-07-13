import { users, type User, type InsertUser, knowledgeItems, type KnowledgeItem, type InsertKnowledgeItem, youtubeVideos, type YoutubeVideo, type InsertYoutubeVideo, hierarchicalKnowledgeItems, type HierarchicalKnowledgeItem, type InsertHierarchicalKnowledgeItem, hierarchicalRelationships, type HierarchicalRelationship, type InsertHierarchicalRelationship } from "@shared/schema";
import { eq, ilike, or, desc } from "drizzle-orm";
import { db } from "./db";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Knowledge Items
  createKnowledgeItem(item: InsertKnowledgeItem): Promise<KnowledgeItem>;
  getKnowledgeItem(id: number): Promise<KnowledgeItem | undefined>;
  getKnowledgeItemByUrl(url: string): Promise<KnowledgeItem | undefined>;
  getAllKnowledgeItems(): Promise<KnowledgeItem[]>;
  updateKnowledgeItem(id: number, updates: Partial<InsertKnowledgeItem>): Promise<KnowledgeItem | undefined>;
  deleteKnowledgeItem(id: number): Promise<boolean>;
  searchKnowledgeItems(query: string): Promise<KnowledgeItem[]>;
  getKnowledgeItemsByCategory(category: string): Promise<KnowledgeItem[]>;
  getKnowledgeItemsByStatus(status: string): Promise<KnowledgeItem[]>;
  getFavoriteKnowledgeItems(): Promise<KnowledgeItem[]>;
  
  // YouTube Videos
  createYoutubeVideo(video: InsertYoutubeVideo): Promise<YoutubeVideo>;
  getYoutubeVideo(id: number): Promise<YoutubeVideo | undefined>;
  getYoutubeVideoByUrl(url: string): Promise<YoutubeVideo | undefined>;
  getAllYoutubeVideos(): Promise<YoutubeVideo[]>;
  
  // Hierarchical Knowledge Items
  createHierarchicalKnowledgeItem(item: InsertHierarchicalKnowledgeItem): Promise<HierarchicalKnowledgeItem>;
  getHierarchicalKnowledgeItem(id: number): Promise<HierarchicalKnowledgeItem | undefined>;
  getAllHierarchicalKnowledgeItems(): Promise<HierarchicalKnowledgeItem[]>;
  getHierarchicalRootItems(): Promise<HierarchicalKnowledgeItem[]>;
  getHierarchicalChildren(parentId: number): Promise<HierarchicalKnowledgeItem[]>;
  updateHierarchicalKnowledgeItem(id: number, updates: Partial<InsertHierarchicalKnowledgeItem>): Promise<HierarchicalKnowledgeItem | undefined>;
  deleteHierarchicalKnowledgeItem(id: number): Promise<boolean>;
  
  // Hierarchical Relationships
  createHierarchicalRelationship(relationship: InsertHierarchicalRelationship): Promise<HierarchicalRelationship>;
  getRelationshipsForItem(itemId: number): Promise<HierarchicalRelationship[]>;
  deleteHierarchicalRelationship(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createKnowledgeItem(item: InsertKnowledgeItem): Promise<KnowledgeItem> {
    const [knowledgeItem] = await db
      .insert(knowledgeItems)
      .values(item)
      .returning();
    return knowledgeItem;
  }

  async getKnowledgeItem(id: number): Promise<KnowledgeItem | undefined> {
    const [item] = await db.select().from(knowledgeItems).where(eq(knowledgeItems.id, id));
    return item || undefined;
  }

  async getKnowledgeItemByUrl(url: string): Promise<KnowledgeItem | undefined> {
    const [item] = await db.select().from(knowledgeItems).where(eq(knowledgeItems.url, url));
    return item || undefined;
  }

  async getAllKnowledgeItems(): Promise<KnowledgeItem[]> {
    return await db.select().from(knowledgeItems).orderBy(desc(knowledgeItems.dateAdded));
  }

  async updateKnowledgeItem(id: number, updates: Partial<InsertKnowledgeItem>): Promise<KnowledgeItem | undefined> {
    const [updated] = await db
      .update(knowledgeItems)
      .set(updates)
      .where(eq(knowledgeItems.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteKnowledgeItem(id: number): Promise<boolean> {
    const result = await db.delete(knowledgeItems).where(eq(knowledgeItems.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async searchKnowledgeItems(query: string): Promise<KnowledgeItem[]> {
    const searchTerm = `%${query}%`;
    return await db
      .select()
      .from(knowledgeItems)
      .where(
        or(
          ilike(knowledgeItems.name, searchTerm),
          ilike(knowledgeItems.description, searchTerm),
          ilike(knowledgeItems.company, searchTerm),
          ilike(knowledgeItems.category, searchTerm)
        )
      )
      .orderBy(desc(knowledgeItems.dateAdded));
  }

  async getKnowledgeItemsByCategory(category: string): Promise<KnowledgeItem[]> {
    return await db
      .select()
      .from(knowledgeItems)
      .where(eq(knowledgeItems.category, category))
      .orderBy(desc(knowledgeItems.dateAdded));
  }

  async getKnowledgeItemsByStatus(status: string): Promise<KnowledgeItem[]> {
    return await db
      .select()
      .from(knowledgeItems)
      .where(eq(knowledgeItems.status, status))
      .orderBy(desc(knowledgeItems.dateAdded));
  }

  async getFavoriteKnowledgeItems(): Promise<KnowledgeItem[]> {
    return await db
      .select()
      .from(knowledgeItems)
      .where(eq(knowledgeItems.favorite, true))
      .orderBy(desc(knowledgeItems.dateAdded));
  }

  async createYoutubeVideo(video: InsertYoutubeVideo): Promise<YoutubeVideo> {
    const [youtubeVideo] = await db
      .insert(youtubeVideos)
      .values(video)
      .returning();
    return youtubeVideo;
  }

  async getYoutubeVideo(id: number): Promise<YoutubeVideo | undefined> {
    const [video] = await db.select().from(youtubeVideos).where(eq(youtubeVideos.id, id));
    return video || undefined;
  }

  async getYoutubeVideoByUrl(url: string): Promise<YoutubeVideo | undefined> {
    const [video] = await db.select().from(youtubeVideos).where(eq(youtubeVideos.url, url));
    return video || undefined;
  }

  async getAllYoutubeVideos(): Promise<YoutubeVideo[]> {
    return await db.select().from(youtubeVideos).orderBy(desc(youtubeVideos.dateAdded));
  }
  
  // Hierarchical Knowledge Items
  async createHierarchicalKnowledgeItem(item: InsertHierarchicalKnowledgeItem): Promise<HierarchicalKnowledgeItem> {
    // Calculate level and pathIds based on parent
    let level = 0;
    let pathIds: string[] = [];
    
    if (item.parentId) {
      const parent = await this.getHierarchicalKnowledgeItem(item.parentId);
      if (parent) {
        level = parent.level + 1;
        pathIds = [...(parent.pathIds || []), parent.id.toString()];
      }
    }
    
    const [created] = await db
      .insert(hierarchicalKnowledgeItems)
      .values({
        ...item,
        level,
        pathIds,
        dateModified: new Date(),
      })
      .returning();
    return created;
  }
  
  async getHierarchicalKnowledgeItem(id: number): Promise<HierarchicalKnowledgeItem | undefined> {
    const [item] = await db
      .select()
      .from(hierarchicalKnowledgeItems)
      .where(eq(hierarchicalKnowledgeItems.id, id));
    return item || undefined;
  }
  
  async getAllHierarchicalKnowledgeItems(): Promise<HierarchicalKnowledgeItem[]> {
    return await db
      .select()
      .from(hierarchicalKnowledgeItems)
      .orderBy(hierarchicalKnowledgeItems.level, hierarchicalKnowledgeItems.sortOrder);
  }
  
  async getHierarchicalRootItems(): Promise<HierarchicalKnowledgeItem[]> {
    return await db
      .select()
      .from(hierarchicalKnowledgeItems)
      .where(eq(hierarchicalKnowledgeItems.parentId, null))
      .orderBy(hierarchicalKnowledgeItems.sortOrder);
  }
  
  async getHierarchicalChildren(parentId: number): Promise<HierarchicalKnowledgeItem[]> {
    return await db
      .select()
      .from(hierarchicalKnowledgeItems)
      .where(eq(hierarchicalKnowledgeItems.parentId, parentId))
      .orderBy(hierarchicalKnowledgeItems.sortOrder);
  }
  
  async updateHierarchicalKnowledgeItem(id: number, updates: Partial<InsertHierarchicalKnowledgeItem>): Promise<HierarchicalKnowledgeItem | undefined> {
    const updateData = { ...updates, dateModified: new Date() };
    
    // If parent is changing, recalculate level and pathIds
    if (updates.parentId !== undefined) {
      let level = 0;
      let pathIds: string[] = [];
      
      if (updates.parentId) {
        const parent = await this.getHierarchicalKnowledgeItem(updates.parentId);
        if (parent) {
          level = parent.level + 1;
          pathIds = [...(parent.pathIds || []), parent.id.toString()];
        }
      }
      
      updateData.level = level;
      updateData.pathIds = pathIds;
    }
    
    const [updated] = await db
      .update(hierarchicalKnowledgeItems)
      .set(updateData)
      .where(eq(hierarchicalKnowledgeItems.id, id))
      .returning();
    return updated || undefined;
  }
  
  async deleteHierarchicalKnowledgeItem(id: number): Promise<boolean> {
    const result = await db
      .delete(hierarchicalKnowledgeItems)
      .where(eq(hierarchicalKnowledgeItems.id, id))
      .returning();
    return result.length > 0;
  }
  
  // Hierarchical Relationships  
  async createHierarchicalRelationship(relationship: InsertHierarchicalRelationship): Promise<HierarchicalRelationship> {
    const [created] = await db
      .insert(hierarchicalRelationships)
      .values(relationship)
      .returning();
    return created;
  }
  
  async getRelationshipsForItem(itemId: number): Promise<HierarchicalRelationship[]> {
    return await db
      .select()
      .from(hierarchicalRelationships)
      .where(
        or(
          eq(hierarchicalRelationships.sourceId, itemId),
          eq(hierarchicalRelationships.targetId, itemId)
        )
      );
  }
  
  async deleteHierarchicalRelationship(id: number): Promise<boolean> {
    const result = await db
      .delete(hierarchicalRelationships)
      .where(eq(hierarchicalRelationships.id, id))
      .returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();