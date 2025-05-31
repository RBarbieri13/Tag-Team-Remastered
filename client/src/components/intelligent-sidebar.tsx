import { useState, useMemo } from "react";
import { 
  ChevronDownIcon, 
  ChevronRightIcon,
  FolderIcon,
  FolderOpenIcon,
  DocumentIcon,
  StarIcon,
  TagIcon,
  MagnifyingGlassIcon,
  Cog6ToothIcon,
  PlusIcon
} from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { KnowledgeItem } from "@shared/schema";

interface CategoryNode {
  name: string;
  path: string;
  items: KnowledgeItem[];
  subcategories: CategoryNode[];
  isExpanded: boolean;
  count: number;
}

interface IntelligentSidebarProps {
  items: KnowledgeItem[];
  onCategoryFilter: (category: string) => void;
  selectedCategory: string;
  onQuickSearch: (query: string) => void;
  onAddNew: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export function IntelligentSidebar({ 
  items, 
  onCategoryFilter, 
  selectedCategory,
  onQuickSearch,
  onAddNew,
  isCollapsed,
  onToggleCollapse 
}: IntelligentSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(["root"]));

  // Build intelligent category tree
  const categoryTree = useMemo(() => {
    const buildTree = (items: KnowledgeItem[]): CategoryNode[] => {
      const categoryMap = new Map<string, CategoryNode>();
      
      // Initialize root categories
      items.forEach(item => {
        const category = item.category || "Uncategorized";
        const subCategory = item.subCategory || "";
        
        // Create main category if it doesn't exist
        if (!categoryMap.has(category)) {
          categoryMap.set(category, {
            name: category,
            path: category,
            items: [],
            subcategories: [],
            isExpanded: expandedNodes.has(category),
            count: 0
          });
        }
        
        const categoryNode = categoryMap.get(category)!;
        
        // If there's a subcategory, create nested structure
        if (subCategory) {
          let subNode = categoryNode.subcategories.find(sub => sub.name === subCategory);
          if (!subNode) {
            subNode = {
              name: subCategory,
              path: `${category}/${subCategory}`,
              items: [],
              subcategories: [],
              isExpanded: expandedNodes.has(`${category}/${subCategory}`),
              count: 0
            };
            categoryNode.subcategories.push(subNode);
          }
          subNode.items.push(item);
          subNode.count = subNode.items.length;
        } else {
          categoryNode.items.push(item);
        }
        
        categoryNode.count = categoryNode.items.length + 
          categoryNode.subcategories.reduce((sum, sub) => sum + sub.count, 0);
      });
      
      return Array.from(categoryMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    };

    return buildTree(items);
  }, [items, expandedNodes]);

  // Filter categories based on search
  const filteredTree = useMemo(() => {
    if (!searchQuery) return categoryTree;
    
    const filterNodes = (nodes: CategoryNode[]): CategoryNode[] => {
      return nodes.filter(node => {
        const matchesSearch = node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          node.items.some(item => 
            (item.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (item.tags || []).some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
          );
        
        if (matchesSearch) return true;
        
        // Check if any subcategories match
        const filteredSubs = filterNodes(node.subcategories);
        if (filteredSubs.length > 0) {
          node.subcategories = filteredSubs;
          return true;
        }
        
        return false;
      });
    };
    
    return filterNodes([...categoryTree]);
  }, [categoryTree, searchQuery]);

  const toggleNode = (path: string) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    onQuickSearch(query);
  };

  const renderCategoryNode = (node: CategoryNode, level: number = 0) => {
    const isExpanded = expandedNodes.has(node.path);
    const isSelected = selectedCategory === node.name || selectedCategory === node.path;
    const hasSubcategories = node.subcategories.length > 0;
    const paddingLeft = level * 16 + 12;

    return (
      <div key={node.path} className="select-none">
        {/* Category Header */}
        <div
          className={`
            flex items-center justify-between py-1.5 px-3 mx-2 rounded-md cursor-pointer 
            transition-all duration-200 group
            ${isSelected 
              ? 'bg-blue-100 border border-blue-200 text-blue-900 shadow-sm' 
              : 'hover:bg-gray-50 text-gray-700 hover:text-gray-900'
            }
          `}
          style={{ paddingLeft }}
          onClick={() => {
            if (hasSubcategories) {
              toggleNode(node.path);
            }
            onCategoryFilter(node.name);
          }}
        >
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {/* Expand/Collapse Icon */}
            {hasSubcategories ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleNode(node.path);
                }}
                className="flex-shrink-0 p-0.5 rounded hover:bg-gray-200 transition-colors"
              >
                {isExpanded ? (
                  <ChevronDownIcon className="w-3 h-3" />
                ) : (
                  <ChevronRightIcon className="w-3 h-3" />
                )}
              </button>
            ) : (
              <div className="w-4 h-4 flex-shrink-0" />
            )}
            
