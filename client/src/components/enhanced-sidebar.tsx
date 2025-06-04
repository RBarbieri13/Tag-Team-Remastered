import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { 
  Brain, 
  Star, 
  Archive,
  Search,
  ChevronDown,
  ChevronRight,
  Globe,
  Video,
  FileText,
  Code,
  Lightbulb,
  Database,
  Plus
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

const getCategoryIcon = (categoryName: string) => {
  const name = categoryName.toLowerCase();
  if (name.includes('ai') || name.includes('tools')) return Brain;
  if (name.includes('video')) return Video;
  if (name.includes('documentation') || name.includes('docs')) return FileText;
  if (name.includes('programming') || name.includes('code')) return Code;
  if (name.includes('design')) return Lightbulb;
  if (name.includes('database')) return Database;
  return Globe;
};

export function EnhancedSidebar({
  items,
  onCategoryFilter,
  selectedCategory,
  onQuickSearch,
  onAddNew,
  isCollapsed,
  width
}: EnhancedSidebarProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch categories
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const starredItems = items.filter(item => item.favorite);

  const toggleCategory = useCallback((categoryName: string) => {
    const newExpanded = new Set(expandedCategories);
    if (expandedCategories.has(categoryName)) {
      newExpanded.delete(categoryName);
    } else {
      newExpanded.add(categoryName);
    }
    setExpandedCategories(newExpanded);
  }, [expandedCategories]);

  if (isCollapsed) {
    return (
      <div className="w-16 h-full bg-gradient-to-b from-gray-50 to-gray-100 border-r border-gray-200 flex flex-col items-center py-4">
        <Button
          onClick={onAddNew}
          size="sm"
          className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 mb-4"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div 
      className="h-full bg-gradient-to-b from-gray-50 to-gray-100 border-r border-gray-200 flex flex-col"
      style={{ width }}
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Knowledge Hub</h2>
        
        {/* Search */}
        <div className="relative mb-4">
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 bg-blue-500 rounded flex items-center justify-center shadow-sm w-4 h-4">
            <Search className="text-white w-2 h-2" />
          </div>
          <Input
            placeholder="Search knowledge items..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              onQuickSearch(e.target.value);
            }}
            className="bg-white/90 border-gray-200/50 focus:border-blue-400 focus:ring-1 focus:ring-blue-200 shadow-sm text-gray-900 placeholder-gray-500 backdrop-blur-sm pl-10 h-8 text-sm"
          />
        </div>

        {/* Add New Button */}
        <Button
          onClick={onAddNew}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          size="sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Knowledge Item
        </Button>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* Quick Access */}
          <div>
            <h3 className="font-medium text-gray-700 uppercase tracking-wide px-1 text-xs mb-2">Navigation</h3>
            <div className="space-y-1">
              <button
                onClick={() => onCategoryFilter('')}
                className={`flex items-center justify-between w-full text-left rounded-md transition-all duration-150 px-3 py-2 h-8 ${
                  selectedCategory === '' 
                    ? 'bg-white/90 text-gray-900 border border-gray-200/50 shadow-sm backdrop-blur-sm' 
                    : 'hover:bg-white/60 text-gray-700 hover:shadow-sm'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <div className="bg-blue-500 rounded flex items-center justify-center shadow-sm w-4 h-4">
                    <Archive className="text-white h-2 w-2" />
                  </div>
                  <span className="font-medium text-sm">All Items</span>
                </div>
                <Badge variant="secondary" className="bg-gray-100 text-gray-700 border-gray-200 text-xs">
                  {items.length}
                </Badge>
              </button>
              
              <button
                onClick={() => onCategoryFilter('favorites')}
                className="flex items-center justify-between w-full text-left rounded-md hover:bg-white/60 transition-all duration-150 text-gray-700 hover:shadow-sm px-3 py-2 h-8"
              >
                <div className="flex items-center space-x-2">
                  <div className="bg-amber-500 rounded flex items-center justify-center shadow-sm w-4 h-4">
                    <Star className="text-white h-2 w-2" />
                  </div>
                  <span className="font-medium text-sm">Starred Items</span>
                </div>
                <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-amber-200 text-xs">
                  {starredItems.length}
                </Badge>
              </button>
            </div>
          </div>

          {/* AI Generated Categories with Expand/Collapse */}
          <div>
            <h3 className="text-xs font-medium text-gray-700 mb-2 uppercase tracking-wide px-1">AI Categories</h3>
            <div className="space-y-1">
              {categories.map((category) => {
                const IconComponent = getCategoryIcon(category.name);
                const isExpanded = expandedCategories.has(category.name);
                const categoryItems = items.filter(item => item.category === category.name);
                const isAICategory = category.name.includes('AI');
                
                return (
                  <div key={category.name}>
                    {/* Category Header with Expand/Collapse */}
                    <button
                      onClick={() => toggleCategory(category.name)}
                      className={`flex items-center justify-between w-full text-left rounded-md transition-all duration-150 group px-3 py-2 h-8 ${
                        selectedCategory === category.name 
                          ? 'bg-white/90 text-gray-900 border border-gray-200/50 shadow-sm backdrop-blur-sm' 
                          : 'hover:bg-white/60 text-gray-700 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        {/* Expand/Collapse Chevron */}
                        <div className="flex items-center justify-center w-4 h-4">
                          {isExpanded ? (
                            <ChevronDown className="text-gray-500 group-hover:text-gray-700 transition-colors h-3 w-3" />
                          ) : (
                            <ChevronRight className="text-gray-500 group-hover:text-gray-700 transition-colors h-3 w-3" />
                          )}
                        </div>
                        
                        {/* Category Icon */}
                        <div className={`${isAICategory ? 'bg-gradient-to-br from-purple-500 to-indigo-600' : 'bg-gradient-to-br from-blue-500 to-cyan-600'} rounded flex items-center justify-center shadow-sm w-4 h-4`}>
                          <IconComponent className="text-white h-2 w-2" />
                        </div>
                        
                        <span className="font-medium truncate text-sm">
                          {category.name}
                        </span>
                      </div>
                      
                      <Badge 
                        variant="secondary" 
                        className={`${isAICategory ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-blue-100 text-blue-700 border-blue-200'} flex-shrink-0 text-xs`}
                      >
                        {category.count}
                      </Badge>
                    </button>
                    
                    {/* Expanded Items List */}
                    {isExpanded && categoryItems.length > 0 && (
                      <div className="ml-6 mt-1 space-y-1 border-l-2 border-gray-100 pl-3">
                        {categoryItems.slice(0, 8).map((item) => {
                          const isSelected = selectedCategory === `${category.name}/${item.subCategory || 'uncategorized'}`;
                          const logoUrl = item.url ? `https://www.google.com/s2/favicons?domain=${new URL(item.url).hostname}&sz=16` : null;
                          
                          return (
                            <button
                              key={item.id}
                              onClick={() => onCategoryFilter(`${category.name}/${item.subCategory || 'uncategorized'}`)}
                              className={`flex items-center w-full text-left rounded-md transition-all duration-150 group px-2 py-1.5 h-7 ${
                                isSelected 
                                  ? 'bg-white/80 text-gray-900 border border-gray-200/30 shadow-sm' 
                                  : 'hover:bg-white/40 text-gray-600 hover:text-gray-800'
                              }`}
                            >
                              <div className="flex items-center space-x-1.5">
                                {/* Item Icon/Favicon */}
                                <div className="flex items-center justify-center w-3 h-3">
                                  {logoUrl ? (
                                    <img 
                                      src={logoUrl} 
                                      alt="" 
                                      className="rounded-sm w-3 h-3"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-1 h-1 bg-gray-400 rounded-full" />
                                  )}
                                </div>
                                
                                <span className="truncate font-normal text-xs">
                                  {item.name || new URL(item.url).hostname.replace('www.', '')}
                                </span>
                                
                                {item.favorite && (
                                  <Star className="text-amber-500 flex-shrink-0 h-2.5 w-2.5" fill="currentColor" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                        
                        {categoryItems.length > 8 && (
                          <button
                            onClick={() => onCategoryFilter(category.name)}
                            className="flex items-center w-full text-left rounded-md transition-all duration-150 text-gray-500 hover:text-gray-700 hover:bg-white/30 px-2 py-1.5 h-7"
                          >
                            <span className="text-xs italic">
                              +{categoryItems.length - 8} more items...
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}