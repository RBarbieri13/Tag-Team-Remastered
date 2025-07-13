import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar, real } from "drizzle-orm/pg-core";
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
  summary: text("summary"), // Short summary phrase for natural column fitting
  company: text("company"),
  status: text("status").default("Active").notNull(),
  favorite: boolean("favorite").default(false).notNull(),
  rating: integer("rating").default(0).notNull(), // 5-star rating system
  embedding: jsonb("embedding").$type<number[]>(),
  processingStatus: text("processing_status").default("pending"),
  importSource: text("import_source"), // Track import source (e.g., "bookmark_import")
  originalAddDate: timestamp("original_add_date"), // Original bookmark date
  outline: jsonb("outline"), // AI-generated hierarchical outline
  processed: boolean("processed").default(false).notNull(),
  extractedText: text("extracted_text") // Content parsing results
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

// AI News Aggregation Tables
export const newsSources = pgTable("news_sources", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull().unique(),
  type: text("type").notNull(), // 'rss', 'website', 'newsletter', 'api'
  status: text("status").default("active").notNull(), // 'active', 'blocked', 'private', 'error'
  description: text("description"),
  lastUpdate: timestamp("last_update"),
  articlesCount: integer("articles_count").default(0),
  extractionMethod: text("extraction_method"), // 'rss', 'scraper', 'email', 'api'
  config: jsonb("config").$type<{
    rssUrl?: string;
    emailAddress?: string;
    apiKey?: string;
    selectors?: {
      title?: string;
      content?: string;
      date?: string;
    };
    headers?: Record<string, string>;
    antiBot?: {
      useProxy: boolean;
      userAgent: string;
      delay: number;
    };
  }>(),
  isSubscriptionOnly: boolean("is_subscription_only").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const newsCategories = pgTable("news_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  color: text("color").default("#3B82F6"),
});

export const newsTags = pgTable("news_tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
});

export const newsArticles = pgTable("news_articles", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => newsSources.id).notNull(),
  categoryId: integer("category_id").references(() => newsCategories.id),
  title: text("title").notNull(),
  url: text("url").notNull(),
  content: text("content"),
  summary: text("summary"),
  fullSummary: text("full_summary"),
  publishedAt: timestamp("published_at").notNull(),
  scrapedAt: timestamp("scraped_at").defaultNow().notNull(),
  impactScore: integer("impact_score").default(0), // 0-10 score
  status: text("status").default("active").notNull(), // 'active', 'duplicate', 'archived'
  sentiment: text("sentiment"), // 'positive', 'negative', 'neutral'
  readingTime: integer("reading_time"), // estimated minutes
  embedding: jsonb("embedding").$type<number[]>(),
  metadata: jsonb("metadata").$type<{
    author?: string;
    wordCount?: number;
    language?: string;
    contentType?: string;
  }>(),
});

export const newsArticleTags = pgTable("news_article_tags", {
  id: serial("id").primaryKey(),
  articleId: integer("article_id").references(() => newsArticles.id).notNull(),
  tagId: integer("tag_id").references(() => newsTags.id).notNull(),
});

export const newsletterSubscriptions = pgTable("newsletter_subscriptions", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => newsSources.id).notNull(),
  email: text("email").notNull(),
  status: text("status").default("active").notNull(), // 'active', 'pending', 'unsubscribed', 'failed'
  subscribedAt: timestamp("subscribed_at").defaultNow().notNull(),
  lastEmailReceived: timestamp("last_email_received"),
  webhookUrl: text("webhook_url"),
  config: jsonb("config").$type<{
    forwardingRules?: string[];
    parseInstructions?: string;
  }>(),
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

// News system schemas
export const insertNewsSourceSchema = createInsertSchema(newsSources).pick({
  name: true,
  url: true,
  type: true,
  description: true,
  extractionMethod: true,
  config: true,
  isSubscriptionOnly: true,
});

