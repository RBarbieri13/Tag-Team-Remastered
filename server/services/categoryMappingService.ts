import type { KnowledgeItem } from "@shared/schema";

export interface CategoryMapping {
  name: string;
  keywords: string[];
  urlPatterns: string[];
  subCategories: string[];
  priority: number;
}

export const AI_CATEGORIES: CategoryMapping[] = [
  {
    name: "AI Chatbots & Conversational AI",
    keywords: ["chatgpt", "claude", "gemini", "perplexity", "chatbot", "conversation", "chat"],
    urlPatterns: ["openai.com", "anthropic.com", "perplexity.ai", "character.ai"],
    subCategories: ["General Chat", "Specialized Bots", "Character AI"],
    priority: 10
  },
  {
    name: "AI Code Generation & Development", 
    keywords: ["copilot", "cursor", "codeium", "github", "coding", "programming", "development"],
    urlPatterns: ["github.com/features/copilot", "cursor.sh", "codeium.com"],
    subCategories: ["Code Completion", "Pair Programming", "Code Review"],
    priority: 10
  },
  {
    name: "AI Writing & Content Creation",
    keywords: ["copy.ai", "jasper", "writesonic", "writing", "content", "blog", "article"],
    urlPatterns: ["copy.ai", "jasper.ai", "writesonic.com"],
    subCategories: ["Blog Writing", "Marketing Copy", "Technical Writing"],
    priority: 9
  },
  {
    name: "AI Image Generation & Editing",
    keywords: ["dall-e", "midjourney", "stable diffusion", "image", "art", "generation", "photo"],
    urlPatterns: ["midjourney.com", "stability.ai", "dalle.openai.com"],
    subCategories: ["Text-to-Image", "Image Editing", "Art Generation"],
    priority: 9
  },
  {
    name: "AI Voice & Audio Tools",
    keywords: ["voice", "speech", "audio", "tts", "text-to-speech", "voice cloning"],
    urlPatterns: ["fish.audio", "elevenlabs.io", "murf.ai"],
    subCategories: ["Text-to-Speech", "Voice Cloning", "Audio Enhancement"],
    priority: 8
  },
  {
    name: "AI Video Generation & Editing",
    keywords: ["video", "synthesia", "runway", "luma", "generation", "editing"],
    urlPatterns: ["synthesia.io", "runwayml.com", "luma.ai"],
    subCategories: ["Video Generation", "Video Editing", "Animation"],
    priority: 8
  },
  {
    name: "AI Research & Academic Tools",
    keywords: ["research", "paper", "academic", "scholar", "citation", "scientific"],
    urlPatterns: ["scholar.google.com", "arxiv.org", "researchgate.net"],
    subCategories: ["Paper Analysis", "Citation Tools", "Research Assistants"],
    priority: 7
  },
  {
    name: "AI Data Analysis & Visualization",
    keywords: ["data", "analytics", "visualization", "chart", "graph", "analysis"],
    urlPatterns: ["tableau.com", "powerbi.microsoft.com", "looker.com"],
    subCategories: ["Data Analysis", "Visualization", "Business Intelligence"],
    priority: 7
  },
  {
    name: "AI Agents & Automation",
    keywords: ["agent", "automation", "workflow", "zapier", "workflow", "autonomous"],
    urlPatterns: ["zapier.com", "n8n.io", "make.com"],
    subCategories: ["Workflow Automation", "Autonomous Agents", "Task Automation"],
    priority: 9
  },
  {
    name: "AI Training & Education Platforms",
    keywords: ["course", "training", "education", "learn", "tutorial", "certification"],
    urlPatterns: ["coursera.org", "udemy.com", "edx.org"],
    subCategories: ["Online Courses", "Certifications", "Tutorials"],
    priority: 6
  },
  {
    name: "Prompt Engineering & Optimization",
    keywords: ["prompt", "optimization", "engineering", "template", "library"],
    urlPatterns: ["prompthero.com", "promptbase.com"],
    subCategories: ["Prompt Templates", "Optimization Tools", "Prompt Libraries"],
    priority: 8
  },
  {
    name: "Machine Learning Platforms & APIs",
    keywords: ["colab", "hugging face", "model", "ml", "machine learning", "api"],
    urlPatterns: ["colab.research.google.com", "huggingface.co", "kaggle.com"],
    subCategories: ["Model Hosting", "Development Platforms", "APIs"],
    priority: 8
  },
  {
    name: "AI Business & Productivity Tools",
    keywords: ["business", "productivity", "meeting", "transcription", "assistant"],
    urlPatterns: ["otter.ai", "notion.so", "calendly.com"],
    subCategories: ["Meeting Tools", "Productivity Apps", "Business Assistants"],
    priority: 7
  },
  {
    name: "AI Security & Safety Tools",
    keywords: ["security", "safety", "detection", "moderation", "ethical"],
    urlPatterns: ["openai.com/safety", "anthropic.com/safety"],
    subCategories: ["Content Moderation", "Safety Tools", "Ethical AI"],
    priority: 6
  },
  {
    name: "AI Infrastructure & DevOps",
    keywords: ["infrastructure", "deployment", "mlops", "devops", "monitoring"],
    urlPatterns: ["weights-and-biases.com", "mlflow.org"],
    subCategories: ["Model Deployment", "MLOps", "Infrastructure"],
    priority: 7
  }
];

