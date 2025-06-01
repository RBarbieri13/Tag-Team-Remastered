import React, { useState, useMemo, useRef, useEffect } from "react";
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
  width?: number;
  onWidthChange?: (width: number) => void;
}

// Color scheme for categories
const getCategoryColor = (category: string): string => {
  const colors = {
    'Programming': '#3B82F6', // Blue
    'AI Tools': '#8B5CF6', // Purple
    'Articles': '#10B981', // Green
    'News': '#F59E0B', // Orange
    'Research': '#EF4444', // Red
    'Documentation': '#06B6D4', // Cyan
    'Tools': '#6366F1', // Indigo
    'Learning': '#EC4899', // Pink
    'Business': '#84CC16', // Lime
    'Design': '#F97316', // Orange
    'Marketing': '#14B8A6', // Teal
    'Finance': '#8B5CF6', // Purple
    'Health': '#22C55E', // Green
    'Technology': '#3B82F6', // Blue
    'Other': '#6B7280', // Gray
    default: '#6B7280'
  };
  return colors[category as keyof typeof colors] || colors.default;
};

export function IntelligentSidebar({ 
  items, 
  onCategoryFilter, 
  selectedCategory,
  onQuickSearch,
  onAddNew,
  isCollapsed,
  onToggleCollapse,
  width = 320,
  onWidthChange
}: IntelligentSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(["root"]));
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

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

  // Handle resize functionality
  const handleMouseDown = (e: React.MouseEvent) => {
    if (isCollapsed) return;
    setIsResizing(true);
    e.preventDefault();
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing || isCollapsed) return;
    
    const newWidth = e.clientX;
    const minWidth = 240;
    const maxWidth = 600;
    
    if (newWidth >= minWidth && newWidth <= maxWidth) {
      onWidthChange?.(newWidth);
    }
  };

  const handleMouseUp = () => {
    setIsResizing(false);
  };

  // Add event listeners for resize
  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isResizing]);

  const renderCategoryNode = (node: CategoryNode, level: number = 0) => {
    const isExpanded = expandedNodes.has(node.path);
    const isSelected = selectedCategory === node.name || selectedCategory === node.path;
    const hasSubcategories = node.subcategories.length > 0;
    const paddingLeft = level * 16 + 12;
    const categoryColor = getCategoryColor(node.name);

    return (
      <div key={node.path} className="select-none">
        {/* Category Header */}
        <div
          className={`
            flex items-center justify-between py-1.5 px-3 mx-2 rounded-md cursor-pointer 
            transition-all duration-300 ease-out group transform hover:scale-[1.02]
            ${isSelected 
              ? 'bg-blue-100 border border-blue-200 text-blue-900 shadow-md scale-[1.01]' 
              : 'hover:bg-gray-50 text-gray-700 hover:text-gray-900 hover:shadow-sm'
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
            {/* Color Indicator */}
            <div 
              className="w-3 h-3 rounded-full flex-shrink-0 shadow-sm"
              style={{ backgroundColor: categoryColor }}
            />
            
            {/* Expand/Collapse Icon */}
            {hasSubcategories ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleNode(node.path);
                }}
                className="flex-shrink-0 p-0.5 rounded hover:bg-gray-200 transition-all duration-200"
              >
                <div className={`
                  transition-transform duration-300 ease-out
                  ${isExpanded ? 'rotate-90' : 'rotate-0'}
                `}>
                  <ChevronRightIcon className="w-3 h-3" />
                </div>
              </button>
            ) : (
              <div className="w-4 h-4 flex-shrink-0" />
            )}
            
            {/* Folder Icon */}
            {hasSubcategories ? (
              isExpanded ? (
                <FolderOpenIcon className="w-4 h-4 flex-shrink-0" style={{ color: categoryColor }} />
              ) : (
                <FolderIcon className="w-4 h-4 flex-shrink-0" style={{ color: categoryColor }} />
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
        {hasSubcategories && (
          <div className={`
            overflow-hidden transition-all duration-300 ease-out
            ${isExpanded 
              ? 'max-h-96 opacity-100 mt-1' 
              : 'max-h-0 opacity-0'
            }
          `}>
            <div className="transform transition-transform duration-300 ease-out">
              {node.subcategories.map(subNode => renderCategoryNode(subNode, level + 1))}
            </div>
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

  return (
    <div 
      ref={sidebarRef}
      className={`
        bg-slate-50 border-r border-slate-200 flex flex-col h-full transition-all duration-300 ease-in-out relative shadow-sm
        ${isCollapsed ? 'w-16' : ''}
        ${isResizing ? 'select-none' : ''}
      `}
      style={{ 
        width: isCollapsed ? '64px' : `${width}px`,
        minWidth: isCollapsed ? '64px' : '240px',
        maxWidth: isCollapsed ? '64px' : '600px'
      }}
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
        <div className="flex items-center justify-between mb-3">
          <div className={`
            transition-all duration-300 ease-in-out overflow-hidden
            ${isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}
          `}>
            <h2 className="font-bold text-gray-900 whitespace-nowrap text-lg">Categories</h2>
            <p className="text-xs text-gray-500 mt-0.5">Organize your knowledge</p>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleCollapse}
              className="w-8 h-8 p-0 hover:bg-white hover:shadow-md transition-all duration-200 rounded-lg border border-transparent hover:border-gray-200"
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <div className={`
                transition-transform duration-300 ease-in-out
                ${isCollapsed ? 'rotate-180' : 'rotate-0'}
              `}>
                <ChevronRightIcon className="w-4 h-4 text-gray-600" />
              </div>
            </Button>
            {!isCollapsed && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onAddNew}
                className="w-8 h-8 p-0 hover:bg-white hover:shadow-md transition-all duration-200 rounded-lg border border-transparent hover:border-gray-200"
                title="Add new item"
              >
                <PlusIcon className="w-4 h-4 text-gray-600" />
              </Button>
            )}
          </div>
        </div>
        
        {/* Search - only show when expanded */}
        <div className={`
          transition-all duration-300 ease-in-out overflow-hidden
          ${isCollapsed ? 'max-h-0 opacity-0' : 'max-h-20 opacity-100'}
        `}>
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Filter categories..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9 h-9 text-sm bg-white border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition-all duration-200"
            />
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className={`
        border-b border-gray-100 transition-all duration-300 ease-in-out overflow-hidden
        ${isCollapsed ? 'max-h-0 p-0' : 'max-h-40 p-4'}
      `}>
        <div className="space-y-1">
          <button
            onClick={() => onCategoryFilter("")}
            className={`
              w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
              ${selectedCategory === "" 
                ? 'bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 border border-blue-200 shadow-md' 
                : 'text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 hover:shadow-sm'
              }
            `}
          >
            <FolderOpenIcon className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">All Items</span>
            <Badge variant="secondary" className="ml-auto flex-shrink-0">
              {items.length}
            </Badge>
          </button>
          
          <button
            onClick={() => onCategoryFilter("favorites")}
            className={`
              w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
              ${selectedCategory === "favorites" 
                ? 'bg-gradient-to-r from-yellow-50 to-amber-50 text-yellow-700 border border-yellow-200 shadow-md' 
                : 'text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 hover:shadow-sm'
              }
            `}
          >
            <StarIcon className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">Favorites</span>
            <Badge variant="secondary" className="ml-auto flex-shrink-0">
              {items.filter(item => item.favorite).length}
            </Badge>
          </button>
        </div>
      </div>

      {/* Collapsed Mode Actions */}
      {isCollapsed && (
        <div className="p-2 border-b border-gray-100">
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onCategoryFilter("")}
              className={`
                w-8 h-8 p-0 transition-all duration-200 relative group
                ${selectedCategory === "" ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}
              `}
              title="All Items"
            >
              <FolderOpenIcon className="w-4 h-4" />
              {items.length > 0 && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center">
                  {items.length > 99 ? '99+' : items.length}
                </div>
              )}
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onCategoryFilter("favorites")}
              className={`
                w-8 h-8 p-0 transition-all duration-200 relative group
                ${selectedCategory === "favorites" ? 'bg-yellow-100 text-yellow-700' : 'hover:bg-gray-100'}
              `}
              title="Favorites"
            >
              <StarIcon className="w-4 h-4" />
              {items.filter(item => item.favorite).length > 0 && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 text-white text-xs rounded-full flex items-center justify-center">
                  {items.filter(item => item.favorite).length}
                </div>
              )}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={onAddNew}
              className="w-8 h-8 p-0 hover:bg-gray-100 transition-all duration-200 group"
              title="Add new item"
            >
              <PlusIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Category Tree */}
      <ScrollArea className="flex-1">
        <div className={`
          transition-all duration-300 ease-in-out
          ${isCollapsed ? 'p-1' : 'p-2'}
        `}>
          {filteredTree.length > 0 ? (
            <div className="space-y-1">
              {filteredTree.map(node => renderCategoryNode(node))}
            </div>
          ) : (
            <div className={`
              text-center py-8 text-gray-500 transition-all duration-300 ease-in-out
              ${isCollapsed ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}
            `}>
              {!isCollapsed && (
                <>
                  <FolderIcon className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No categories found</p>
                  {searchQuery && (
                    <p className="text-xs mt-1">Try adjusting your search</p>
                  )}
                </>
              )}
            </div>
          )}
          
          {/* Collapsed Category Icons */}
          {isCollapsed && filteredTree.length > 0 && (
            <div className="space-y-2">
              {filteredTree.slice(0, 8).map(node => (
                <Button
                  key={node.path}
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onCategoryFilter(node.name);
                  }}
                  className={`
                    w-8 h-8 p-0 transition-all duration-200 relative group
                    ${selectedCategory === node.name ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}
                  `}
                  title={`${node.name} (${node.count} items)`}
                >
                  {node.subcategories.length > 0 ? (
                    <FolderIcon className="w-4 h-4" />
                  ) : (
                    <DocumentIcon className="w-4 h-4" />
                  )}
                  {node.count > 0 && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-gray-500 text-white text-xs rounded-full flex items-center justify-center">
                      {node.count > 99 ? '99+' : node.count}
                    </div>
                  )}
                </Button>
              ))}
              {filteredTree.length > 8 && (
                <div className="text-xs text-gray-400 text-center px-1">
                  +{filteredTree.length - 8}
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className={`
        border-t border-gray-200 transition-all duration-300 ease-in-out overflow-hidden
        ${isCollapsed ? 'max-h-0 p-0' : 'max-h-20 p-4'}
      `}>
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{items.length} total items</span>
          <span>{categoryTree.length} categories</span>
        </div>
      </div>

      {/* Resize Handle */}
      {!isCollapsed && (
        <div
          className={`
            absolute top-0 right-0 w-1 h-full cursor-col-resize bg-transparent hover:bg-blue-300 
            transition-colors duration-200 group
            ${isResizing ? 'bg-blue-400' : ''}
          `}
          onMouseDown={handleMouseDown}
        >
          <div className="absolute right-0 top-1/2 transform -translate-y-1/2 w-3 h-8 bg-gray-300 rounded-l opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
            <div className="w-0.5 h-4 bg-gray-500 rounded"></div>
          </div>
        </div>
      )}
    </div>
  );
}