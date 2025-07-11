import React, { useState, useCallback, useMemo } from "react";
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
  FolderOpen,
  Bot,
  Code,
  Database,
  Globe,
  Palette,
  Shield,
  Zap,
  BookOpen,
  Settings,
  Users
} from "lucide-react";
import type { KnowledgeItem } from "@shared/schema";

// Helper functions
function getCategoryIcon(category: string): string {
  const iconMap: { [key: string]: string } = {
    'AI Tools': 'Bot',
    'AI Assistants': 'Bot',
    'AI Voice': 'Bot',
    'AI Video': 'Bot',
    'AI Writing': 'Bot',
    'AI Image': 'Palette',
    'AI Code': 'Code',
    'Development Tools': 'Code',
    'Web Development': 'Globe',
    'Database': 'Database',
    'Security': 'Shield',
    'Productivity': 'Zap',
    'Learning': 'BookOpen',
    'Collaboration': 'Users',
    'Other': 'Settings'
  };
  return iconMap[category] || 'Folder';
}

function getDomainFromUrl(url: string): string {
  try {
    const domain = new URL(url).hostname;
    return domain.replace('www.', '');
  } catch {
    return 'Unknown';
  }
}

function getIconComponent(iconName: string) {
  const icons: { [key: string]: any } = {
    Bot, Code, Database, Globe, Palette, Shield, Zap, BookOpen, Settings, Users, Folder, FolderOpen
  };
  return icons[iconName] || Folder;
}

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
  subcategories?: Subcategory[];
}

interface Subcategory {
  name: string;
  count: number;
  items?: KnowledgeItem[];
}