export const GENERAL_CATEGORIES: CategoryMapping[] = [
  {
    name: "Developer Tools & Resources",
    keywords: ["github", "stackoverflow", "developer", "api", "documentation", "code"],
    urlPatterns: ["github.com", "stackoverflow.com", "docs.", "api."],
    subCategories: ["Code Repositories", "Documentation", "APIs", "Development Tools"],
    priority: 8
  },
  {
    name: "Healthcare & Medical Services",
    keywords: ["health", "medical", "doctor", "hospital", "medicine", "healthcare"],
    urlPatterns: [".health", "medical", "doctor", "healthcare"],
    subCategories: ["Medical Services", "Health Information", "Insurance"],
    priority: 7
  },
  {
    name: "Real Estate & Home Services",
    keywords: ["real estate", "property", "home", "house", "rent", "buy"],
    urlPatterns: ["zillow.com", "realtor.com", "redfin.com"],
    subCategories: ["Property Listings", "Home Services", "Real Estate Tools"],
    priority: 6
  },
  {
    name: "Finance & Insurance",
    keywords: ["finance", "bank", "insurance", "investment", "money", "financial"],
    urlPatterns: ["bank", "finance", "insurance", "investment"],
    subCategories: ["Banking", "Investment", "Insurance", "Financial Tools"],
    priority: 7
  },
  {
    name: "News & Media Publications",
    keywords: ["news", "blog", "media", "article", "journalism", "publication"],
    urlPatterns: ["news", "blog", "medium.com", "substack.com"],
    subCategories: ["News Sites", "Blogs", "Publications", "Journalism"],
    priority: 6
  },
  {
    name: "Education & Online Learning",
    keywords: ["education", "learn", "course", "tutorial", "school", "university"],
    urlPatterns: ["edu", "coursera.org", "udemy.com", "khan"],
    subCategories: ["Online Courses", "Educational Resources", "Universities"],
    priority: 7
  },
  {
    name: "Business & Professional Tools",
    keywords: ["business", "professional", "enterprise", "saas", "software"],
    urlPatterns: ["business", "enterprise", "professional"],
    subCategories: ["Business Software", "Professional Services", "Enterprise Tools"],
    priority: 6
  },
  {
    name: "Social Media & Communities",
    keywords: ["social", "community", "reddit", "twitter", "facebook", "discord"],
    urlPatterns: ["reddit.com", "twitter.com", "facebook.com", "discord.com"],
    subCategories: ["Social Networks", "Communities", "Forums"],
    priority: 7
  },
  {
    name: "E-commerce & Shopping",
    keywords: ["shop", "store", "buy", "ecommerce", "marketplace", "retail"],
    urlPatterns: ["amazon.com", "ebay.com", "shop", "store"],
    subCategories: ["Online Stores", "Marketplaces", "Shopping Tools"],
    priority: 6
  },
  {
    name: "Government & Legal Resources",
    keywords: ["government", "legal", "law", "court", "regulation", "policy"],
    urlPatterns: [".gov", "legal", "law", "court"],
    subCategories: ["Government Sites", "Legal Resources", "Regulations"],
    priority: 7
  },
  {
    name: "Entertainment & Gaming",
    keywords: ["game", "entertainment", "movie", "music", "streaming", "gaming"],
    urlPatterns: ["steam", "gaming", "entertainment", "movie"],
    subCategories: ["Gaming", "Streaming", "Entertainment"],
    priority: 6
  },
  {
    name: "Personal Productivity & Organization",
    keywords: ["productivity", "task", "note", "organization", "calendar", "planning"],
    urlPatterns: ["notion.so", "todoist.com", "trello.com"],
    subCategories: ["Task Management", "Note Taking", "Calendar Tools"],
    priority: 7
  },
  {
    name: "Home Automation & IoT",
    keywords: ["smart home", "iot", "automation", "alexa", "google home", "philips hue"],
    urlPatterns: ["smart", "iot", "automation", "home"],
    subCategories: ["Smart Home", "IoT Devices", "Automation"],
    priority: 6
  },
  {
    name: "Research & Reference",
    keywords: ["research", "reference", "wiki", "encyclopedia", "database"],
    urlPatterns: ["wikipedia.org", "reference", "research"],
    subCategories: ["Reference Materials", "Research Databases", "Knowledge Bases"],
    priority: 5
  },
  {
    name: "Miscellaneous & Uncategorized",
    keywords: [],
    urlPatterns: [],
    subCategories: ["General", "Uncategorized"],
    priority: 1
  }
];

export function categorizeItem(item: KnowledgeItem): { category: string; subCategory?: string; confidence: number } {
  const url = item.url.toLowerCase();
  const name = (item.name || '').toLowerCase();
  const description = (item.description || '').toLowerCase();
  const searchText = `${name} ${description} ${url}`;
  
  const allCategories = [...AI_CATEGORIES, ...GENERAL_CATEGORIES];
  let bestMatch = { category: "Miscellaneous & Uncategorized", subCategory: "General" as string | undefined, confidence: 0 };
  
  for (const category of allCategories) {
    let score = 0;
    
    // Check URL patterns (highest weight)
    for (const pattern of category.urlPatterns) {
      if (url.includes(pattern)) {
        score += 5 * category.priority;
      }
    }
    
    // Check keywords (medium weight)
    for (const keyword of category.keywords) {
      if (searchText.includes(keyword)) {
        score += 2 * category.priority;
      }
    }
    
    if (score > bestMatch.confidence) {
      bestMatch = {
        category: category.name,
        subCategory: category.subCategories[0] || undefined,
        confidence: Math.min(score / 100, 1.0)
      };
    }
  }
  
  return bestMatch;
}

export function preserveExistingCategories(items: KnowledgeItem[]): Map<string, { category: string; subCategory?: string }> {
  const categoryMap = new Map();
  
  for (const item of items) {
    if (item.category && item.category !== "AI Tools" && item.category !== "Miscellaneous & Uncategorized") {
      categoryMap.set(item.url, {
        category: item.category,
        subCategory: item.subCategory || undefined
      });
    }
  }
  
  return categoryMap;
}