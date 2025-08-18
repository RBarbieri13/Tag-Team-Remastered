import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Rich Knowledge Graph Types
export interface HierarchyCoordinate {
  dimension: 'topic' | 'organization' | 'functional' | 'temporal';
  path: string[]; // e.g., ["AI", "LLMs", "ChatGPT"]
  level: number;
  confidence: number;
}

export interface LinkedEntity {
  name: string;
  type: 'tool' | 'company' | 'person' | 'organization';
  url?: string;
  confidence: number;
}

export type ContentType = 'Implementation' | 'Dataset' | 'Code Repository' | 'Research Paper' | 'Documentation' | 'Technical Guide' | 'article' | 'pdf' | 'tool' | 'tutorial' | 'code' | 'video' | 'podcast' | 'website' | 'document' | 'reference';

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
  extractedText: text("extracted_text"), // Content parsing results
  
  // Hierarchical structure using PostgreSQL ltree
  hierarchyPath: text("hierarchy_path"), // ltree path like 'root.ai_tools.language_models'
  parentId: integer("parent_id").references(() => knowledgeItems.id),
  nodeType: text("node_type").default("item"), // 'folder', 'item', 'reference', 'category'
  isContainer: boolean("is_container").default(false),
  sortOrder: integer("sort_order").default(0),
  
  // Versioning and permissions
  version: integer("version").default(1).notNull(),
  createdBy: integer("created_by"), // future user reference
  hierarchyHash: text("hierarchy_hash"), // for change detection
  
  // New comprehensive fields
  type: text("type"), // article, PDF, tool, tutorial, code snippet, video, podcast
  parentNodes: jsonb("parent_nodes").$type<string[]>().default([]), // hierarchy coordinates
  relatedTopics: jsonb("related_topics").$type<string[]>().default([]),
  creator: text("creator"), // author
  linkedTools: jsonb("linked_tools").$type<string[]>().default([]), // linked tools/companies
  functionality: text("functionality"), // what it does/enables
  notes: text("notes"), // user comments
  attachments: jsonb("attachments").$type<{name: string, url: string, type: string}[]>().default([]),
  fullDescription: text("full_description") // comprehensive description
});

// Enhanced knowledge items table with rich multi-dimensional structure
export const knowledgeItemsV2 = pgTable("knowledge_items_v2", {
  // Identity
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  shortSummary: text("short_summary"),
  fullDescription: text("full_description"),
  type: text("type").notNull(),
  
  // Classification
  topicCategory: text("topic_category"),
  parentNodes: jsonb("parent_nodes").$type<HierarchyCoordinate[]>().default([]),
  tags: text("tags").array().notNull(),
  relatedTopics: integer("related_topics").array().default([]),
  
  // Attribution
  creatorAuthor: text("creator_author"),
  organizationPublisher: text("organization_publisher"),
  sourceUrl: text("source_url"),
  dateAdded: timestamp("date_added").defaultNow(),
  
  // Functional
  functionality: text("functionality"),
  linkedToolsCompanies: jsonb("linked_tools_companies").$type<LinkedEntity[]>().default([]),
  
  // User Interaction
  notesComments: text("notes_comments"),
  rating: integer("rating"),
  isFavorite: boolean("is_favorite").default(false),
  
  // Enhanced user interaction and scoring fields
  relevanceScore: real("relevance_score").default(0.5),
  popularity: real("popularity").default(0.5),
  trendingStatus: text("trending_status").default("stable"),
  aiConfidenceScore: real("ai_confidence_score").default(0.0),
  isActive: boolean("is_active").default(true),
  usageCount: integer("usage_count").default(0),
  lastAccessed: timestamp("last_accessed"),
  
  // Hierarchy Support (enhanced)
  hierarchies: jsonb("hierarchies").$type<Record<string, any>>().default({}),
  primaryHierarchy: text("primary_hierarchy").default("topic"),
  
  // AI Metadata
  autoGeneratedFields: jsonb("auto_generated_fields").$type<Record<string, any>>().default({}),
  fieldConfidenceScores: jsonb("field_confidence_scores").$type<Record<string, number>>().default({}),
  lastAiAnalysis: timestamp("last_ai_analysis"),
  
  // System
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  version: integer("version").default(1),
  
  // Legacy compatibility fields
  url: text("url"),
  category: text("category"),
  subCategory: text("sub_category"),
  description: text("description"),
  company: text("company"),
  status: text("status").default("Active"),
  favorite: boolean("favorite").default(false),
  embedding: jsonb("embedding").$type<number[]>(),
  
  // Hierarchical fields from consolidated system
  parentId: integer("parent_id").references(() => knowledgeItemsV2.id),
  hierarchyPath: text("hierarchy_path"),
  nodeType: text("node_type").default("item"),
  isContainer: boolean("is_container").default(false),
  sortOrder: integer("sort_order").default(0),
  createdBy: integer("created_by"),
  hierarchyHash: text("hierarchy_hash"),
});

