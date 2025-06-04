import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { 
  Search,
  ChevronDown,
  ChevronRight,
  Plus,
  Hash,
  Folder,
  FolderOpen
} from "lucide-react";
import type { KnowledgeItem } from "@shared/schema";

interface EnhancedSidebarProps {
  items: KnowledgeItem[];
  onCategoryFilter: (category: string) => void;
  selectedCategory: string;
  onQuickSearch: (query: string) => void;
  onAddNew: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  width: number;
  onWidthChange: (width: number) => void;
}

interface Category {
  name: string;
  count: number;
}

export function EnhancedSidebar({
  items,
  onCategoryFilter,
  selectedCategory,
  onQuickSearch,
  onAddNew,
  isCollapsed,
  onToggleCollapse,
  width,
  onWidthChange
}: EnhancedSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['AI Tools', 'Development Tools']));

  // Fetch categories from API
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
    queryFn: async () => {
      const response = await fetch('/api/categories');
      if (!response.ok) throw new Error('Failed to fetch categories');
      return response.json();
    }
  });

  const handleCategoryToggle = useCallback((categoryName: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryName)) {
        newSet.delete(categoryName);
      } else {
        newSet.add(categoryName);
      }
      return newSet;
    });
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    onQuickSearch(value);
  }, [onQuickSearch]);

  const allItems = items.length;
  const activeItems = items.filter(item => item.status === 'Active').length;
  const favoriteItems = items.filter(item => item.favorite).length;

  if (isCollapsed) {
    return (
      <div className="w-12 bg-white border-r border-gray-200 flex flex-col">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className="h-10 w-10 m-1"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div 
      className="bg-white border-r border-gray-200 flex flex-col"
      style={{ width }}
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-900">Knowledge Base</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="h-6 w-6 p-0"
          >
            <ChevronDown className="h-3 w-3" />
          </Button>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-3 w-3" />
          <Input
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-8 h-8 text-sm border-gray-200 focus:border-gray-300"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4">
          
          {/* Quick Access */}
          <div>
            <h3 className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Quick Access</h3>
            <div className="space-y-1">
              <button
                onClick={() => onCategoryFilter('')}
                className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors ${
                  selectedCategory === '' 
                    ? 'bg-gray-100 text-gray-900' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>All Items</span>
                  <span className="text-xs text-gray-400">{allItems}</span>
                </div>
              </button>
              
              <button
                onClick={() => onCategoryFilter('active')}
                className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors ${
                  selectedCategory === 'active' 
                    ? 'bg-gray-100 text-gray-900' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Active</span>
                  <span className="text-xs text-gray-400">{activeItems}</span>
                </div>
              </button>
              
              <button
                onClick={() => onCategoryFilter('favorites')}
                className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors ${
                  selectedCategory === 'favorites' 
                    ? 'bg-gray-100 text-gray-900' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Favorites</span>
                  <span className="text-xs text-gray-400">{favoriteItems}</span>
                </div>
              </button>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Categories</h3>
            <div className="space-y-1">
              {categories.map((category) => {
                const isExpanded = expandedCategories.has(category.name);
                const isSelected = selectedCategory === category.name;
                
                return (
                  <div key={category.name}>
                    <button
                      onClick={() => {
                        onCategoryFilter(category.name);
                        handleCategoryToggle(category.name);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors flex items-center justify-between group ${
                        isSelected 
                          ? 'bg-gray-100 text-gray-900' 
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {isExpanded ? (
                          <FolderOpen className="h-3 w-3 text-gray-400 flex-shrink-0" />
                        ) : (
                          <Folder className="h-3 w-3 text-gray-400 flex-shrink-0" />
                        )}
                        <span className="truncate">{category.name}</span>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <span className="text-xs text-gray-400">{category.count}</span>
                        {category.count > 0 && (
                          <ChevronRight 
                            className={`h-3 w-3 text-gray-400 transition-transform ${
                              isExpanded ? 'rotate-90' : ''
                            }`} 
                          />
                        )}
                      </div>
                    </button>
                    
                    {/* Subcategories */}
                    {isExpanded && category.count > 0 && (
                      <div className="ml-6 mt-1 space-y-1">
                        {items
                          .filter(item => item.category === category.name)
                          .reduce((acc: string[], item) => {
                            if (item.subCategory && !acc.includes(item.subCategory)) {
                              acc.push(item.subCategory);
                            }
                            return acc;
                          }, [])
                          .slice(0, 5)
                          .map((subCategory) => {
                            const subCategoryCount = items.filter(
                              item => item.category === category.name && item.subCategory === subCategory
                            ).length;
                            
                            return (
                              <button
                                key={subCategory}
                                onClick={() => onCategoryFilter(`${category.name}:${subCategory}`)}
                                className="w-full text-left px-3 py-1 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-md transition-colors flex items-center justify-between"
                              >
                                <div className="flex items-center gap-2">
                                  <Hash className="h-2.5 w-2.5 text-gray-300" />
                                  <span className="truncate">{subCategory}</span>
                                </div>
                                <span className="text-xs text-gray-400">{subCategoryCount}</span>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-3 border-t border-gray-100">
        <Button
          onClick={onAddNew}
          size="sm"
          className="w-full justify-start h-8 text-sm"
        >
          <Plus className="h-3 w-3 mr-2" />
          Add New Item
        </Button>
      </div>
    </div>
  );
}