export const insertNewsArticleSchema = createInsertSchema(newsArticles).pick({
  sourceId: true,
  categoryId: true,
  title: true,
  url: true,
  content: true,
  summary: true,
  fullSummary: true,
  publishedAt: true,
  impactScore: true,
  sentiment: true,
  metadata: true,
});

export const insertNewsCategorySchema = createInsertSchema(newsCategories).pick({
  name: true,
  description: true,
  color: true,
});

export const insertNewsTagSchema = createInsertSchema(newsTags).pick({
  name: true,
  description: true,
});

export const insertNewsletterSubscriptionSchema = createInsertSchema(newsletterSubscriptions).pick({
  sourceId: true,
  email: true,
  webhookUrl: true,
  config: true,
});

// News system types
export type InsertNewsSource = z.infer<typeof insertNewsSourceSchema>;
export type NewsSource = typeof newsSources.$inferSelect;

export type InsertNewsArticle = z.infer<typeof insertNewsArticleSchema>;
export type NewsArticle = typeof newsArticles.$inferSelect;

export type InsertNewsCategory = z.infer<typeof insertNewsCategorySchema>;
export type NewsCategory = typeof newsCategories.$inferSelect;

export type InsertNewsTag = z.infer<typeof insertNewsTagSchema>;
export type NewsTag = typeof newsTags.$inferSelect;

export type InsertNewsletterSubscription = z.infer<typeof insertNewsletterSubscriptionSchema>;
export type NewsletterSubscription = typeof newsletterSubscriptions.$inferSelect;

// API request schemas for news system
export const addNewsSourceRequestSchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
  type: z.enum(['rss', 'website', 'newsletter', 'api']),
  description: z.string().optional(),
  extractionMethod: z.enum(['rss', 'scraper', 'email', 'api']).optional(),
  isSubscriptionOnly: z.boolean().default(false),
  config: z.object({
    rssUrl: z.string().url().optional(),
    emailAddress: z.string().email().optional(),
    apiKey: z.string().optional(),
    selectors: z.object({
      title: z.string().optional(),
      content: z.string().optional(),
      date: z.string().optional(),
    }).optional(),
    headers: z.record(z.string()).optional(),
    antiBot: z.object({
      useProxy: z.boolean().default(false),
      userAgent: z.string().optional(),
      delay: z.number().default(2000),
    }).optional(),
  }).optional(),
});

export const searchNewsRequestSchema = z.object({
  query: z.string().optional(),
  sourceId: z.number().optional(),
  categoryId: z.number().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  minImpactScore: z.number().min(0).max(10).optional(),
  sentiment: z.enum(['positive', 'negative', 'neutral']).optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
});

export type AddNewsSourceRequest = z.infer<typeof addNewsSourceRequestSchema>;
export type SearchNewsRequest = z.infer<typeof searchNewsRequestSchema>;

// Trending Dashboard Tables
export const trendingTools = pgTable("trending_tools", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 100 }).notNull(),
  website: varchar("website", { length: 255 }).notNull(),
  githubUrl: varchar("github_url", { length: 255 }),
  trendingScore: integer("trending_score").notNull().default(0),
  growthRate: real("growth_rate").notNull().default(0),
  monthlyVisits: integer("monthly_visits").default(0),
  githubStars: integer("github_stars").default(0),
  sentiment: real("sentiment").default(0),
  funding: varchar("funding", { length: 255 }),
  teamSize: integer("team_size"),
  useCases: text("use_cases").array(),
  metrics: jsonb("metrics").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  lastUpdated: timestamp("last_updated").defaultNow()
});

export const trendingMetrics = pgTable("trending_metrics", {
  id: serial("id").primaryKey(),
  toolId: integer("tool_id").notNull().references(() => trendingTools.id),
  metricType: varchar("metric_type", { length: 50 }).notNull(),
  value: real("value").notNull(),
  previousValue: real("previous_value"),
  source: varchar("source", { length: 100 }).notNull(),
  recordedAt: timestamp("recorded_at").defaultNow()
});