// Attachments table for file associations
export const knowledgeAttachments = pgTable("knowledge_attachments", {
  id: serial("id").primaryKey(),
  knowledgeItemId: integer("knowledge_item_id").references(() => knowledgeItemsV2.id, { onDelete: "cascade" }).notNull(),
  fileName: text("file_name").notNull(),
  fileType: text("file_type"),
  fileSize: integer("file_size"),
  storagePath: text("storage_path"),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  metadata: jsonb("metadata").$type<Record<string, any>>().default({}),
});

// Enhanced relationships table with rich metadata
export const knowledgeItemRelationshipsV2 = pgTable("knowledge_item_relationships_v2", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => knowledgeItemsV2.id, { onDelete: "cascade" }).notNull(),
  targetId: integer("target_id").references(() => knowledgeItemsV2.id, { onDelete: "cascade" }).notNull(),
  relationshipType: text("relationship_type").notNull(),
  strength: integer("strength").default(3),
  confidence: real("confidence").default(0.5),
  bidirectional: boolean("bidirectional").default(false),
  context: text("context"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: integer("created_by"),
  autoGenerated: boolean("auto_generated").default(false),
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
export type KnowledgeItem = typeof knowledgeItems.$inferSelect & {
  // Ensure optional new fields are included
  parentNodes?: string[];
  relatedTopics?: string[];
  linkedTools?: string[];
  attachments?: {name: string, url: string, type: string}[];
};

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

// Cross-reference relationships table for many-to-many relationships
export const knowledgeItemRelationships = pgTable("knowledge_item_relationships", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => knowledgeItems.id, { onDelete: "cascade" }),
  targetId: integer("target_id").references(() => knowledgeItems.id, { onDelete: "cascade" }),
  relationshipType: text("relationship_type").notNull(), // "reference", "similar", "prerequisite", "blocks"
  strength: integer("strength").default(1), // 1-5 for relationship strength
  bidirectional: boolean("bidirectional").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: integer("created_by"), // future user reference
});

// Knowledge item relationship types
export const insertKnowledgeItemRelationshipSchema = createInsertSchema(knowledgeItemRelationships).pick({
  sourceId: true,
  targetId: true,
  relationshipType: true,
  strength: true,
  bidirectional: true,
});

export type InsertKnowledgeItemRelationship = z.infer<typeof insertKnowledgeItemRelationshipSchema>;
export type KnowledgeItemRelationship = typeof knowledgeItemRelationships.$inferSelect;