            {/* Folder Icon */}
            {hasSubcategories ? (
              isExpanded ? (
                <FolderOpenIcon className="w-4 h-4 flex-shrink-0 text-blue-500" />
              ) : (
                <FolderIcon className="w-4 h-4 flex-shrink-0 text-gray-500" />
              )
            ) : (
              <DocumentIcon className="w-4 h-4 flex-shrink-0 text-gray-400" />
            )}
            
            {/* Category Name */}
            <span className="text-sm font-medium truncate">{node.name}</span>
          </div>
          
          {/* Item Count */}
          <Badge 
            variant="secondary" 
            className={`
              text-xs px-2 py-0.5 
              ${isSelected ? 'bg-blue-200 text-blue-800' : 'bg-gray-100 text-gray-600'}
            `}
          >
            {node.count}
          </Badge>
        </div>

        {/* Subcategories */}
        {hasSubcategories && isExpanded && (
          <div className="mt-1">
            {node.subcategories.map(subNode => renderCategoryNode(subNode, level + 1))}
          </div>
        )}

        {/* Direct Items (if no subcategories and expanded) */}
        {!hasSubcategories && isExpanded && node.items.length > 0 && (
          <div className="mt-1">
            {node.items.slice(0, 5).map(item => (
              <div
                key={item.id}
                className="flex items-center gap-2 py-1 px-3 mx-2 text-xs text-gray-600 hover:text-gray-900 cursor-pointer rounded transition-colors"
                style={{ paddingLeft: paddingLeft + 20 }}
                onClick={() => {
                  // Handle item selection if needed
                }}
              >
                <DocumentIcon className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{item.name}</span>
                {item.favorite && <StarIcon className="w-3 h-3 text-yellow-500 flex-shrink-0" />}
              </div>
            ))}
            {node.items.length > 5 && (
              <div
                className="text-xs text-gray-500 px-3 mx-2 cursor-pointer hover:text-gray-700"
                style={{ paddingLeft: paddingLeft + 20 }}
              >
                +{node.items.length - 5} more items
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  if (isCollapsed) {
    return (
      <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4 space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className="w-8 h-8 p-0"
        >
          <FolderIcon className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onAddNew}
          className="w-8 h-8 p-0"
        >
          <PlusIcon className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900">Knowledge Base</h2>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleCollapse}
              className="w-8 h-8 p-0"
            >
              <FolderIcon className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onAddNew}
              className="w-8 h-8 p-0"
            >
              <PlusIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        {/* Search */}
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search categories..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9 h-8 text-sm"
          />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-b border-gray-100">
        <div className="space-y-1">
          <button
            onClick={() => onCategoryFilter("")}
            className={`
              w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors
              ${selectedCategory === "" 
                ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                : 'text-gray-700 hover:bg-gray-50'
              }
            `}
          >
            <FolderOpenIcon className="w-4 h-4" />
            All Items
            <Badge variant="secondary" className="ml-auto">
              {items.length}
            </Badge>
          </button>
          
          <button
            onClick={() => onCategoryFilter("favorites")}
            className={`
              w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors
              ${selectedCategory === "favorites" 
                ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' 
                : 'text-gray-700 hover:bg-gray-50'
              }
            `}
          >
            <StarIcon className="w-4 h-4" />
            Favorites
            <Badge variant="secondary" className="ml-auto">
              {items.filter(item => item.favorite).length}
            </Badge>
          </button>
        </div>
      </div>

      {/* Category Tree */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {filteredTree.length > 0 ? (
            filteredTree.map(node => renderCategoryNode(node))
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FolderIcon className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">No categories found</p>
              {searchQuery && (
                <p className="text-xs mt-1">Try adjusting your search</p>
              )}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{items.length} total items</span>
          <span>{categoryTree.length} categories</span>
        </div>
      </div>
    </div>
  );
}