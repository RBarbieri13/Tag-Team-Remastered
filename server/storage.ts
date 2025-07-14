import { users, type User, type InsertUser, knowledgeItems, type KnowledgeItem, type InsertKnowledgeItem, youtubeVideos, type YoutubeVideo, type InsertYoutubeVideo, knowledgeItemRelationships, type KnowledgeItemRelationship, type InsertKnowledgeItemRelationship } from "@shared/schema";
import { eq, ilike, or, desc, sql } from "drizzle-orm";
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
  
  // Hierarchical operations using existing table
  getKnowledgeItemsByParent(parentId: number | null): Promise<KnowledgeItem[]>;
  getKnowledgeItemDescendants(hierarchyPath: string): Promise<KnowledgeItem[]>;
  moveKnowledgeItem(id: number, newParentId: number | null): Promise<KnowledgeItem | undefined>;
  
  // Knowledge Item Relationships
  createKnowledgeItemRelationship(relationship: InsertKnowledgeItemRelationship): Promise<KnowledgeItemRelationship>;
  getKnowledgeItemRelationships(itemId: number): Promise<KnowledgeItemRelationship[]>;
  deleteKnowledgeItemRelationship(id: number): Promise<boolean>;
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
  
  // Hierarchical operations using existing table
  async getKnowledgeItemsByParent(parentId: number | null): Promise<KnowledgeItem[]> {
    return await db
      .select()
      .from(knowledgeItems)
      .where(parentId ? eq(knowledgeItems.parentId, parentId) : eq(knowledgeItems.parentId, null))
      .orderBy(knowledgeItems.sortOrder);
  }
  
  async getKnowledgeItemDescendants(hierarchyPath: string): Promise<KnowledgeItem[]> {
    return await db
      .select()
      .from(knowledgeItems)
      .where(ilike(knowledgeItems.hierarchyPath, `${hierarchyPath}%`))
      .orderBy(knowledgeItems.hierarchyPath);
  }
  
  async moveKnowledgeItem(id: number, newParentId: number | null): Promise<KnowledgeItem | undefined> {
    // Calculate new hierarchy path
    let newHierarchyPath = 'root';
    if (newParentId) {
      const parent = await this.getKnowledgeItem(newParentId);
      if (parent && parent.hierarchyPath) {
        newHierarchyPath = `${parent.hierarchyPath}.${id}`;
      }
    }
    
    const [updated] = await db
      .update(knowledgeItems)
      .set({ 
        parentId: newParentId,
        hierarchyPath: newHierarchyPath,
        lastModified: new Date(),
        version: sql`${knowledgeItems.version} + 1`
      })
      .where(eq(knowledgeItems.id, id))
      .returning();
    return updated || undefined;
  }
  
  // Knowledge Item Relationships
  async createKnowledgeItemRelationship(relationship: InsertKnowledgeItemRelationship): Promise<KnowledgeItemRelationship> {
    const [created] = await db
      .insert(knowledgeItemRelationships)
      .values(relationship)
      .returning();
    return created;
  }
  
  async getKnowledgeItemRelationships(itemId: number): Promise<KnowledgeItemRelationship[]> {
    return await db
      .select()
      .from(knowledgeItemRelationships)
      .where(
        or(
          eq(knowledgeItemRelationships.sourceId, itemId),
          eq(knowledgeItemRelationships.targetId, itemId)
        )
      );
  }
  
  async deleteKnowledgeItemRelationship(id: number): Promise<boolean> {
    const result = await db
      .delete(knowledgeItemRelationships)
      .where(eq(knowledgeItemRelationships.id, id))
      .returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();