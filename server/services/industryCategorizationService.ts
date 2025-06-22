import OpenAI from "openai";
import type { KnowledgeItem } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface IndustryCategory {
  id: string;
  name: string;
  description: string;
  parent?: string;
  level: number;
  keywords: string[];
  urlPatterns: string[];
  confidence: number;
}

// Hierarchical industry categories based on phpkb.com structure
export const INDUSTRY_HIERARCHY: IndustryCategory[] = [
  // SaaS Industry
  {
    id: 'saas',
    name: 'SaaS',
    description: 'Software as a Service platforms and tools',
    level: 0,
    keywords: ['saas', 'software as a service', 'cloud platform', 'subscription', 'web app'],
    urlPatterns: ['app.', 'dashboard.', '.com/app', '/platform', '/dashboard'],
    confidence: 0.9
  },
  {
    id: 'saas-getting-started',
    name: 'Getting Started',
    description: 'Initial setup and onboarding guides',
    parent: 'saas',
    level: 1,
    keywords: ['getting started', 'setup', 'onboarding', 'installation', 'quick start'],
    urlPatterns: ['/docs/getting-started', '/setup', '/onboarding'],
    confidence: 0.85
  },
  {
    id: 'saas-features',
    name: 'Product Features',
    description: 'Core product functionality and features',
    parent: 'saas',
    level: 1,
    keywords: ['features', 'functionality', 'capabilities', 'dashboard', 'automation'],
    urlPatterns: ['/features', '/docs/features', '/help/features'],
    confidence: 0.85
  },

  // AI Tools Industry
  {
    id: 'ai-tools',
    name: 'AI Tools',
    description: 'Artificial Intelligence and Machine Learning tools',
    level: 0,
    keywords: ['ai', 'artificial intelligence', 'machine learning', 'ml', 'neural network', 'gpt', 'llm'],
    urlPatterns: ['openai.com', 'anthropic.com', 'huggingface.co', '/ai/', '/ml/'],
    confidence: 0.95
  },
  {
    id: 'ai-ml-platforms',
    name: 'ML Platforms',
    description: 'Machine learning development platforms',
    parent: 'ai-tools',
    level: 1,
    keywords: ['ml platform', 'machine learning platform', 'model training', 'tensorflow', 'pytorch'],
    urlPatterns: ['tensorflow.org', 'pytorch.org', '/platform', '/ml-platform'],
    confidence: 0.9
  },
  {
    id: 'ai-automation',
    name: 'AI Automation',
    description: 'AI-powered automation tools',
    parent: 'ai-tools',
    level: 1,
    keywords: ['ai automation', 'workflow automation', 'ai workflow', 'automated', 'bot'],
    urlPatterns: ['/automation', '/workflow', '/bot'],
    confidence: 0.9
  },

  // Development Industry
  {
    id: 'development',
    name: 'Development',
    description: 'Software development tools and resources',
    level: 0,
    keywords: ['development', 'developer', 'coding', 'programming', 'software', 'code'],
    urlPatterns: ['github.com', 'gitlab.com', 'stackoverflow.com', '/dev/', '/docs/'],
    confidence: 0.9
  },
  {
    id: 'dev-frameworks',
    name: 'Frameworks',
    description: 'Development frameworks and libraries',
    parent: 'development',
    level: 1,
    keywords: ['framework', 'library', 'react', 'vue', 'angular', 'node', 'express'],
    urlPatterns: ['reactjs.org', 'vuejs.org', 'angular.io', 'nodejs.org'],
    confidence: 0.9
  },
  {
    id: 'dev-tools',
    name: 'Development Tools',
    description: 'Development utilities and tools',
    parent: 'development',
    level: 1,
    keywords: ['dev tools', 'ide', 'editor', 'compiler', 'debugger', 'testing'],
    urlPatterns: ['/tools', '/ide', '/editor'],
    confidence: 0.85
  },

  // Programming Industry
  {
    id: 'programming',
    name: 'Programming',
    description: 'Programming languages and concepts',
    level: 0,
    keywords: ['programming', 'coding', 'language', 'tutorial', 'learn', 'course'],
    urlPatterns: ['/tutorial', '/learn', '/course', '/programming'],
    confidence: 0.85
  },
  {
    id: 'prog-languages',
    name: 'Languages',
    description: 'Programming languages and syntax',
    parent: 'programming',
    level: 1,
    keywords: ['javascript', 'python', 'java', 'c++', 'go', 'rust', 'typescript'],
    urlPatterns: ['/javascript', '/python', '/java', '/golang'],
    confidence: 0.9
  },
  {
    id: 'prog-tutorials',
    name: 'Tutorials',
    description: 'Programming tutorials and guides',
    parent: 'programming',
    level: 1,
    keywords: ['tutorial', 'guide', 'how-to', 'learn', 'course', 'lesson'],
    urlPatterns: ['/tutorial', '/guide', '/how-to', '/learn'],
    confidence: 0.85
  },

  // Education Industry
  {
    id: 'education',
    name: 'Education',
    description: 'Educational platforms and resources',
    level: 0,
    keywords: ['education', 'learning', 'course', 'student', 'teacher', 'school'],
    urlPatterns: ['/education', '/learn', '/course', '/student'],
    confidence: 0.8
  },

  // Healthcare Industry
  {
    id: 'healthcare',
    name: 'Healthcare',
    description: 'Healthcare technology and systems',
    level: 0,
    keywords: ['healthcare', 'medical', 'health', 'patient', 'clinical', 'hospital'],
    urlPatterns: ['/health', '/medical', '/patient', '/clinical'],
    confidence: 0.8
  },

  // IT Consulting Industry
  {
    id: 'it-consulting',
    name: 'IT & Consulting',
    description: 'IT services and consulting solutions',
    level: 0,
    keywords: ['consulting', 'enterprise', 'business', 'service', 'solution', 'client'],
    urlPatterns: ['/consulting', '/enterprise', '/business', '/services'],
    confidence: 0.75
  },

  // E-commerce Industry
  {
    id: 'ecommerce',
    name: 'E-commerce',
    description: 'E-commerce platforms and solutions',
    level: 0,
    keywords: ['ecommerce', 'e-commerce', 'shop', 'store', 'retail', 'payment', 'cart'],
    urlPatterns: ['/shop', '/store', '/cart', '/payment', '/checkout'],
    confidence: 0.8
  },

  // Uncategorized
  {
    id: 'uncategorized',
    name: 'Uncategorized',
    description: 'Items that need manual categorization',
    level: 0,
    keywords: [],
    urlPatterns: [],
    confidence: 0.1
  }
];