export const trendingCategories = pgTable("trending_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  color: varchar("color", { length: 7 }).default("#3B82F6"),
  createdAt: timestamp("created_at").defaultNow()
});

// Trending Dashboard Schema Types
export const insertTrendingToolSchema = createInsertSchema(trendingTools).pick({
  name: true,
  description: true,
  category: true,
  website: true,
  githubUrl: true,
  trendingScore: true,
  growthRate: true,
  monthlyVisits: true,
  githubStars: true,
  sentiment: true,
  funding: true,
  teamSize: true,
  useCases: true,
  metrics: true
});

export type InsertTrendingTool = z.infer<typeof insertTrendingToolSchema>;
export type TrendingTool = typeof trendingTools.$inferSelect;
export type TrendingMetric = typeof trendingMetrics.$inferSelect;
export type TrendingCategory = typeof trendingCategories.$inferSelect;

// Hierarchical Knowledge Management Tables
export const hierarchicalKnowledgeItems = pgTable("hierarchical_knowledge_items", {
  id: serial("id").primaryKey(),
  url: text("url").notNull().unique(),
  name: text("name"),
  description: text("description"),
  
  // Hierarchical structure fields
  parentId: integer("parent_id").references(() => hierarchicalKnowledgeItems.id),
  pathIds: text("path_ids").array(), // e.g., ["1", "5", "12"] for breadcrumb navigation
  level: integer("level").default(0), // 0 = root, 1 = child, 2 = grandchild, etc.
  sortOrder: integer("sort_order").default(0), // for custom ordering within a level
  
  // Original fields maintained for compatibility
  category: text("category"),
  subCategory: text("sub_category"),
  tags: text("tags").array(),
  company: text("company"),
  
  // Enhanced metadata
  nodeType: text("node_type").default("item"), // "folder", "item", "reference", "category"
  isContainer: boolean("is_container").default(false), // can this hold other items?
  
  // Status and user interaction
  status: text("status").default("Active"),
  favorite: boolean("favorite").default(false),
  rating: integer("rating").default(0),
  
  // System fields
  dateAdded: timestamp("date_added").defaultNow(),
  dateModified: timestamp("date_modified").defaultNow(),
  createdBy: integer("created_by"), // future user reference
  
  // Vector search capability
  embedding: text("embedding"), // JSON string of number array
});

// Hierarchical relationships table for complex many-to-many relationships
export const hierarchicalRelationships = pgTable("hierarchical_relationships", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => hierarchicalKnowledgeItems.id),
  targetId: integer("target_id").references(() => hierarchicalKnowledgeItems.id),
  relationshipType: text("relationship_type"), // "parent", "reference", "similar", "prerequisite"
  strength: integer("strength").default(1), // 1-5 for relationship strength
  createdAt: timestamp("created_at").defaultNow(),
});

// Hierarchical schema types
export const insertHierarchicalKnowledgeItemSchema = createInsertSchema(hierarchicalKnowledgeItems).pick({
  url: true,
  name: true,
  description: true,
  parentId: true,
  pathIds: true,
  level: true,
  sortOrder: true,
  category: true,
  subCategory: true,
  tags: true,
  company: true,
  nodeType: true,
  isContainer: true,
  status: true,
  favorite: true,
  rating: true,
  embedding: true,
});

export const insertHierarchicalRelationshipSchema = createInsertSchema(hierarchicalRelationships).pick({
  sourceId: true,
  targetId: true,
  relationshipType: true,
  strength: true,
});

export type InsertHierarchicalKnowledgeItem = z.infer<typeof insertHierarchicalKnowledgeItemSchema>;
export type HierarchicalKnowledgeItem = typeof hierarchicalKnowledgeItems.$inferSelect;
export type InsertHierarchicalRelationship = z.infer<typeof insertHierarchicalRelationshipSchema>;
export type HierarchicalRelationship = typeof hierarchicalRelationships.$inferSelect;