interface HierarchicalCategory {
  name: string;
  count: number;
  icon: string;
  subcategories: {
    [key: string]: {
      count: number;
      subSubcategories?: {
        [key: string]: {
          count: number;
          items: KnowledgeItem[];
        };
      };
    };
  };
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
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['AI Tools']));
  const [expandedSubcategories, setExpandedSubcategories] = useState<Set<string>>(new Set());

  // Create hierarchical structure from items
  const hierarchicalCategories = useMemo(() => {
    const categoryMap = new Map<string, HierarchicalCategory>();
    
    items.forEach(item => {
      const mainCategory = item.category || 'Other';
      const subCategory = item.subCategory || 'General';
      
      if (!categoryMap.has(mainCategory)) {
        categoryMap.set(mainCategory, {
          name: mainCategory,
          count: 0,
          icon: getCategoryIcon(mainCategory),
          subcategories: {}
        });
      }
      
      const category = categoryMap.get(mainCategory)!;
      category.count++;
      
      if (!category.subcategories[subCategory]) {
        category.subcategories[subCategory] = {
          count: 0,
          subSubcategories: {}
        };
      }
      
      category.subcategories[subCategory].count++;
      
      // Group by company or domain for sub-subcategories
      const subSubCategory = item.company || getDomainFromUrl(item.url) || 'Other';
      
      if (!category.subcategories[subCategory].subSubcategories) {
        category.subcategories[subCategory].subSubcategories = {};
      }
      
      if (!category.subcategories[subCategory].subSubcategories![subSubCategory]) {
        category.subcategories[subCategory].subSubcategories![subSubCategory] = {
          count: 0,
          items: []
        };
      }
      
      category.subcategories[subCategory].subSubcategories![subSubCategory].count++;
      category.subcategories[subCategory].subSubcategories![subSubCategory].items.push(item);
    });
    
    return Array.from(categoryMap.values());
  }, [items]);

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

  const handleSubcategoryToggle = useCallback((subcategoryKey: string) => {
    setExpandedSubcategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(subcategoryKey)) {
        newSet.delete(subcategoryKey);
      } else {
        newSet.add(subcategoryKey);
      }
      return newSet;
    });
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    onQuickSearch(value);
  }, [onQuickSearch]);

  const renderHierarchicalCategories = () => {
    return hierarchicalCategories.map((category) => {
      const isExpanded = expandedCategories.has(category.name);
      const isSelected = selectedCategory === category.name;
      const IconComponent = getIconComponent(category.icon);
      
      return (
        <div key={category.name} className="mb-1">
          {/* Main Category */}
          <button
            onClick={() => {
              onCategoryFilter(category.name);
              handleCategoryToggle(category.name);
            }}
            className={`w-full text-left px-3 py-2 text-sm rounded-md transition-all duration-200 flex items-center justify-between group ${
              isSelected 
                ? 'bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800 border-l-4 border-purple-500 shadow-md' 
                : 'text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 hover:text-purple-900 hover:shadow-sm'
            }`}
          >
            <div className="flex items-center">
              <IconComponent className="h-4 w-4 mr-2 text-gray-500" />
              <span className="font-medium">{category.name}</span>
              <Badge variant="secondary" className="ml-2 text-xs">
                {category.count}
              </Badge>
            </div>
            {Object.keys(category.subcategories).length > 0 && (
              isExpanded ? (
                <ChevronDown className="h-3 w-3 text-gray-400" />
              ) : (
                <ChevronRight className="h-3 w-3 text-gray-400" />
              )
            )}
          </button>
          {/* Subcategories */}
          {isExpanded && Object.entries(category.subcategories).map(([subName, subData]) => {
            const subcategoryKey = `${category.name}::${subName}`;
            const isSubExpanded = expandedSubcategories.has(subcategoryKey);
            const isSubSelected = selectedCategory === subName;
            
            return (
              <div key={subcategoryKey} className="ml-4 mt-1">
                <button
                  onClick={() => {
                    onCategoryFilter(subName);
                    handleSubcategoryToggle(subcategoryKey);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs rounded-md transition-all duration-200 flex items-center justify-between ${
                    isSubSelected 
                      ? 'bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-700 shadow-sm' 
                      : 'text-gray-600 hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50 hover:text-indigo-800'
                  }`}
                >
                  <div className="flex items-center">
                    <Folder className="h-3 w-3 mr-2 text-gray-400" />
                    <span className="text-[#ffffff]">{subName}</span>
                    <Badge variant="outline" className="ml-2 text-[10px] px-1 py-0 h-4">
                      {subData.count}
                    </Badge>
                  </div>
                  {subData.subSubcategories && Object.keys(subData.subSubcategories).length > 0 && (
                    isSubExpanded ? (
                      <ChevronDown className="h-3 w-3 text-gray-400" />
                    ) : (
                      <ChevronRight className="h-3 w-3 text-gray-400" />
                    )
                  )}
                </button>
                {/* Sub-subcategories */}
                {isSubExpanded && subData.subSubcategories && Object.entries(subData.subSubcategories).map(([subSubName, subSubData]) => (
                  <div key={`${subcategoryKey}::${subSubName}`} className="ml-4 mt-1">
                    <button
                      onClick={() => onCategoryFilter(subSubName)}
                      className="w-full text-left px-2 py-1 text-xs rounded-md transition-colors flex items-center text-gray-500 hover:bg-gray-50 hover:text-gray-700"
                    >
                      <Hash className="h-3 w-3 mr-2 text-gray-400" />
                      <span className="truncate">{subSubName}</span>
                      <Badge variant="outline" className="ml-2 text-[9px] px-1 py-0 h-3">
                        {subSubData.count}
                      </Badge>
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      );
    });
  };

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
      className="bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100 border-r border-gray-200 flex flex-col shadow-lg"
      style={{ width }}
    >
      {/* Header */}
      <div className="p-4 border-b border-purple-200 bg-gradient-to-r from-purple-100 to-blue-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-purple-900">Knowledge Base</h2>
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
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-purple-400 h-3 w-3" />
          <Input
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-8 h-8 text-sm border-purple-200 focus:border-purple-400 bg-white/80 backdrop-blur-sm focus:bg-white focus:ring-2 focus:ring-purple-200"
          />
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4 bg-[#464749] pl-[5px] pr-[5px] text-left text-[17px] font-semibold text-[#ffffff]">
          
          {/* Quick Access */}
          <div>
            <h3 className="text-xs font-medium text-purple-600 mb-2 uppercase tracking-wide">Quick Access</h3>
            <div className="space-y-1">
              <button
                onClick={() => onCategoryFilter('')}
                className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-all duration-200 ${
                  selectedCategory === '' 
                    ? 'bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800 shadow-sm' 
                    : 'text-gray-600 hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 hover:text-purple-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>All Items</span>
                  <span className="text-xs text-gray-400">{allItems}</span>
                </div>
              </button>
              
              <button
                onClick={() => onCategoryFilter('active')}
                className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-all duration-200 ${
                  selectedCategory === 'active' 
                    ? 'bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800 shadow-sm' 
                    : 'text-gray-600 hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 hover:text-purple-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Active</span>
                  <span className="text-xs text-gray-400">{activeItems}</span>
                </div>
              </button>
              
              <button
                onClick={() => onCategoryFilter('favorites')}
                className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-all duration-200 ${
                  selectedCategory === 'favorites' 
                    ? 'bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800 shadow-sm' 
                    : 'text-gray-600 hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 hover:text-purple-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Favorites</span>
                  <span className="text-xs text-gray-400">{favoriteItems}</span>
                </div>
              </button>
            </div>
          </div>

          {/* Hierarchical Categories */}
          <div>
            <h3 className="text-xs font-medium text-purple-600 mb-2 uppercase tracking-wide">Categories</h3>
            <div className="space-y-1">
              {renderHierarchicalCategories()}
            </div>
          </div>
        </div>
      </ScrollArea>
      {/* Footer */}
      <div className="p-3 border-t border-purple-200 bg-gradient-to-r from-purple-100 to-blue-100">
        <Button
          onClick={onAddNew}
          size="sm"
          className="w-full justify-start h-8 text-sm bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white shadow-md border-0"
        >
          <Plus className="h-3 w-3 mr-2" />
          Add New Item
        </Button>
      </div>
    </div>
  );
}