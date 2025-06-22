import { useState, useMemo, useCallback } from "react";
import { ChevronRight, ChevronDown, MoreVertical, Edit, Trash2, Plus, Move, Eye, EyeOff, Users, Lock } from "lucide-react";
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
}

// Industry-specific 4-level hierarchy for tree-table display
const TREE_CATEGORIES: Omit<TreeNode, 'children' | 'items' | 'isExpanded' | 'itemCount' | 'subcategoryCount'>[] = [
  // Level 0: Major Categories
  { id: 'ai-tools', name: 'AI Tools', level: 0, visibility: 'Public', lastUpdated: new Date() },
  { id: 'development', name: 'Development', level: 0, visibility: 'Public', lastUpdated: new Date() },
  { id: 'design', name: 'Design', level: 0, visibility: 'Public', lastUpdated: new Date() },
  { id: 'productivity', name: 'Productivity', level: 0, visibility: 'Public', lastUpdated: new Date() },
  { id: 'business', name: 'Business', level: 0, visibility: 'Public', lastUpdated: new Date() },
  
  // Level 1: AI Tools Subcategories
  { id: 'ai-platforms', name: 'AI Platforms', parent: 'ai-tools', level: 1, visibility: 'Public', lastUpdated: new Date() },
  { id: 'ai-automation', name: 'AI Automation', parent: 'ai-tools', level: 1, visibility: 'Public', lastUpdated: new Date() },
  { id: 'ai-text', name: 'Text & Language', parent: 'ai-tools', level: 1, visibility: 'Public', lastUpdated: new Date() },
  { id: 'ai-vision', name: 'Computer Vision', parent: 'ai-tools', level: 1, visibility: 'Public', lastUpdated: new Date() },
  
  // Level 1: Development Subcategories
  { id: 'frontend', name: 'Frontend', parent: 'development', level: 1, visibility: 'Public', lastUpdated: new Date() },
  { id: 'backend', name: 'Backend', parent: 'development', level: 1, visibility: 'Public', lastUpdated: new Date() },
  { id: 'mobile', name: 'Mobile', parent: 'development', level: 1, visibility: 'Public', lastUpdated: new Date() },
  { id: 'devops', name: 'DevOps', parent: 'development', level: 1, visibility: 'Public', lastUpdated: new Date() },
  
  // Level 1: Design Subcategories
  { id: 'ui-components', name: 'UI Components', parent: 'design', level: 1, visibility: 'Public', lastUpdated: new Date() },
  { id: 'design-systems', name: 'Design Systems', parent: 'design', level: 1, visibility: 'Public', lastUpdated: new Date() },
  { id: 'prototyping', name: 'Prototyping', parent: 'design', level: 1, visibility: 'Public', lastUpdated: new Date() },
  
  // Level 2: Frontend Subcategories
  { id: 'react-ecosystem', name: 'React Ecosystem', parent: 'frontend', level: 2, visibility: 'Public', lastUpdated: new Date() },
  { id: 'vue-ecosystem', name: 'Vue.js Ecosystem', parent: 'frontend', level: 2, visibility: 'Public', lastUpdated: new Date() },
  { id: 'css-frameworks', name: 'CSS Frameworks', parent: 'frontend', level: 2, visibility: 'Public', lastUpdated: new Date() },
  
  // Level 2: AI Platforms Subcategories
  { id: 'openai-tools', name: 'OpenAI Tools', parent: 'ai-platforms', level: 2, visibility: 'Public', lastUpdated: new Date() },
  { id: 'anthropic-tools', name: 'Anthropic Tools', parent: 'ai-platforms', level: 2, visibility: 'Public', lastUpdated: new Date() },
  { id: 'google-ai', name: 'Google AI', parent: 'ai-platforms', level: 2, visibility: 'Public', lastUpdated: new Date() },
  
  // Level 3: Most Specific Categories (max 10 items each)
  { id: 'react-components', name: 'Component Libraries', parent: 'react-ecosystem', level: 3, visibility: 'Public', lastUpdated: new Date() },
  { id: 'react-state', name: 'State Management', parent: 'react-ecosystem', level: 3, visibility: 'Public', lastUpdated: new Date() },
  { id: 'gpt-wrappers', name: 'GPT Wrappers', parent: 'openai-tools', level: 3, visibility: 'Public', lastUpdated: new Date() },
  { id: 'dalle-tools', name: 'DALL-E Tools', parent: 'openai-tools', level: 3, visibility: 'Public', lastUpdated: new Date() },
  
  // Catch-all
  { id: 'uncategorized', name: 'Uncategorized', level: 0, visibility: 'Private', lastUpdated: new Date() },
];

interface TreeTableKnowledgeBaseProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

export function TreeTableKnowledgeBase({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  isLoading = false
}: TreeTableKnowledgeBaseProps) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['ai-tools', 'development', 'design']));
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  // Smart categorization function
  const categorizeItem = (item: KnowledgeItem): string => {
    const searchText = `${item.name || ''} ${item.url || ''} ${item.description || ''} ${item.category || ''} ${item.tags?.join(' ') || ''}`.toLowerCase();

    // Level 3 categorization (most specific)
    if (searchText.includes('react') && (searchText.includes('component') || searchText.includes('ui'))) return 'react-components';
    if (searchText.includes('react') && (searchText.includes('redux') || searchText.includes('zustand'))) return 'react-state';
    if (searchText.includes('openai') || searchText.includes('gpt')) return 'gpt-wrappers';
    if (searchText.includes('dall') || (searchText.includes('openai') && searchText.includes('image'))) return 'dalle-tools';

    // Level 2 categorization
    if (searchText.includes('react') || searchText.includes('nextjs')) return 'react-ecosystem';
    if (searchText.includes('vue') || searchText.includes('nuxt')) return 'vue-ecosystem';
    if (searchText.includes('css') || searchText.includes('tailwind') || searchText.includes('bootstrap')) return 'css-frameworks';
    if (searchText.includes('openai') || searchText.includes('chatgpt')) return 'openai-tools';
    if (searchText.includes('anthropic') || searchText.includes('claude')) return 'anthropic-tools';
    if (searchText.includes('google') && searchText.includes('ai')) return 'google-ai';

    // Level 1 categorization
    if (searchText.includes('frontend') || searchText.includes('html') || searchText.includes('javascript')) return 'frontend';
    if (searchText.includes('backend') || searchText.includes('api') || searchText.includes('server')) return 'backend';
    if (searchText.includes('mobile') || searchText.includes('ios') || searchText.includes('android')) return 'mobile';
    if (searchText.includes('devops') || searchText.includes('docker') || searchText.includes('kubernetes')) return 'devops';
    if (searchText.includes('design') || searchText.includes('ui') || searchText.includes('figma')) return 'ui-components';
    if (searchText.includes('system') && searchText.includes('design')) return 'design-systems';
    if (searchText.includes('prototype') || searchText.includes('wireframe')) return 'prototyping';

    // Level 0 categorization
    if (searchText.includes('ai') || searchText.includes('machine learning') || searchText.includes('ml')) return 'ai-platforms';
    if (searchText.includes('development') || searchText.includes('code') || searchText.includes('programming')) return 'frontend';
    if (searchText.includes('design') || searchText.includes('ux') || searchText.includes('ui')) return 'ui-components';
    if (searchText.includes('productivity') || searchText.includes('tool') || searchText.includes('utility')) return 'productivity';
    if (searchText.includes('business') || searchText.includes('marketing') || searchText.includes('sales')) return 'business';

    return 'uncategorized';
  };

  // Build tree structure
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

    // Categorize items
    items.forEach(item => {
      // Apply filters
      if (searchQuery && !item.name?.toLowerCase().includes(searchQuery.toLowerCase()) && 
          !item.description?.toLowerCase().includes(searchQuery.toLowerCase())) {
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

  const renderTreeRows = (nodes: TreeNode[]): JSX.Element[] => {
    const rows: JSX.Element[] = [];
    
    nodes.forEach(node => {
      rows.push(
        <TreeTableRow
          key={node.id}
          node={node}
          isSelected={selectedRows.has(node.id)}
          onToggleExpanded={toggleExpanded}
          onToggleSelection={toggleRowSelection}
          onEdit={() => console.log('Edit category:', node.id)}
          onDelete={() => console.log('Delete category:', node.id)}
          onAddSubcategory={() => console.log('Add subcategory to:', node.id)}
        />
      );
      
      if (node.isExpanded && node.children.length > 0) {
        rows.push(...renderTreeRows(node.children));
      }
    });
    
    return rows;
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
      <div className="flex items-center gap-4 p-4 bg-white rounded-lg border">
        <div className="flex-1">
          <Input
            placeholder="Search categories and items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full"
          />
        </div>
        
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-32">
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
        >
          Favorites Only
        </Button>
      </div>

      {/* Tree Table */}
      <div className="bg-white rounded-lg border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="w-8 px-3 py-3">
                  <Checkbox 
                    checked={selectedRows.size > 0}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedRows(new Set(treeNodes.map(n => n.id)));
                      } else {
                        setSelectedRows(new Set());
                      }
                    }}
                  />
                </th>
                <th className="text-left px-3 py-3 font-medium text-sm text-gray-700">Name</th>
                <th className="text-center px-3 py-3 font-medium text-sm text-gray-700 w-20">Items</th>
                <th className="text-center px-3 py-3 font-medium text-sm text-gray-700 w-24">Subcategories</th>
                <th className="text-center px-3 py-3 font-medium text-sm text-gray-700 w-24">Visibility</th>
                <th className="text-center px-3 py-3 font-medium text-sm text-gray-700 w-32">Last Updated</th>
                <th className="text-center px-3 py-3 font-medium text-sm text-gray-700 w-20">Actions</th>
              </tr>
            </thead>
            <tbody>
              {renderTreeRows(treeNodes)}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedRows.size > 0 && (
        <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <span className="text-sm text-blue-700">
            {selectedRows.size} categories selected
          </span>
          <Button size="sm" variant="outline">
            Bulk Edit
          </Button>
          <Button size="sm" variant="outline">
            Move
          </Button>
          <Button size="sm" variant="outline">
            Delete
          </Button>
        </div>
      )}
    </div>
  );
}

