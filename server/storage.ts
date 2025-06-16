import { users, type User, type InsertUser, knowledgeItems, type KnowledgeItem, type InsertKnowledgeItem, youtubeVideos, type YoutubeVideo, type InsertYoutubeVideo, aiToolsCollection, type AiTool } from "@shared/schema";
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
  
  // AI Tools Collection
  getAllAiTools(): Promise<AiTool[]>;
  getAiToolsByFolder(folder: string): Promise<AiTool[]>;
  searchAiTools(query: string): Promise<AiTool[]>;
  getAiToolsStats(): Promise<{ total: number; folders: string[]; tags: string[] }>;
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

  async getAllAiTools(): Promise<AiTool[]> {
    const tools = await db.select().from(aiToolsCollection).orderBy(desc(aiToolsCollection.created));
    return tools;
  }

  async getAiToolsByFolder(folder: string): Promise<AiTool[]> {
    const tools = await db.select().from(aiToolsCollection)
      .where(eq(aiToolsCollection.folder, folder))
      .orderBy(desc(aiToolsCollection.created));
    return tools;
  }

  async searchAiTools(query: string): Promise<AiTool[]> {
    const tools = await db.select().from(aiToolsCollection)
      .where(
        or(
          ilike(aiToolsCollection.title, `%${query}%`),
          ilike(aiToolsCollection.excerpt, `%${query}%`),
          ilike(aiToolsCollection.note, `%${query}%`)
        )
      )
      .orderBy(desc(aiToolsCollection.created));
    return tools;
  }

  async getAiToolsStats(): Promise<{ total: number; folders: string[]; tags: string[] }> {
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(aiToolsCollection);
    const total = totalResult[0]?.count || 0;

    const foldersResult = await db.select({ folder: aiToolsCollection.folder })
      .from(aiToolsCollection)
      .groupBy(aiToolsCollection.folder);
    const folders = foldersResult.map(r => r.folder).filter(f => f);

    const tagsResult = await db.select({ tags: aiToolsCollection.tags })
      .from(aiToolsCollection)
      .where(sql`${aiToolsCollection.tags} IS NOT NULL`);
    
    const allTags = new Set<string>();
    tagsResult.forEach(r => {
      if (r.tags) {
        r.tags.forEach(tag => allTags.add(tag));
      }
    });

    return {
      total,
      folders: folders.sort(),
      tags: Array.from(allTags).sort()
    };
  }
}

export const storage = new DatabaseStorage();