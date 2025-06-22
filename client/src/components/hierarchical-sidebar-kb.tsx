import { useState, useMemo } from "react";
import { ChevronRight, FileIcon, Star, ExternalLink, FolderIcon, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { KnowledgeItem } from "@shared/schema";

interface CategoryNode {
  id: string;
  name: string;
  description?: string;
  color: string;
  bgColor: string;
  textColor: string;
  level: number;
  parent?: string;
  children: CategoryNode[];
  items: KnowledgeItem[];
  itemCount: number;
}

// Comprehensive 4-level hierarchy with max 10 items per lowest level
const CATEGORY_HIERARCHY: Omit<CategoryNode, 'children' | 'items' | 'itemCount'>[] = [
  // Level 0: Major Industry Categories
  { id: 'ai-ml', name: 'AI & Machine Learning', color: 'border-l-purple-500', bgColor: 'bg-purple-50', textColor: 'text-purple-700', level: 0 },
  { id: 'development', name: 'Software Development', color: 'border-l-blue-500', bgColor: 'bg-blue-50', textColor: 'text-blue-700', level: 0 },
  { id: 'design-ux', name: 'Design & UX', color: 'border-l-pink-500', bgColor: 'bg-pink-50', textColor: 'text-pink-700', level: 0 },
  { id: 'productivity', name: 'Productivity', color: 'border-l-green-500', bgColor: 'bg-green-50', textColor: 'text-green-700', level: 0 },
  { id: 'business', name: 'Business & Marketing', color: 'border-l-orange-500', bgColor: 'bg-orange-50', textColor: 'text-orange-700', level: 0 },
  { id: 'education', name: 'Education & Learning', color: 'border-l-indigo-500', bgColor: 'bg-indigo-50', textColor: 'text-indigo-700', level: 0 },
  { id: 'media', name: 'Media & Content', color: 'border-l-red-500', bgColor: 'bg-red-50', textColor: 'text-red-700', level: 0 },
  { id: 'finance', name: 'Finance & Analytics', color: 'border-l-teal-500', bgColor: 'bg-teal-50', textColor: 'text-teal-700', level: 0 },

  // Level 1: AI & ML Subcategories
  { id: 'ai-platforms', name: 'AI Platforms', parent: 'ai-ml', color: 'border-l-purple-400', bgColor: 'bg-purple-25', textColor: 'text-purple-600', level: 1 },
  { id: 'ai-automation', name: 'AI Automation', parent: 'ai-ml', color: 'border-l-purple-400', bgColor: 'bg-purple-25', textColor: 'text-purple-600', level: 1 },
  { id: 'ai-text', name: 'Text & Language', parent: 'ai-ml', color: 'border-l-purple-400', bgColor: 'bg-purple-25', textColor: 'text-purple-600', level: 1 },
  { id: 'ai-vision', name: 'Computer Vision', parent: 'ai-ml', color: 'border-l-purple-400', bgColor: 'bg-purple-25', textColor: 'text-purple-600', level: 1 },
  { id: 'ai-audio', name: 'Audio & Voice', parent: 'ai-ml', color: 'border-l-purple-400', bgColor: 'bg-purple-25', textColor: 'text-purple-600', level: 1 },

  // Level 1: Development Subcategories
  { id: 'frontend', name: 'Frontend Development', parent: 'development', color: 'border-l-blue-400', bgColor: 'bg-blue-25', textColor: 'text-blue-600', level: 1 },
  { id: 'backend', name: 'Backend Development', parent: 'development', color: 'border-l-blue-400', bgColor: 'bg-blue-25', textColor: 'text-blue-600', level: 1 },
  { id: 'mobile', name: 'Mobile Development', parent: 'development', color: 'border-l-blue-400', bgColor: 'bg-blue-25', textColor: 'text-blue-600', level: 1 },
  { id: 'devops', name: 'DevOps & Infrastructure', parent: 'development', color: 'border-l-blue-400', bgColor: 'bg-blue-25', textColor: 'text-blue-600', level: 1 },
  { id: 'databases', name: 'Databases', parent: 'development', color: 'border-l-blue-400', bgColor: 'bg-blue-25', textColor: 'text-blue-600', level: 1 },

  // Level 1: Design & UX Subcategories
  { id: 'ui-design', name: 'UI Design', parent: 'design-ux', color: 'border-l-pink-400', bgColor: 'bg-pink-25', textColor: 'text-pink-600', level: 1 },
  { id: 'ux-research', name: 'UX Research', parent: 'design-ux', color: 'border-l-pink-400', bgColor: 'bg-pink-25', textColor: 'text-pink-600', level: 1 },
  { id: 'prototyping', name: 'Prototyping', parent: 'design-ux', color: 'border-l-pink-400', bgColor: 'bg-pink-25', textColor: 'text-pink-600', level: 1 },
  { id: 'graphics', name: 'Graphics & Illustration', parent: 'design-ux', color: 'border-l-pink-400', bgColor: 'bg-pink-25', textColor: 'text-pink-600', level: 1 },

  // Level 1: Productivity Subcategories
  { id: 'task-management', name: 'Task Management', parent: 'productivity', color: 'border-l-green-400', bgColor: 'bg-green-25', textColor: 'text-green-600', level: 1 },
  { id: 'communication', name: 'Communication', parent: 'productivity', color: 'border-l-green-400', bgColor: 'bg-green-25', textColor: 'text-green-600', level: 1 },
  { id: 'automation-tools', name: 'Automation Tools', parent: 'productivity', color: 'border-l-green-400', bgColor: 'bg-green-25', textColor: 'text-green-600', level: 1 },
  { id: 'note-taking', name: 'Note Taking', parent: 'productivity', color: 'border-l-green-400', bgColor: 'bg-green-25', textColor: 'text-green-600', level: 1 },

  // Level 2: AI Platforms Subcategories
  { id: 'openai-tools', name: 'OpenAI Ecosystem', parent: 'ai-platforms', color: 'border-l-purple-300', bgColor: 'bg-purple-25', textColor: 'text-purple-500', level: 2 },
  { id: 'anthropic-tools', name: 'Anthropic Tools', parent: 'ai-platforms', color: 'border-l-purple-300', bgColor: 'bg-purple-25', textColor: 'text-purple-500', level: 2 },
  { id: 'google-ai', name: 'Google AI', parent: 'ai-platforms', color: 'border-l-purple-300', bgColor: 'bg-purple-25', textColor: 'text-purple-500', level: 2 },
  { id: 'huggingface', name: 'Hugging Face', parent: 'ai-platforms', color: 'border-l-purple-300', bgColor: 'bg-purple-25', textColor: 'text-purple-500', level: 2 },

  // Level 2: Frontend Development Subcategories
  { id: 'react-ecosystem', name: 'React Ecosystem', parent: 'frontend', color: 'border-l-blue-300', bgColor: 'bg-blue-25', textColor: 'text-blue-500', level: 2 },
  { id: 'vue-ecosystem', name: 'Vue.js Ecosystem', parent: 'frontend', color: 'border-l-blue-300', bgColor: 'bg-blue-25', textColor: 'text-blue-500', level: 2 },
  { id: 'angular-ecosystem', name: 'Angular Ecosystem', parent: 'frontend', color: 'border-l-blue-300', bgColor: 'bg-blue-25', textColor: 'text-blue-500', level: 2 },
  { id: 'css-frameworks', name: 'CSS Frameworks', parent: 'frontend', color: 'border-l-blue-300', bgColor: 'bg-blue-25', textColor: 'text-blue-500', level: 2 },

  // Level 2: UI Design Subcategories
  { id: 'design-systems', name: 'Design Systems', parent: 'ui-design', color: 'border-l-pink-300', bgColor: 'bg-pink-25', textColor: 'text-pink-500', level: 2 },
  { id: 'icon-libraries', name: 'Icon Libraries', parent: 'ui-design', color: 'border-l-pink-300', bgColor: 'bg-pink-25', textColor: 'text-pink-500', level: 2 },
  { id: 'color-tools', name: 'Color Tools', parent: 'ui-design', color: 'border-l-pink-300', bgColor: 'bg-pink-25', textColor: 'text-pink-500', level: 2 },
  { id: 'typography', name: 'Typography', parent: 'ui-design', color: 'border-l-pink-300', bgColor: 'bg-pink-25', textColor: 'text-pink-500', level: 2 },

  // Level 3: React Ecosystem Subcategories (lowest level - max 10 items each)
  { id: 'react-components', name: 'Component Libraries', parent: 'react-ecosystem', color: 'border-l-blue-200', bgColor: 'bg-blue-25', textColor: 'text-blue-400', level: 3 },
  { id: 'react-state', name: 'State Management', parent: 'react-ecosystem', color: 'border-l-blue-200', bgColor: 'bg-blue-25', textColor: 'text-blue-400', level: 3 },
  { id: 'react-routing', name: 'Routing', parent: 'react-ecosystem', color: 'border-l-blue-200', bgColor: 'bg-blue-25', textColor: 'text-blue-400', level: 3 },
  { id: 'react-testing', name: 'Testing Tools', parent: 'react-ecosystem', color: 'border-l-blue-200', bgColor: 'bg-blue-25', textColor: 'text-blue-400', level: 3 },

  // Level 3: OpenAI Tools Subcategories (lowest level - max 10 items each)
  { id: 'gpt-wrappers', name: 'GPT Wrappers', parent: 'openai-tools', color: 'border-l-purple-200', bgColor: 'bg-purple-25', textColor: 'text-purple-400', level: 3 },
  { id: 'dalle-tools', name: 'DALL-E Tools', parent: 'openai-tools', color: 'border-l-purple-200', bgColor: 'bg-purple-25', textColor: 'text-purple-400', level: 3 },
  { id: 'whisper-tools', name: 'Whisper Tools', parent: 'openai-tools', color: 'border-l-purple-200', bgColor: 'bg-purple-25', textColor: 'text-purple-400', level: 3 },
  { id: 'embeddings-tools', name: 'Embeddings', parent: 'openai-tools', color: 'border-l-purple-200', bgColor: 'bg-purple-25', textColor: 'text-purple-400', level: 3 },

  // Catch-all
  { id: 'uncategorized', name: 'Uncategorized', color: 'border-l-gray-500', bgColor: 'bg-gray-50', textColor: 'text-gray-700', level: 0 },
];

interface HierarchicalSidebarKBProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

export function HierarchicalSidebarKB({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  isLoading = false
}: HierarchicalSidebarKBProps) {
  const [selectedPath, setSelectedPath] = useState<string[]>(['ai-ml']); // Default to AI & ML
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Advanced categorization with 4-level hierarchy
  const categorizeItem = (item: KnowledgeItem): string => {
    const searchText = `${item.name || ''} ${item.url || ''} ${item.description || ''} ${item.category || ''} ${item.tags?.join(' ') || ''}`.toLowerCase();

    // Level 3 categorization (most specific)
    if (searchText.includes('react') || searchText.includes('nextjs') || searchText.includes('mui')) {
      if (searchText.includes('component') || searchText.includes('ui')) return 'react-components';
      if (searchText.includes('redux') || searchText.includes('zustand')) return 'react-state';
      if (searchText.includes('router') || searchText.includes('routing')) return 'react-routing';
      if (searchText.includes('test') || searchText.includes('jest')) return 'react-testing';
      return 'react-ecosystem';
    }

    if (searchText.includes('openai') || searchText.includes('gpt')) {
      if (searchText.includes('dall') || searchText.includes('image')) return 'dalle-tools';
      if (searchText.includes('whisper') || searchText.includes('audio')) return 'whisper-tools';
      if (searchText.includes('embedding') || searchText.includes('vector')) return 'embeddings-tools';
      return 'gpt-wrappers';
    }

    // Level 2 categorization
    if (searchText.includes('ai') || searchText.includes('machine learning') || searchText.includes('ml')) {
      if (searchText.includes('anthropic') || searchText.includes('claude')) return 'anthropic-tools';
      if (searchText.includes('google') || searchText.includes('bard')) return 'google-ai';
      if (searchText.includes('hugging') || searchText.includes('transformers')) return 'huggingface';
      return 'ai-platforms';
    }

    if (searchText.includes('design') || searchText.includes('figma') || searchText.includes('sketch')) {
      if (searchText.includes('icon') || searchText.includes('symbol')) return 'icon-libraries';
      if (searchText.includes('color') || searchText.includes('palette')) return 'color-tools';
      if (searchText.includes('font') || searchText.includes('typography')) return 'typography';
      return 'design-systems';
    }

    if (searchText.includes('frontend') || searchText.includes('css') || searchText.includes('html')) {
      if (searchText.includes('vue') || searchText.includes('nuxt')) return 'vue-ecosystem';
      if (searchText.includes('angular')) return 'angular-ecosystem';
      if (searchText.includes('tailwind') || searchText.includes('bootstrap')) return 'css-frameworks';
      return 'frontend';
    }

    // Level 1 categorization
    if (searchText.includes('development') || searchText.includes('code') || searchText.includes('github')) {
      if (searchText.includes('backend') || searchText.includes('api')) return 'backend';
      if (searchText.includes('mobile') || searchText.includes('ios') || searchText.includes('android')) return 'mobile';
      if (searchText.includes('docker') || searchText.includes('kubernetes') || searchText.includes('aws')) return 'devops';
      if (searchText.includes('database') || searchText.includes('sql') || searchText.includes('mongodb')) return 'databases';
      return 'frontend';
    }

    if (searchText.includes('productivity') || searchText.includes('task') || searchText.includes('workflow')) {
      if (searchText.includes('communication') || searchText.includes('slack') || searchText.includes('discord')) return 'communication';
      if (searchText.includes('automation') || searchText.includes('zapier')) return 'automation-tools';
      if (searchText.includes('note') || searchText.includes('notion') || searchText.includes('obsidian')) return 'note-taking';
      return 'task-management';
    }

    // Level 0 categorization (major categories)
    if (searchText.includes('business') || searchText.includes('marketing') || searchText.includes('sales')) return 'business';
    if (searchText.includes('education') || searchText.includes('learning') || searchText.includes('course')) return 'education';
    if (searchText.includes('media') || searchText.includes('video') || searchText.includes('audio') || searchText.includes('content')) return 'media';
    if (searchText.includes('finance') || searchText.includes('analytics') || searchText.includes('data')) return 'finance';

    return 'uncategorized';
  };

  // Build hierarchical structure
  const hierarchicalCategories = useMemo(() => {
    const categoryMap = new Map<string, CategoryNode>();
    
    // Initialize all categories
    CATEGORY_HIERARCHY.forEach(cat => {
      categoryMap.set(cat.id, {
        ...cat,
        children: [],
        items: [],
        itemCount: 0
      });
    });

    // Build parent-child relationships
    CATEGORY_HIERARCHY.forEach(cat => {
      if (cat.parent) {
        const parent = categoryMap.get(cat.parent);
        const child = categoryMap.get(cat.id);
        if (parent && child) {
          parent.children.push(child);
        }
      }
    });

    // Categorize items and distribute to prevent overcrowding
    items.forEach(item => {
      if (!searchQuery || 
          item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.description?.toLowerCase().includes(searchQuery.toLowerCase())) {
        
        const categoryId = categorizeItem(item);
        const category = categoryMap.get(categoryId);
        
        if (category) {
          // If category is at max capacity (10 items), distribute to parent
          if (category.level === 3 && category.items.length >= 10) {
            const parent = category.parent ? categoryMap.get(category.parent) : null;
            if (parent && parent.items.length < 10) {
              parent.items.push(item);
              parent.itemCount++;
            } else {
              category.items.push(item); // Allow overflow if parent is full
              category.itemCount++;
            }
          } else {
            category.items.push(item);
            category.itemCount++;
          }
          
          // Update parent counts
          let parent = category.parent ? categoryMap.get(category.parent) : null;
          while (parent) {
            parent.itemCount++;
            parent = parent.parent ? categoryMap.get(parent.parent) : null;
          }
        }
      }
    });

    return Array.from(categoryMap.values()).filter(cat => cat.level === 0);
  }, [items, searchQuery]);

  // Get current navigation breadcrumb
  const getBreadcrumb = () => {
    const breadcrumb: CategoryNode[] = [];
    let currentId: string | undefined = selectedPath[selectedPath.length - 1];
    
    while (currentId) {
      const category = findCategoryById(currentId);
      if (category) {
        breadcrumb.unshift(category);
        currentId = category.parent;
      } else {
        break;
      }
    }
    
    return breadcrumb;
  };

  const findCategoryById = (id: string): CategoryNode | null => {
    const search = (categories: CategoryNode[]): CategoryNode | null => {
      for (const cat of categories) {
        if (cat.id === id) return cat;
        const found = search(cat.children);
        if (found) return found;
      }
      return null;
    };
    return search(hierarchicalCategories);
  };

  const getCurrentCategory = (): CategoryNode | null => {
    const currentId = selectedPath[selectedPath.length - 1];
    return currentId ? findCategoryById(currentId) : null;
  };

  const navigateToCategory = (categoryId: string) => {
    const category = findCategoryById(categoryId);
    if (category) {
      const newPath = [];
      let current: CategoryNode | null = category;
      while (current) {
        newPath.unshift(current.id);
        current = current.parent ? findCategoryById(current.parent) : null;
      }
      setSelectedPath(newPath);
    }
  };

  const currentCategory = getCurrentCategory();
  const breadcrumb = getBreadcrumb();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-sm text-gray-500">Loading knowledge base...</div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-200px)] bg-white rounded-lg border">
      {/* Left Sidebar Navigation */}
      <div className="w-80 border-r border-gray-200 flex flex-col">
        {/* Search Header */}
        <div className="p-4 border-b border-gray-200">
          <Input
            placeholder="Search knowledge base..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full"
          />
        </div>

        {/* Navigation Categories */}
        <ScrollArea className="flex-1">
          <div className="p-2">
            {hierarchicalCategories.map(category => (
              <CategoryNavItem
                key={category.id}
                category={category}
                selectedPath={selectedPath}
                onNavigate={navigateToCategory}
                level={0}
              />
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Breadcrumb */}
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2 text-sm">
            {breadcrumb.map((cat, index) => (
              <div key={cat.id} className="flex items-center gap-2">
                <button
                  onClick={() => navigateToCategory(cat.id)}
                  className={`hover:text-blue-600 ${cat.textColor}`}
                >
                  {cat.name}
                </button>
                {index < breadcrumb.length - 1 && (
                  <ChevronRight className="h-3 w-3 text-gray-400" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Category Content */}
        <ScrollArea className="flex-1 p-4">
          {currentCategory ? (
            <CategoryContent
              category={currentCategory}
              onNavigate={navigateToCategory}
              onToggleFavorite={onToggleFavorite}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ) : (
            <div className="text-center py-8">
              <FolderIcon className="h-8 w-8 mx-auto mb-2 text-gray-300" />
              <p className="text-gray-500">Select a category to view items</p>
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}

// Navigation item component with AG Grid row height (32px)
function CategoryNavItem({
  category,
  selectedPath,
  onNavigate,
  level
}: {
  category: CategoryNode;
  selectedPath: string[];
  onNavigate: (id: string) => void;
  level: number;
}) {
  const isSelected = selectedPath[level] === category.id;
  const hasChildren = category.children.length > 0;
  const isExpanded = selectedPath.includes(category.id);

  return (
    <div>
      <div
        className={`
          flex items-center gap-2 px-2 py-1 h-8 rounded cursor-pointer transition-colors
          ${isSelected ? `${category.bgColor} ${category.color} border-l-2` : 'hover:bg-gray-50'}
          ${level > 0 ? `ml-${level * 4}` : ''}
        `}
        onClick={() => onNavigate(category.id)}
        style={{ marginLeft: level * 16 }}
      >
        {hasChildren && (
          <ChevronRight className={`h-3 w-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
        )}
        <FolderIcon className="h-3 w-3 text-gray-500" />
        <span className={`text-xs font-medium truncate ${isSelected ? category.textColor : 'text-gray-700'}`}>
          {category.name}
        </span>
        <Badge variant="outline" className="ml-auto text-xs px-1 py-0 h-4">
          {category.itemCount}
        </Badge>
      </div>
      
      {isExpanded && hasChildren && (
        <div>
          {category.children.map(child => (
            <CategoryNavItem
              key={child.id}
              category={child}
              selectedPath={selectedPath}
              onNavigate={onNavigate}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Category content display
function CategoryContent({
  category,
  onNavigate,
  onToggleFavorite,
  onEdit,
  onDelete
}: {
  category: CategoryNode;
  onNavigate: (id: string) => void;
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <div className="space-y-4">
      {/* Category Header */}
      <div className={`p-4 rounded-lg ${category.bgColor} ${category.color} border-l-4`}>
        <h2 className={`text-lg font-semibold ${category.textColor}`}>{category.name}</h2>
        {category.description && (
          <p className="text-sm text-gray-600 mt-1">{category.description}</p>
        )}
        <div className="flex items-center gap-4 mt-2 text-sm">
          <span className="text-gray-600">{category.itemCount} total items</span>
          <span className="text-gray-600">{category.children.length} subcategories</span>
          <span className="text-gray-600">{category.items.length} direct items</span>
        </div>
      </div>

      {/* Subcategories */}
      {category.children.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">Subcategories</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {category.children.map(subcategory => (
              <Card
                key={subcategory.id}
                className={`cursor-pointer hover:shadow-md transition-shadow ${subcategory.color} border-l-4`}
                onClick={() => onNavigate(subcategory.id)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FolderIcon className="h-4 w-4 text-gray-500" />
                      <span className="text-sm font-medium">{subcategory.name}</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {subcategory.itemCount}
                    </Badge>
                  </div>
                  {subcategory.description && (
                    <p className="text-xs text-gray-500 mt-1 truncate">{subcategory.description}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Direct Items */}
      {category.items.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">Items in {category.name}</h3>
          <div className="space-y-1">
            {category.items.map(item => (
              <div
                key={item.id}
                className="flex items-center gap-3 px-3 py-1 h-8 rounded border hover:bg-gray-50 transition-colors"
              >
                <FileIcon className="h-3 w-3 text-gray-400 flex-shrink-0" />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium truncate">{item.name || 'Untitled'}</span>
                    {item.favorite && <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />}
                    {item.rating && item.rating > 0 && (
                      <span className="text-xs text-gray-400">{'★'.repeat(item.rating)}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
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
        </div>
      )}

      {/* Empty State */}
      {category.children.length === 0 && category.items.length === 0 && (
        <div className="text-center py-8">
          <FolderIcon className="h-8 w-8 mx-auto mb-2 text-gray-300" />
          <p className="text-gray-500 text-sm">No items in this category yet</p>
        </div>
      )}
    </div>
  );
}