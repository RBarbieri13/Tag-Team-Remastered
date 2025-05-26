import { knowledgeItems, youtubeVideos, type KnowledgeItem, type InsertKnowledgeItem, type YoutubeVideo, type InsertYoutubeVideo, users, type User, type InsertUser } from "@shared/schema";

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
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private knowledgeItems: Map<number, KnowledgeItem>;
  private youtubeVideos: Map<number, YoutubeVideo>;
  private currentUserId: number;
  private currentKnowledgeItemId: number;
  private currentYoutubeVideoId: number;

  constructor() {
    this.users = new Map();
    this.knowledgeItems = new Map();
    this.youtubeVideos = new Map();
    this.currentUserId = 1;
    this.currentKnowledgeItemId = 1;
    this.currentYoutubeVideoId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createKnowledgeItem(item: InsertKnowledgeItem): Promise<KnowledgeItem> {
    const id = this.currentKnowledgeItemId++;
    const knowledgeItem: KnowledgeItem = {
      id,
      url: item.url,
      name: item.name || null,
      category: item.category || null,
      subCategory: item.subCategory || null,
      dateAdded: new Date(),
      tags: [],
      description: item.description || null,
      company: item.company || null,
      status: item.status || "Active",
      favorite: item.favorite || false,
      embedding: null,
      processingStatus: "pending",
    };
    this.knowledgeItems.set(id, knowledgeItem);
    return knowledgeItem;
  }

  async getKnowledgeItem(id: number): Promise<KnowledgeItem | undefined> {
    return this.knowledgeItems.get(id);
  }

  async getKnowledgeItemByUrl(url: string): Promise<KnowledgeItem | undefined> {
    return Array.from(this.knowledgeItems.values()).find(item => item.url === url);
  }

  async getAllKnowledgeItems(): Promise<KnowledgeItem[]> {
    return Array.from(this.knowledgeItems.values())
      .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime());
  }

  async updateKnowledgeItem(id: number, updates: Partial<InsertKnowledgeItem>): Promise<KnowledgeItem | undefined> {
    const existing = this.knowledgeItems.get(id);
    if (!existing) return undefined;

    const updated: KnowledgeItem = { 
      ...existing, 
      ...updates,
      tags: existing.tags
    };
    this.knowledgeItems.set(id, updated);
    return updated;
  }

  async deleteKnowledgeItem(id: number): Promise<boolean> {
    return this.knowledgeItems.delete(id);
  }

  async searchKnowledgeItems(query: string): Promise<KnowledgeItem[]> {
    const searchQuery = query.toLowerCase();
    return Array.from(this.knowledgeItems.values()).filter(item => 
      item.name?.toLowerCase().includes(searchQuery) ||
      item.description?.toLowerCase().includes(searchQuery) ||
      item.category?.toLowerCase().includes(searchQuery) ||
      item.company?.toLowerCase().includes(searchQuery) ||
      item.tags?.some(tag => tag.toLowerCase().includes(searchQuery))
    );
  }

  async getKnowledgeItemsByCategory(category: string): Promise<KnowledgeItem[]> {
    return Array.from(this.knowledgeItems.values()).filter(item => 
      item.category?.toLowerCase() === category.toLowerCase()
    );
  }

  async getKnowledgeItemsByStatus(status: string): Promise<KnowledgeItem[]> {
    return Array.from(this.knowledgeItems.values()).filter(item => 
      item.status === status
    );
  }

  async getFavoriteKnowledgeItems(): Promise<KnowledgeItem[]> {
    return Array.from(this.knowledgeItems.values()).filter(item => item.favorite);
  }

  async createYoutubeVideo(video: InsertYoutubeVideo): Promise<YoutubeVideo> {
    const id = this.currentYoutubeVideoId++;
    const youtubeVideo: YoutubeVideo = {
      id,
      url: video.url,
      title: video.title || null,
      summary: video.summary || null,
      keywords: Array.isArray(video.keywords) ? video.keywords : null,
      dateAdded: new Date(),
      knowledgeItemId: video.knowledgeItemId || null,
    };
    this.youtubeVideos.set(id, youtubeVideo);
    return youtubeVideo;
  }

  async getYoutubeVideo(id: number): Promise<YoutubeVideo | undefined> {
    return this.youtubeVideos.get(id);
  }

  async getYoutubeVideoByUrl(url: string): Promise<YoutubeVideo | undefined> {
    return Array.from(this.youtubeVideos.values()).find(video => video.url === url);
  }

  async getAllYoutubeVideos(): Promise<YoutubeVideo[]> {
    return Array.from(this.youtubeVideos.values())
      .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime());
  }
}

export const storage = new MemStorage();