// Rich Knowledge Graph V2 Schema Types
export const insertKnowledgeItemV2Schema = createInsertSchema(knowledgeItemsV2).pick({
  name: true,
  shortSummary: true,
  fullDescription: true,
  type: true,
  topicCategory: true,
  parentNodes: true,
  tags: true,
  relatedTopics: true,
  creatorAuthor: true,
  organizationPublisher: true,
  sourceUrl: true,
  functionality: true,
  linkedToolsCompanies: true,
  notesComments: true,
  rating: true,
  isFavorite: true,
  // Enhanced user interaction and scoring fields
  relevanceScore: true,
  popularity: true,
  trendingStatus: true,
  aiConfidenceScore: true,
  isActive: true,
  usageCount: true,
  lastAccessed: true,
  hierarchies: true,
  primaryHierarchy: true,
  parentId: true,
  hierarchyPath: true,
  nodeType: true,
  isContainer: true,
  sortOrder: true,
  createdBy: true,
  hierarchyHash: true,
  // Legacy compatibility fields
  url: true,
  category: true,
  subCategory: true,
  description: true,
  company: true,
  status: true,
  favorite: true,
  embedding: true,
}).extend({
  tags: z.array(z.string()).min(3, "Minimum 3 tags required"),
  type: z.enum(['article', 'pdf', 'tool', 'tutorial', 'code', 'video', 'podcast', 'website', 'document', 'reference']),
  rating: z.number().min(1).max(5).optional(),
});

export const insertKnowledgeAttachmentSchema = createInsertSchema(knowledgeAttachments).pick({
  knowledgeItemId: true,
  fileName: true,
  fileType: true,
  fileSize: true,
  storagePath: true,
  metadata: true,
});

export const insertKnowledgeItemRelationshipV2Schema = createInsertSchema(knowledgeItemRelationshipsV2).pick({
  sourceId: true,
  targetId: true,
  relationshipType: true,
  strength: true,
  confidence: true,
  bidirectional: true,
  context: true,
  createdBy: true,
  autoGenerated: true,
}).extend({
  strength: z.number().min(1).max(5).optional(),
  confidence: z.number().min(0).max(1).optional(),
});

export type InsertKnowledgeItemV2 = z.infer<typeof insertKnowledgeItemV2Schema>;
export type KnowledgeItemV2 = typeof knowledgeItemsV2.$inferSelect;

export type InsertKnowledgeAttachment = z.infer<typeof insertKnowledgeAttachmentSchema>;
export type KnowledgeAttachment = typeof knowledgeAttachments.$inferSelect;

export type InsertKnowledgeItemRelationshipV2 = z.infer<typeof insertKnowledgeItemRelationshipV2Schema>;
export type KnowledgeItemRelationshipV2 = typeof knowledgeItemRelationshipsV2.$inferSelect;

// Rich Knowledge Graph API Request Schemas
export const addKnowledgeItemV2RequestSchema = z.object({
  name: z.string().min(1, "Name is required"),
  shortSummary: z.string().optional(),
  fullDescription: z.string().optional(),
  type: z.enum(['article', 'pdf', 'tool', 'tutorial', 'code', 'video', 'podcast', 'website', 'document', 'reference']),
  topicCategory: z.string().optional(),
  parentNodes: z.array(z.object({
    dimension: z.enum(['topic', 'organization', 'functional', 'temporal']),
    path: z.array(z.string()),
    level: z.number(),
    confidence: z.number().min(0).max(1),
  })).optional(),
  tags: z.array(z.string()).min(3, "Minimum 3 tags required"),
  relatedTopics: z.array(z.number()).optional(),
  creatorAuthor: z.string().optional(),
  organizationPublisher: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  functionality: z.string().optional(),
  linkedToolsCompanies: z.array(z.object({
    name: z.string(),
    type: z.enum(['tool', 'company', 'person', 'organization']),
    url: z.string().url().optional(),
    confidence: z.number().min(0).max(1),
  })).optional(),
  notesComments: z.string().optional(),
  rating: z.number().min(1).max(5).optional(),
  isFavorite: z.boolean().optional(),
  parentId: z.number().optional(),
  nodeType: z.string().optional(),
  isContainer: z.boolean().optional(),
  sortOrder: z.number().optional(),
  // Legacy compatibility
  url: z.string().optional(),
  category: z.string().optional(),
  subCategory: z.string().optional(),
  description: z.string().optional(),
  company: z.string().optional(),
  status: z.string().optional(),
  favorite: z.boolean().optional(),
});

export type AddKnowledgeItemV2Request = z.infer<typeof addKnowledgeItemV2RequestSchema>;
