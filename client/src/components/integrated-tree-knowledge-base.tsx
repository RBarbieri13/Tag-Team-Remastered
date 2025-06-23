import { useState, useMemo, useCallback } from "react";
import { ChevronRight, ChevronDown, MoreVertical, Edit, Trash2, Plus, Move, Eye, EyeOff, Users, Lock, Search, Filter, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { KnowledgeItem } from "@shared/schema";

interface TreeNode {
  id: string;
  name: string;
  level: number;
  parent?: string;
  children: TreeNode[];
  items: KnowledgeItem[];
  isExpanded: boolean;
  visibility: 'Public' | 'Private' | 'Team Only';
  lastUpdated: Date;
  itemCount: number;
  subcategoryCount: number;
  color: string;
}

// Comprehensive categorization system based on actual knowledge items
const CATEGORY_MAPPINGS = {
  // AI & ML Tools
  'ai-platforms': {
    keywords: ['openai', 'gpt', 'chatgpt', 'anthropic', 'claude', 'ai', 'artificial intelligence', 'machine learning', 'ml'],
    urlPatterns: ['openai.com', 'anthropic.com', 'huggingface.co', 'replicate.com', 'runpod.io']
  },
  'ai-automation': {
    keywords: ['automation', 'workflow', 'zapier', 'make', 'n8n', 'pipeline'],
    urlPatterns: ['zapier.com', 'make.com', 'n8n.io', 'pipedream.com']
  },
  'ai-text': {
    keywords: ['text', 'writing', 'content', 'copywriting', 'jasper', 'copy.ai'],
    urlPatterns: ['jasper.ai', 'copy.ai', 'writesonic.com', 'grammarly.com']
  },
  'ai-image': {
    keywords: ['image', 'photo', 'design', 'dalle', 'midjourney', 'stable diffusion'],
    urlPatterns: ['midjourney.com', 'stability.ai', 'leonardo.ai', 'playground.ai']
  },

  // Development Tools
  'frontend-frameworks': {
    keywords: ['react', 'vue', 'angular', 'svelte', 'next.js', 'nuxt', 'frontend'],
    urlPatterns: ['reactjs.org', 'vuejs.org', 'angular.io', 'svelte.dev', 'nextjs.org']
  },
  'backend-tools': {
    keywords: ['node.js', 'express', 'fastapi', 'django', 'rails', 'backend', 'api'],
    urlPatterns: ['nodejs.org', 'expressjs.com', 'fastapi.tiangolo.com', 'djangoproject.com']
  },
  'databases': {
    keywords: ['database', 'sql', 'mongodb', 'postgresql', 'mysql', 'redis', 'supabase'],
    urlPatterns: ['mongodb.com', 'postgresql.org', 'supabase.com', 'planetscale.com']
  },
  'devops-tools': {
    keywords: ['docker', 'kubernetes', 'aws', 'azure', 'gcp', 'devops', 'deployment'],
    urlPatterns: ['docker.com', 'kubernetes.io', 'aws.amazon.com', 'azure.microsoft.com']
  },

  // Design & UX
  'design-tools': {
    keywords: ['figma', 'sketch', 'adobe', 'canva', 'design', 'ui', 'ux'],
    urlPatterns: ['figma.com', 'sketch.com', 'adobe.com', 'canva.com']
  },
  'ui-libraries': {
    keywords: ['component', 'ui library', 'tailwind', 'bootstrap', 'material-ui', 'chakra'],
    urlPatterns: ['tailwindcss.com', 'getbootstrap.com', 'mui.com', 'chakra-ui.com']
  },

  // Business & Productivity
  'saas-tools': {
    keywords: ['saas', 'software', 'platform', 'service', 'business'],
    urlPatterns: ['notion.so', 'airtable.com', 'monday.com', 'asana.com']
  },
  'analytics': {
    keywords: ['analytics', 'tracking', 'google analytics', 'mixpanel', 'amplitude'],
    urlPatterns: ['analytics.google.com', 'mixpanel.com', 'amplitude.com', 'hotjar.com']
  },
  'marketing': {
    keywords: ['marketing', 'email', 'social media', 'seo', 'advertising'],
    urlPatterns: ['mailchimp.com', 'hubspot.com', 'hootsuite.com', 'semrush.com']
  }
};

// Enhanced tree structure with proper distribution
const TREE_CATEGORIES: Omit<TreeNode, 'children' | 'items' | 'isExpanded' | 'itemCount' | 'subcategoryCount'>[] = [
  // Level 0: Major Categories
  { id: 'ai-tools', name: 'AI & Machine Learning', level: 0, visibility: 'Public', lastUpdated: new Date(), color: '#3B82F6' },
  { id: 'development', name: 'Development', level: 0, visibility: 'Public', lastUpdated: new Date(), color: '#10B981' },
  { id: 'design', name: 'Design & UX', level: 0, visibility: 'Public', lastUpdated: new Date(), color: '#F59E0B' },
  { id: 'business', name: 'Business & Productivity', level: 0, visibility: 'Public', lastUpdated: new Date(), color: '#8B5CF6' },
  { id: 'data', name: 'Data & Analytics', level: 0, visibility: 'Public', lastUpdated: new Date(), color: '#EF4444' },
  
  // Level 1: AI Tools Subcategories
  { id: 'ai-platforms', name: 'AI Platforms', parent: 'ai-tools', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#3B82F6' },
  { id: 'ai-automation', name: 'AI Automation', parent: 'ai-tools', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#3B82F6' },
  { id: 'ai-text', name: 'Text & Writing', parent: 'ai-tools', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#3B82F6' },
  { id: 'ai-image', name: 'Image & Visual', parent: 'ai-tools', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#3B82F6' },
  
  // Level 1: Development Subcategories
  { id: 'frontend', name: 'Frontend', parent: 'development', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#10B981' },
  { id: 'backend', name: 'Backend', parent: 'development', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#10B981' },
  { id: 'databases', name: 'Databases', parent: 'development', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#10B981' },
  { id: 'devops', name: 'DevOps & Cloud', parent: 'development', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#10B981' },
  
  // Level 1: Design Subcategories
  { id: 'design-tools', name: 'Design Tools', parent: 'design', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#F59E0B' },
  { id: 'ui-libraries', name: 'UI Libraries', parent: 'design', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#F59E0B' },
  
  // Level 1: Business Subcategories
  { id: 'saas-tools', name: 'SaaS Platforms', parent: 'business', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#8B5CF6' },
  { id: 'marketing', name: 'Marketing Tools', parent: 'business', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#8B5CF6' },
  
  // Level 1: Data Subcategories
  { id: 'analytics', name: 'Analytics Tools', parent: 'data', level: 1, visibility: 'Public', lastUpdated: new Date(), color: '#EF4444' },
  
  // Level 2: More specific categories (auto-created based on data)
  { id: 'frontend-frameworks', name: 'Frontend Frameworks', parent: 'frontend', level: 2, visibility: 'Public', lastUpdated: new Date(), color: '#10B981' },
  { id: 'backend-tools', name: 'Backend Tools', parent: 'backend', level: 2, visibility: 'Public', lastUpdated: new Date(), color: '#10B981' },
  { id: 'devops-tools', name: 'DevOps Tools', parent: 'devops', level: 2, visibility: 'Public', lastUpdated: new Date(), color: '#10B981' },
  
  // Catch-all
  { id: 'uncategorized', name: 'Uncategorized', level: 0, visibility: 'Private', lastUpdated: new Date(), color: '#6B7280' },
];

interface IntegratedTreeKnowledgeBaseProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

export function IntegratedTreeKnowledgeBase({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  isLoading = false
}: IntegratedTreeKnowledgeBaseProps) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['ai-tools', 'development', 'design', 'business']));
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [tableView, setTableView] = useState(true);

  // Smart categorization function with comprehensive mapping
  const categorizeItem = (item: KnowledgeItem): string => {
    const searchText = `${item.name || ''} ${item.url || ''} ${item.description || ''} ${item.category || ''} ${item.tags?.join(' ') || ''}`.toLowerCase();

    // Check each category mapping
    for (const [categoryId, mapping] of Object.entries(CATEGORY_MAPPINGS)) {
      // Check keywords
      if (mapping.keywords.some(keyword => searchText.includes(keyword.toLowerCase()))) {
        return categoryId;
      }
      
      // Check URL patterns
      if (item.url && mapping.urlPatterns.some(pattern => item.url!.toLowerCase().includes(pattern.toLowerCase()))) {
        return categoryId;
      }
    }

    return 'uncategorized';
  };

  // Build tree structure with actual data distribution
  const treeNodes = useMemo(() => {
    const nodeMap = new Map<string, TreeNode>();
    
    // Initialize all categories
    TREE_CATEGORIES.forEach(cat => {
      nodeMap.set(cat.id, {
        ...cat,
        children: [],
        items: [],
        isExpanded: expandedNodes.has(cat.id),
        itemCount: 0,
        subcategoryCount: 0
      });
    });

    // Build parent-child relationships
    TREE_CATEGORIES.forEach(cat => {
      if (cat.parent) {
        const parent = nodeMap.get(cat.parent);
        const child = nodeMap.get(cat.id);
        if (parent && child) {
          parent.children.push(child);
          parent.subcategoryCount++;
        }
      }
    });

    // Categorize and distribute items
    items.forEach(item => {
      // Apply filters
      if (searchQuery && !item.name?.toLowerCase().includes(searchQuery.toLowerCase()) && 
          !item.description?.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !item.url?.toLowerCase().includes(searchQuery.toLowerCase())) {
        return;
      }
      if (statusFilter !== "all" && item.status !== statusFilter) return;
      if (favoritesOnly && !item.favorite) return;

      const categoryId = categorizeItem(item);
      const category = nodeMap.get(categoryId);
      
      if (category) {
        category.items.push(item);
        category.itemCount++;
        category.lastUpdated = new Date(Math.max(category.lastUpdated.getTime(), new Date(item.dateAdded || 0).getTime()));
        
        // Update parent counts
        let parent = category.parent ? nodeMap.get(category.parent) : null;
        while (parent) {
          parent.itemCount++;
          parent.lastUpdated = new Date(Math.max(parent.lastUpdated.getTime(), category.lastUpdated.getTime()));
          parent = parent.parent ? nodeMap.get(parent.parent) : null;
        }
      }
    });

    return Array.from(nodeMap.values()).filter(node => node.level === 0);
  }, [items, expandedNodes, searchQuery, statusFilter, favoritesOnly]);

  const toggleExpanded = useCallback((nodeId: string) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  }, []);

  const toggleRowSelection = useCallback((nodeId: string) => {
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  }, []);

  const handleCategorySelect = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId === selectedCategory ? null : categoryId);
  }, [selectedCategory]);

  const renderSidebarTree = (nodes: TreeNode[], depth = 0): JSX.Element[] => {
    return nodes.map(node => (
      <div key={node.id}>
        <button
          onClick={() => handleCategorySelect(node.id)}
          className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm rounded-lg transition-colors ${
            selectedCategory === node.id 
              ? 'bg-blue-100 text-blue-900 border-l-4 border-blue-500' 
              : 'hover:bg-gray-100 text-gray-700'
          }`}
          style={{ paddingLeft: `${12 + depth * 16}px` }}
        >
          {node.children.length > 0 && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                toggleExpanded(node.id);
              }}
              className="p-0.5 hover:bg-gray-200 rounded cursor-pointer"
            >
              {node.isExpanded ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </span>
          )}
          <div 
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: node.color }}
          />
          <span className="flex-1">{node.name}</span>
          <Badge variant="outline" className="text-xs">
            {node.itemCount}
          </Badge>
        </button>
        
        {node.isExpanded && node.children.length > 0 && (
          <div className="ml-2">
            {renderSidebarTree(node.children, depth + 1)}
          </div>
        )}
      </div>
    ));
  };

  const renderMainContent = () => {
    if (selectedCategory) {
      const findNode = (nodes: TreeNode[], id: string): TreeNode | null => {
        for (const node of nodes) {
          if (node.id === id) return node;
          const found = findNode(node.children, id);
          if (found) return found;
        }
        return null;
      };

      const getAllNodes = (nodes: TreeNode[]): TreeNode[] => {
        const result: TreeNode[] = [];
        nodes.forEach(node => {
          result.push(node);
          result.push(...getAllNodes(node.children));
        });
        return result;
      };

      const selectedNode = findNode(treeNodes, selectedCategory);
      const allNodes = getAllNodes(treeNodes);
      
      if (selectedNode) {
        return (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-lg border">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: selectedNode.color }}
                  />
                  <h2 className="text-xl font-semibold">{selectedNode.name}</h2>
                  <Badge variant="outline">{selectedNode.itemCount} items</Badge>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
                    <Button
                      variant={tableView ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setTableView(true)}
                      className="h-7 px-2 text-xs"
                    >
                      Table
                    </Button>
                    <Button
                      variant={!tableView ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setTableView(false)}
                      className="h-7 px-2 text-xs"
                    >
                      Cards
                    </Button>
                  </div>
                </div>
              </div>
              
              {selectedNode.items.length > 0 ? (
                tableView ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b text-xs">
                        <tr>
                          <th className="text-left px-2 py-1.5 font-medium w-80">Name & Description</th>
                          <th className="text-left px-2 py-1.5 font-medium w-24">Category</th>
                          <th className="text-left px-2 py-1.5 font-medium w-24">Sub-Category</th>
                          <th className="text-center px-2 py-1.5 font-medium w-20">Status</th>
                          <th className="text-center px-2 py-1.5 font-medium w-16">Priority</th>
                          <th className="text-center px-2 py-1.5 font-medium w-20">Processed</th>
                          <th className="text-center px-2 py-1.5 font-medium w-20">Added</th>
                          <th className="text-center px-2 py-1.5 font-medium w-20">Modified</th>
                          <th className="text-left px-2 py-1.5 font-medium w-32">Tags</th>
                          <th className="text-center px-2 py-1.5 font-medium w-16">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedNode.items.map(item => {
                          const getPriorityLevel = () => {
                            if (item.favorite) return 'High';
                            if (item.tags && item.tags.length > 3) return 'Medium';
                            return 'Normal';
                          };
                          
                          const getProcessedStatus = () => {
                            if (item.summary || item.extractedText || item.outline) return 'Yes';
                            return 'No';
                          };

                          return (
                            <tr key={item.id} className="border-b hover:bg-gray-50 text-xs">
                              <td className="px-2 py-1.5">
                                <div className="flex items-start gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onToggleFavorite(item.id, !item.favorite)}
                                    className={`h-5 w-5 p-0 mt-0.5 flex-shrink-0 ${item.favorite ? 'text-yellow-500' : 'text-gray-400'}`}
                                  >
                                    <Star className="h-3 w-3" />
                                  </Button>
                                  <div className="min-w-0 flex-1">
                                    <div className="font-medium text-gray-900 truncate text-xs leading-tight">{item.name}</div>
                                    <a 
                                      href={item.url} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="text-xs text-blue-600 hover:underline truncate block leading-tight"
                                      title={item.url}
                                    >
                                      {item.url}
                                    </a>
                                    {item.description && (
                                      <div className="text-xs text-gray-500 mt-0.5 line-clamp-2 leading-tight" title={item.description}>
                                        {item.description.length > 80 ? `${item.description.substring(0, 80)}...` : item.description}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-2 py-1.5">
                                <Badge variant="outline" className="text-xs py-0 px-1.5 h-5">
                                  {item.category || 'Uncategorized'}
                                </Badge>
                              </td>
                              <td className="px-2 py-1.5">
                                {item.subCategory && (
                                  <Badge variant="secondary" className="text-xs py-0 px-1.5 h-5">
                                    {item.subCategory}
                                  </Badge>
                                )}
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <Badge 
                                  variant={item.status === 'Active' ? 'default' : 'outline'} 
                                  className="text-xs py-0 px-1.5 h-5"
                                >
                                  {item.status || 'Active'}
                                </Badge>
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <Badge 
                                  variant={getPriorityLevel() === 'High' ? 'destructive' : getPriorityLevel() === 'Medium' ? 'default' : 'outline'}
                                  className="text-xs py-0 px-1.5 h-5"
                                >
                                  {getPriorityLevel()}
                                </Badge>
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <Badge 
                                  variant={getProcessedStatus() === 'Yes' ? 'default' : 'outline'}
                                  className="text-xs py-0 px-1.5 h-5"
                                >
                                  {getProcessedStatus()}
                                </Badge>
                              </td>
                              <td className="px-2 py-1.5 text-center text-xs text-gray-500">
                                {new Date(item.dateAdded).toLocaleDateString('en-US', { 
                                  month: 'short', 
                                  day: 'numeric',
                                  year: '2-digit'
                                })}
                              </td>
                              <td className="px-2 py-1.5 text-center text-xs text-gray-500">
                                {new Date(item.lastModified).toLocaleDateString('en-US', { 
                                  month: 'short', 
                                  day: 'numeric',
                                  year: '2-digit'
                                })}
                              </td>
                              <td className="px-2 py-1.5">
                                <div className="flex flex-wrap gap-0.5 max-w-32">
                                  {item.tags?.slice(0, 2).map(tag => (
                                    <Badge key={tag} variant="secondary" className="text-xs py-0 px-1 h-4">
                                      {tag.length > 8 ? `${tag.substring(0, 8)}...` : tag}
                                    </Badge>
                                  ))}
                                  {item.tags && item.tags.length > 2 && (
                                    <Badge variant="outline" className="text-xs py-0 px-1 h-4">
                                      +{item.tags.length - 2}
                                    </Badge>
                                  )}
                                </div>
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-5 w-5 p-0">
                                      <MoreVertical className="h-3 w-3" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => onEdit(item)}>
                                      <Edit className="mr-2 h-3 w-3" />
                                      Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      onClick={() => onDelete(item.id)}
                                      className="text-red-600"
                                    >
                                      <Trash2 className="mr-2 h-3 w-3" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {selectedNode.items.map(item => (
                      <div key={item.id} className="p-3 border rounded-lg hover:bg-gray-50">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onToggleFavorite(item.id, !item.favorite)}
                                className={`h-5 w-5 p-0 ${item.favorite ? 'text-yellow-500' : 'text-gray-400'}`}
                              >
                                <Star className="h-3 w-3" />
                              </Button>
                              <h3 className="font-medium text-sm">{item.name}</h3>
                            </div>
                            <p className="text-xs text-gray-600 mb-2">{item.description}</p>
                            <a 
                              href={item.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 hover:underline block mb-2"
                            >
                              {item.url}
                            </a>
                            
                            <div className="flex flex-wrap gap-2 mb-2">
                              {item.category && (
                                <Badge variant="outline" className="text-xs">
                                  {item.category}
                                </Badge>
                              )}
                              {item.subCategory && (
                                <Badge variant="secondary" className="text-xs">
                                  {item.subCategory}
                                </Badge>
                              )}
                              <Badge variant="default" className="text-xs">
                                {item.status || 'Active'}
                              </Badge>
                            </div>
                            
                            {item.tags && item.tags.length > 0 && (
                              <div className="flex gap-1 flex-wrap">
                                {item.tags.slice(0, 4).map(tag => (
                                  <Badge key={tag} variant="secondary" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                                {item.tags.length > 4 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{item.tags.length - 4}
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2 ml-4">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => onEdit(item)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  onClick={() => onDelete(item.id)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>No items in this category yet</p>
                </div>
              )}
            </div>
          </div>
        );
      }
    }

    // Show overview when no category selected
    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg border">
          <h2 className="text-xl font-semibold mb-4">Knowledge Base Overview</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {treeNodes.map(node => (
              <div 
                key={node.id}
                className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                onClick={() => handleCategorySelect(node.id)}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: node.color }}
                  />
                  <h3 className="font-medium text-sm">{node.name}</h3>
                </div>
                <p className="text-2xl font-bold text-gray-900">{node.itemCount}</p>
                <p className="text-xs text-gray-600">items</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-sm text-gray-500">Loading knowledge base...</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Integrated Sidebar Navigation */}
      <div className="w-80 bg-white border-r overflow-y-auto">
        <div className="p-4 border-b">
          <h1 className="text-lg font-semibold text-gray-900">Knowledge Base</h1>
          <p className="text-sm text-gray-600 mt-1">
            {items.length} total items organized
          </p>
        </div>

        {/* Search and Filters */}
        <div className="p-4 space-y-3 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search categories and items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Processing">Processing</SelectItem>
              </SelectContent>
            </Select>
            
            <Button
              variant={favoritesOnly ? "default" : "outline"}
              size="sm"
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className="px-3"
            >
              <Star className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Tree Navigation */}
        <div className="p-4">
          <div className="space-y-1">
            {renderSidebarTree(treeNodes)}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          {renderMainContent()}
        </div>
      </div>
    </div>
  );
}