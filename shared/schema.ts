import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const knowledgeItems = pgTable("knowledge_items", {
  id: serial("id").primaryKey(),
  url: text("url").notNull().unique(),
  name: text("name"),
  category: text("category"),
  subCategory: text("sub_category"),
  dateAdded: timestamp("date_added").defaultNow().notNull(),
  lastModified: timestamp("last_modified").defaultNow().notNull(),
  tags: jsonb("tags").$type<string[]>().default([]),
  description: text("description"),
  company: text("company"),
  status: text("status").default("Active").notNull(),
  favorite: boolean("favorite").default(false).notNull(),
  rating: integer("rating").default(0).notNull(), // 5-star rating system
  embedding: jsonb("embedding").$type<number[]>(),
  processingStatus: text("processing_status").default("pending"),
  importSource: text("import_source"), // Track import source (e.g., "bookmark_import")
  originalAddDate: timestamp("original_add_date"), // Original bookmark date
});

export const youtubeVideos = pgTable("youtube_videos", {
  id: serial("id").primaryKey(),
  url: text("url").notNull().unique(),
  title: text("title"),
  summary: text("summary"),
  keywords: jsonb("keywords").$type<string[]>(),
  dateAdded: timestamp("date_added").defaultNow().notNull(),
  knowledgeItemId: integer("knowledge_item_id").references(() => knowledgeItems.id),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertKnowledgeItemSchema = createInsertSchema(knowledgeItems).pick({
  url: true,
  name: true,
  category: true,
  subCategory: true,
  tags: true,
  description: true,
  company: true,
  status: true,
  favorite: true,
});

export const insertYoutubeVideoSchema = createInsertSchema(youtubeVideos).pick({
  url: true,
  title: true,
  summary: true,
  keywords: true,
  knowledgeItemId: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertKnowledgeItem = z.infer<typeof insertKnowledgeItemSchema>;
export type KnowledgeItem = typeof knowledgeItems.$inferSelect;

export type InsertYoutubeVideo = z.infer<typeof insertYoutubeVideoSchema>;
export type YoutubeVideo = typeof youtubeVideos.$inferSelect;

// API request/response types
export const addKnowledgeItemRequestSchema = z.object({
  url: z.string().url(),
  name: z.string().optional(),
  category: z.string().optional(),
  subCategory: z.string().optional(),
  tags: z.array(z.string()).optional(),
  description: z.string().optional(),
  company: z.string().optional(),
});

export const searchKnowledgeRequestSchema = z.object({
  query: z.string(),
  limit: z.number().optional().default(10),
});

export type AddKnowledgeItemRequest = z.infer<typeof addKnowledgeItemRequestSchema>;
export type SearchKnowledgeRequest = z.infer<typeof searchKnowledgeRequestSchema>;