// Individual tree table row component
function TreeTableRow({
  node,
  isSelected,
  onToggleExpanded,
  onToggleSelection,
  onEdit,
  onDelete,
  onAddSubcategory
}: {
  node: TreeNode;
  isSelected: boolean;
  onToggleExpanded: (nodeId: string) => void;
  onToggleSelection: (nodeId: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddSubcategory: () => void;
}) {
  const hasChildren = node.children.length > 0;
  const indentLevel = node.level * 24; // 24px per level

  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case 'Public': return <Eye className="h-3 w-3 text-green-600" />;
      case 'Team Only': return <Users className="h-3 w-3 text-blue-600" />;
      case 'Private': return <Lock className="h-3 w-3 text-gray-600" />;
      default: return <EyeOff className="h-3 w-3 text-gray-400" />;
    }
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  return (
    <tr className={`h-8 border-b hover:bg-gray-50 ${isSelected ? 'bg-blue-50' : ''}`}>
      <td className="px-3 py-1">
        <Checkbox 
          checked={isSelected}
          onCheckedChange={() => onToggleSelection(node.id)}
        />
      </td>
      
      <td className="px-3 py-1">
        <div className="flex items-center gap-1" style={{ paddingLeft: `${indentLevel}px` }}>
          {hasChildren ? (
            <button
              onClick={() => onToggleExpanded(node.id)}
              className="p-0.5 hover:bg-gray-200 rounded"
            >
              {node.isExpanded ? (
                <ChevronDown className="h-3 w-3 text-gray-600" />
              ) : (
                <ChevronRight className="h-3 w-3 text-gray-600" />
              )}
            </button>
          ) : (
            <div className="w-4 h-4" />
          )}
          <span className="text-sm font-medium text-gray-900">{node.name}</span>
        </div>
      </td>
      
      <td className="px-3 py-1 text-center">
        <Badge variant="outline" className="text-xs">
          {node.items.length}
        </Badge>
      </td>
      
      <td className="px-3 py-1 text-center">
        <Badge variant="secondary" className="text-xs">
          {node.subcategoryCount}
        </Badge>
      </td>
      
      <td className="px-3 py-1 text-center">
        <div className="flex items-center justify-center gap-1">
          {getVisibilityIcon(node.visibility)}
          <span className="text-xs text-gray-600">{node.visibility}</span>
        </div>
      </td>
      
      <td className="px-3 py-1 text-center">
        <span className="text-xs text-gray-500">
          {formatDate(node.lastUpdated)}
        </span>
      </td>
      
      <td className="px-3 py-1 text-center">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <MoreVertical className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={onEdit}>
              <Edit className="mr-2 h-3 w-3" />
              Edit Category
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onAddSubcategory}>
              <Plus className="mr-2 h-3 w-3" />
              Add Subcategory
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <Move className="mr-2 h-3 w-3" />
              Move
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-red-600">
              <Trash2 className="mr-2 h-3 w-3" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}