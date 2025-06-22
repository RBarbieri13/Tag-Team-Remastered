import { useState, useMemo } from "react";
import { ChevronDown, ChevronRight, FolderIcon, FileIcon, Star, ExternalLink, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { KnowledgeItem } from "@shared/schema";

interface HierarchicalCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color: string;
  parent?: string;
  level: number;
  children: HierarchicalCategory[];
  items: KnowledgeItem[];
  isExpanded: boolean;
  itemCount: number;
}

// Industry-specific hierarchical categories based on phpkb.com patterns
const INDUSTRY_CATEGORIES: Omit<HierarchicalCategory, 'children' | 'items' | 'isExpanded' | 'itemCount'>[] = [
  // SaaS
  { id: 'saas', name: 'SaaS', description: 'Software as a Service', color: 'bg-blue-500', level: 0 },
  { id: 'saas-getting-started', name: 'Getting Started', parent: 'saas', color: 'bg-blue-400', level: 1 },
  { id: 'saas-installation', name: 'Installation', parent: 'saas-getting-started', color: 'bg-blue-300', level: 2 },
  { id: 'saas-account-setup', name: 'Account Setup', parent: 'saas-getting-started', color: 'bg-blue-300', level: 2 },
  { id: 'saas-features', name: 'Product Features', parent: 'saas', color: 'bg-blue-400', level: 1 },
  { id: 'saas-dashboards', name: 'Dashboards', parent: 'saas-features', color: 'bg-blue-300', level: 2 },
  { id: 'saas-automation', name: 'Automation', parent: 'saas-features', color: 'bg-blue-300', level: 2 },

  // AI Tools
  { id: 'ai-tools', name: 'AI Tools', description: 'Artificial Intelligence Tools', color: 'bg-purple-500', level: 0 },
  { id: 'ai-ml-platforms', name: 'ML Platforms', parent: 'ai-tools', color: 'bg-purple-400', level: 1 },
  { id: 'ai-automation', name: 'AI Automation', parent: 'ai-tools', color: 'bg-purple-400', level: 1 },
  { id: 'ai-analytics', name: 'AI Analytics', parent: 'ai-tools', color: 'bg-purple-400', level: 1 },

  // Development
  { id: 'development', name: 'Development', description: 'Software Development', color: 'bg-green-500', level: 0 },
  { id: 'dev-frameworks', name: 'Frameworks', parent: 'development', color: 'bg-green-400', level: 1 },
  { id: 'dev-tools', name: 'Development Tools', parent: 'development', color: 'bg-green-400', level: 1 },
  { id: 'dev-documentation', name: 'Documentation', parent: 'development', color: 'bg-green-400', level: 1 },

  // Programming
  { id: 'programming', name: 'Programming', description: 'Programming Languages & Concepts', color: 'bg-indigo-500', level: 0 },
  { id: 'prog-languages', name: 'Languages', parent: 'programming', color: 'bg-indigo-400', level: 1 },
  { id: 'prog-tutorials', name: 'Tutorials', parent: 'programming', color: 'bg-indigo-400', level: 1 },
  { id: 'prog-best-practices', name: 'Best Practices', parent: 'programming', color: 'bg-indigo-400', level: 1 },

  // Education
  { id: 'education', name: 'Education', description: 'Educational Resources', color: 'bg-yellow-500', level: 0 },
  { id: 'edu-student-portal', name: 'Student Portal Guide', parent: 'education', color: 'bg-yellow-400', level: 1 },
  { id: 'edu-course-management', name: 'Course Management', parent: 'education', color: 'bg-yellow-400', level: 1 },

  // Healthcare
  { id: 'healthcare', name: 'Healthcare', description: 'Healthcare Technology', color: 'bg-red-500', level: 0 },
  { id: 'health-patient-onboarding', name: 'Patient Onboarding', parent: 'healthcare', color: 'bg-red-400', level: 1 },
  { id: 'health-billing', name: 'Billing & Insurance', parent: 'healthcare', color: 'bg-red-400', level: 1 },

  // IT & Consulting
  { id: 'it-consulting', name: 'IT & Consulting', description: 'IT Services & Consulting', color: 'bg-teal-500', level: 0 },
  { id: 'it-client-onboarding', name: 'Client Onboarding', parent: 'it-consulting', color: 'bg-teal-400', level: 1 },
  { id: 'it-technical-docs', name: 'Technical Documentation', parent: 'it-consulting', color: 'bg-teal-400', level: 1 },

  // E-commerce
  { id: 'ecommerce', name: 'E-commerce', description: 'E-commerce Solutions', color: 'bg-orange-500', level: 0 },
  { id: 'ecom-order-management', name: 'Order Management', parent: 'ecommerce', color: 'bg-orange-400', level: 1 },
  { id: 'ecom-returns', name: 'Returns & Refunds', parent: 'ecommerce', color: 'bg-orange-400', level: 1 },

  // Uncategorized
  { id: 'uncategorized', name: 'Uncategorized', description: 'Items needing categorization', color: 'bg-gray-500', level: 0 },
];

interface HierarchicalKnowledgeBaseProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

export function HierarchicalKnowledgeBase({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  isLoading = false
}: HierarchicalKnowledgeBaseProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(() => new Set(['ai-tools', 'development', 'programming']));
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Build hierarchical structure
  const hierarchicalCategories = useMemo(() => {
    const categoryMap = new Map<string, HierarchicalCategory>();
    
    // Initialize all categories
    INDUSTRY_CATEGORIES.forEach(cat => {
      categoryMap.set(cat.id, {
        ...cat,
        children: [],
        items: [],
        isExpanded: expandedCategories ? expandedCategories.has(cat.id) : false,
        itemCount: 0
      });
    });

    // Build parent-child relationships
    INDUSTRY_CATEGORIES.forEach(cat => {
      if (cat.parent) {
        const parent = categoryMap.get(cat.parent);
        const child = categoryMap.get(cat.id);
        if (parent && child) {
          parent.children.push(child);
        }
      }
    });

    // Categorize items using intelligent matching
    items.forEach(item => {
      const category = categorizeItem(item);
      const cat = categoryMap.get(category);
      if (cat) {
        cat.items.push(item);
        cat.itemCount++;
        
        // Update parent counts
        let parent = cat.parent ? categoryMap.get(cat.parent) : null;
        while (parent) {
          parent.itemCount++;
          parent = parent.parent ? categoryMap.get(parent.parent) : null;
        }
      }
    });

    // Return root categories
    return Array.from(categoryMap.values()).filter(cat => cat.level === 0);
  }, [items, expandedCategories]);

  // Smart categorization function
  const categorizeItem = (item: KnowledgeItem): string => {
    const name = item.name?.toLowerCase() || '';
    const url = item.url?.toLowerCase() || '';
    const description = item.description?.toLowerCase() || '';
    const category = item.category?.toLowerCase() || '';
    const tags = item.tags?.join(' ').toLowerCase() || '';
    
    const searchText = `${name} ${url} ${description} ${category} ${tags}`;

    // AI Tools patterns
    if (searchText.includes('ai') || searchText.includes('machine learning') || 
        searchText.includes('neural') || searchText.includes('gpt') ||
        searchText.includes('openai') || searchText.includes('artificial intelligence') ||
        url.includes('openai') || url.includes('anthropic') || url.includes('huggingface')) {
      if (searchText.includes('platform') || searchText.includes('ml')) return 'ai-ml-platforms';
      if (searchText.includes('automation') || searchText.includes('workflow')) return 'ai-automation';
      if (searchText.includes('analytics') || searchText.includes('analysis')) return 'ai-analytics';
      return 'ai-tools';
    }

    // Development patterns
    if (searchText.includes('github') || searchText.includes('gitlab') || 
        searchText.includes('code') || searchText.includes('repository') ||
        searchText.includes('programming') || url.includes('github.com')) {
      if (searchText.includes('framework') || searchText.includes('library')) return 'dev-frameworks';
      if (searchText.includes('tool') || searchText.includes('ide')) return 'dev-tools';
      if (searchText.includes('docs') || searchText.includes('documentation')) return 'dev-documentation';
      return 'development';
    }

    // Programming patterns
    if (searchText.includes('tutorial') || searchText.includes('learn') ||
        searchText.includes('javascript') || searchText.includes('python') ||
        searchText.includes('react') || searchText.includes('node')) {
      if (searchText.includes('tutorial') || searchText.includes('course')) return 'prog-tutorials';
      if (searchText.includes('best practice') || searchText.includes('guide')) return 'prog-best-practices';
      if (searchText.includes('language') || searchText.includes('syntax')) return 'prog-languages';
      return 'programming';
    }

    // SaaS patterns
    if (searchText.includes('saas') || searchText.includes('software as a service') ||
        searchText.includes('subscription') || searchText.includes('cloud')) {
      if (searchText.includes('getting started') || searchText.includes('setup')) return 'saas-getting-started';
      if (searchText.includes('features') || searchText.includes('dashboard')) return 'saas-features';
      return 'saas';
    }

    // Education patterns
    if (searchText.includes('education') || searchText.includes('learning') ||
        searchText.includes('course') || searchText.includes('student')) {
      return 'education';
    }

    // Healthcare patterns
    if (searchText.includes('health') || searchText.includes('medical') ||
        searchText.includes('patient') || searchText.includes('clinical')) {
      return 'healthcare';
    }

    // IT Consulting patterns
    if (searchText.includes('consulting') || searchText.includes('enterprise') ||
        searchText.includes('client') || searchText.includes('service')) {
      return 'it-consulting';
    }

    // E-commerce patterns
    if (searchText.includes('ecommerce') || searchText.includes('shop') ||
        searchText.includes('store') || searchText.includes('payment')) {
      return 'ecommerce';
    }

    return 'uncategorized';
  };

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const filteredCategories = useMemo(() => {
    if (!searchQuery && selectedCategory === "all") return hierarchicalCategories;
    
    return hierarchicalCategories.map(category => {
      const filterCategory = (cat: HierarchicalCategory): HierarchicalCategory => {
        const matchesSearch = !searchQuery || 
          cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          cat.items.some(item => 
            item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.description?.toLowerCase().includes(searchQuery.toLowerCase())
          );
        
        const matchesFilter = selectedCategory === "all" || cat.id === selectedCategory;
        
        const filteredChildren = cat.children.map(filterCategory).filter(child => 
          child.items.length > 0 || child.children.length > 0
        );
        
        const filteredItems = cat.items.filter(item => {
          const matchesItemSearch = !searchQuery || 
            item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.description?.toLowerCase().includes(searchQuery.toLowerCase());
          return matchesItemSearch;
        });

        return {
          ...cat,
          children: filteredChildren,
          items: filteredItems,
          itemCount: filteredItems.length + filteredChildren.reduce((sum, child) => sum + child.itemCount, 0)
        };
      };
      
      return filterCategory(category);
    }).filter(cat => cat.items.length > 0 || cat.children.length > 0);
  }, [hierarchicalCategories, searchQuery, selectedCategory]);

  const renderCategoryTree = (categories: HierarchicalCategory[], parentExpanded = true) => {
    return categories.map(category => (
      <div key={category.id} className={`${!parentExpanded ? 'hidden' : ''}`}>
        <div
          className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer hover:bg-gray-50 border-l-4 ${category.color} bg-white mb-1`}
          onClick={() => toggleCategory(category.id)}
        >
          {category.children.length > 0 && (
            <Button variant="ghost" size="sm" className="p-0 h-4 w-4">
              {category.isExpanded ? 
                <ChevronDown className="h-3 w-3" /> : 
                <ChevronRight className="h-3 w-3" />
              }
            </Button>
          )}
          
          <div className="flex items-center gap-2 flex-1">
            <FolderIcon className="h-4 w-4 text-gray-600" />
            <span className="font-medium text-sm">{category.name}</span>
            {category.description && (
              <span className="text-xs text-gray-500">- {category.description}</span>
            )}
            <Badge variant="outline" className="ml-auto text-xs">
              {category.itemCount}
            </Badge>
          </div>
        </div>

        {/* Child categories */}
        <div className="ml-6">
          {renderCategoryTree(category.children, category.isExpanded)}
        </div>

        {/* Items in this category */}
        {category.isExpanded && category.items.length > 0 && (
          <div className="ml-6 space-y-1">
            {category.items.map(item => (
              <div
                key={item.id}
                className="flex items-center gap-2 p-2 rounded-md hover:bg-gray-50 border border-gray-100"
              >
                <FileIcon className="h-3 w-3 text-gray-400" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{item.name || 'Untitled'}</span>
                    {item.favorite && <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />}
                  </div>
                  {item.description && (
                    <p className="text-xs text-gray-500 truncate">{item.description}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    {item.tags && item.tags.length > 0 && (
                      <div className="flex gap-1">
                        {item.tags.slice(0, 3).map((tag, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs px-1 py-0">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <span className="text-xs text-gray-400">
                      {item.rating && `${item.rating}★`}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onToggleFavorite(item.id, !item.favorite)}
                    className="h-6 w-6 p-0"
                  >
                    <Star className={`h-3 w-3 ${item.favorite ? 'fill-yellow-400 text-yellow-400' : 'text-gray-400'}`} />
                  </Button>
                  
                  {item.url && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(item.url, '_blank')}
                      className="h-6 w-6 p-0"
                    >
                      <ExternalLink className="h-3 w-3 text-gray-400" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    ));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-sm text-gray-500">Loading knowledge base...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex flex-col gap-4 p-4 bg-white rounded-lg border">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Hierarchical Knowledge Base</h2>
        </div>
        
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search knowledge base..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {INDUSTRY_CATEGORIES.filter(cat => cat.level === 0).map(category => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Knowledge Base Content */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Knowledge Base Structure ({items.length} items)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {filteredCategories.length > 0 ? (
              renderCategoryTree(filteredCategories)
            ) : (
              <div className="text-center py-8 text-gray-500">
                <FileIcon className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p>No items found matching your criteria</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}