export interface CategorizationResult {
  categoryId: string;
  categoryName: string;
  subcategoryId?: string;
  subcategoryName?: string;
  confidence: number;
  reasoning: string;
  suggestedTags: string[];
}

/**
 * Categorize a knowledge item using AI-powered analysis
 */
export async function categorizeKnowledgeItemAdvanced(item: KnowledgeItem): Promise<CategorizationResult> {
  try {
    const itemContext = `
      Name: ${item.name || 'Untitled'}
      URL: ${item.url || 'No URL'}
      Description: ${item.description || 'No description'}
      Current Category: ${item.category || 'None'}
      Tags: ${item.tags?.join(', ') || 'No tags'}
    `;

    const categoriesContext = INDUSTRY_HIERARCHY
      .filter(cat => cat.level === 0)
      .map(cat => `${cat.id}: ${cat.name} - ${cat.description}`)
      .join('\n');

    const prompt = `
      Analyze this knowledge base item and categorize it using the industry-standard hierarchy:

      ITEM TO CATEGORIZE:
      ${itemContext}

      AVAILABLE CATEGORIES:
      ${categoriesContext}

      Based on the item's content, URL patterns, and context, determine:
      1. The most appropriate main category
      2. A subcategory if applicable
      3. Your confidence level (0-1)
      4. Brief reasoning for your choice
      5. 3-5 relevant tags

      Respond with JSON in this exact format:
      {
        "categoryId": "category-id",
        "categoryName": "Category Name",
        "subcategoryId": "subcategory-id-or-null",
        "subcategoryName": "Subcategory Name or null",
        "confidence": 0.85,
        "reasoning": "Brief explanation of categorization logic",
        "suggestedTags": ["tag1", "tag2", "tag3"]
      }
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert knowledge management system that categorizes content using industry-standard hierarchical structures. Always respond with valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    // Validate and ensure proper structure
    return {
      categoryId: result.categoryId || 'uncategorized',
      categoryName: result.categoryName || 'Uncategorized',
      subcategoryId: result.subcategoryId || undefined,
      subcategoryName: result.subcategoryName || undefined,
      confidence: Math.max(0.1, Math.min(1.0, result.confidence || 0.5)),
      reasoning: result.reasoning || 'AI categorization',
      suggestedTags: Array.isArray(result.suggestedTags) ? result.suggestedTags.slice(0, 5) : []
    };

  } catch (error) {
    console.error('AI categorization failed:', error);
    return fallbackCategorization(item);
  }
}

/**
 * Rule-based categorization fallback
 */
function fallbackCategorization(item: KnowledgeItem): CategorizationResult {
  const searchText = `${item.name || ''} ${item.url || ''} ${item.description || ''} ${item.category || ''} ${item.tags?.join(' ') || ''}`.toLowerCase();

  for (const category of INDUSTRY_HIERARCHY) {
    if (category.level === 0) {
      // Check keywords
      const keywordMatch = category.keywords.some(keyword => 
        searchText.includes(keyword.toLowerCase())
      );
      
      // Check URL patterns
      const urlMatch = category.urlPatterns.some(pattern => 
        item.url?.toLowerCase().includes(pattern.toLowerCase())
      );

      if (keywordMatch || urlMatch) {
        return {
          categoryId: category.id,
          categoryName: category.name,
          confidence: category.confidence * 0.7, // Lower confidence for rule-based
          reasoning: `Matched ${keywordMatch ? 'keywords' : 'URL patterns'} for ${category.name}`,
          suggestedTags: category.keywords.slice(0, 3)
        };
      }
    }
  }

  return {
    categoryId: 'uncategorized',
    categoryName: 'Uncategorized',
    confidence: 0.1,
    reasoning: 'No matching patterns found',
    suggestedTags: []
  };
}

/**
 * Batch categorize multiple items
 */
export async function batchCategorizeItems(items: KnowledgeItem[]): Promise<Map<number, CategorizationResult>> {
  const results = new Map<number, CategorizationResult>();
  
  // Process in batches to avoid rate limits
  const batchSize = 5;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchPromises = batch.map(async (item) => {
      const result = await categorizeKnowledgeItemAdvanced(item);
      return { itemId: item.id, result };
    });
    
    const batchResults = await Promise.allSettled(batchPromises);
    batchResults.forEach((settledResult) => {
      if (settledResult.status === 'fulfilled') {
        results.set(settledResult.value.itemId, settledResult.value.result);
      }
    });
    
    // Small delay between batches
    if (i + batchSize < items.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return results;
}

/**
 * Get category hierarchy for a given category
 */
export function getCategoryHierarchy(categoryId: string): IndustryCategory[] {
  const hierarchy: IndustryCategory[] = [];
  
  let currentCategory = INDUSTRY_HIERARCHY.find(cat => cat.id === categoryId);
  while (currentCategory) {
    hierarchy.unshift(currentCategory);
    currentCategory = currentCategory.parent ? 
      INDUSTRY_HIERARCHY.find(cat => cat.id === currentCategory!.parent) : 
      undefined;
  }
  
  return hierarchy;
}

/**
 * Get all subcategories for a parent category
 */
export function getSubcategories(parentId: string): IndustryCategory[] {
  return INDUSTRY_HIERARCHY.filter(cat => cat.parent === parentId);
}