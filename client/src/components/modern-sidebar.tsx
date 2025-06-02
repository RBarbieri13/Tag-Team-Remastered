import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Brain, 
  Star, 
  Clock, 
  Folder, 
  Tag, 
  TrendingUp, 
  Settings, 
  Plus,
  Search,
  Filter,
  ChevronDown,
  ChevronRight,
  Database,
  Globe,
  Video,
  FileText,
  Code,
  Lightbulb,
  Bookmark,
  Target,
  Users,
  Archive
} from "lucide-react";
import type { KnowledgeItem } from "@shared/schema";

interface ModernSidebarProps {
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

export function ModernSidebar({
  items,
  onCategoryFilter,
  selectedCategory,
  onQuickSearch,
  onAddNew,
  isCollapsed,
  onToggleCollapse,
  width,
  onWidthChange
}: ModernSidebarProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['starred', 'recent', 'categories'])
  );

  // Fetch categories
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Get starred and recent items
  const starredItems = items.filter(item => item.favorite).slice(0, 5);
  const recentItems = items
    .sort((a, b) => new Date(b.dateAdded || 0).getTime() - new Date(a.dateAdded || 0).getTime())
    .slice(0, 6);

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  const isSelected = (category: string) => selectedCategory === category;

  if (isCollapsed) {
    return (
      <div className="w-16 bg-slate-800 border-r border-slate-700 flex flex-col items-center py-4 space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className="w-10 h-10 p-0 text-slate-300 hover:text-white hover:bg-slate-700"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        
        <Separator className="bg-slate-700 w-8" />
        
        <Button
          variant="ghost"
          size="sm"
          onClick={onAddNew}
          className="w-10 h-10 p-0 text-slate-300 hover:text-white hover:bg-slate-700"
        >
          <Plus className="h-4 w-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          className="w-10 h-10 p-0 text-slate-300 hover:text-white hover:bg-slate-700"
        >
          <Star className="h-4 w-4" />
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          className="w-10 h-10 p-0 text-slate-300 hover:text-white hover:bg-slate-700"
        >
          <Clock className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div 
      className="bg-slate-800 border-r border-slate-700 flex flex-col"
      style={{ width: `${width}px` }}
    >
      {/* Header */}
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Navigation</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="w-8 h-8 p-0 text-slate-300 hover:text-white hover:bg-slate-700"
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>
        
        <Button
          onClick={onAddNew}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Knowledge Item
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          
          {/* Starred Section */}
          <div>
            <button
              onClick={() => toggleSection('starred')}
              className="flex items-center justify-between w-full text-left mb-3 group"
            >
              <div className="flex items-center space-x-2">
                <Star className="h-4 w-4 text-yellow-400" />
                <span className="text-sm font-medium text-slate-200 group-hover:text-white">
                  Starred
                </span>
              </div>
              {expandedSections.has('starred') ? (
                <ChevronDown className="h-3 w-3 text-slate-400" />
              ) : (
                <ChevronRight className="h-3 w-3 text-slate-400" />
              )}
            </button>
            
            {expandedSections.has('starred') && (
              <div className="space-y-1 ml-6">
                {starredItems.length > 0 ? (
                  starredItems.map((item) => {
                    const IconComponent = getCategoryIcon(item.category || 'general');
                    return (
                      <button
                        key={item.id}
                        onClick={() => onQuickSearch(item.name || '')}
                        className="flex items-center space-x-3 w-full text-left p-2 rounded-lg hover:bg-slate-700 transition-colors group"
                      >
                        <div className="w-8 h-8 bg-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
                          <IconComponent className="h-4 w-4 text-slate-300" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-slate-200 group-hover:text-white truncate">
                            {item.name}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {item.category}
                          </div>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="text-xs text-slate-500 italic">No starred items</div>
                )}
              </div>
            )}
          </div>

          {/* Recent Section */}
          <div>
            <button
              onClick={() => toggleSection('recent')}
              className="flex items-center justify-between w-full text-left mb-3 group"
            >
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-blue-400" />
                <span className="text-sm font-medium text-slate-200 group-hover:text-white">
                  Recent
                </span>
              </div>
              {expandedSections.has('recent') ? (
                <ChevronDown className="h-3 w-3 text-slate-400" />
              ) : (
                <ChevronRight className="h-3 w-3 text-slate-400" />
              )}
            </button>
            
            {expandedSections.has('recent') && (
              <div className="space-y-1 ml-6">
                {recentItems.map((item) => {
                  const IconComponent = getCategoryIcon(item.category || 'general');
                  return (
                    <button
                      key={item.id}
                      onClick={() => onQuickSearch(item.name || '')}
                      className="flex items-center space-x-3 w-full text-left p-2 rounded-lg hover:bg-slate-700 transition-colors group"
                    >
                      <div className="w-8 h-8 bg-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
                        <IconComponent className="h-4 w-4 text-slate-300" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-200 group-hover:text-white truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {item.category}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Separator className="bg-slate-700" />

          {/* Categories Section */}
          <div>
            <button
              onClick={() => toggleSection('categories')}
              className="flex items-center justify-between w-full text-left mb-3 group"
            >
              <div className="flex items-center space-x-2">
                <Folder className="h-4 w-4 text-green-400" />
                <span className="text-sm font-medium text-slate-200 group-hover:text-white">
                  Categories
                </span>
              </div>
              {expandedSections.has('categories') ? (
                <ChevronDown className="h-3 w-3 text-slate-400" />
              ) : (
                <ChevronRight className="h-3 w-3 text-slate-400" />
              )}
            </button>
            
            {expandedSections.has('categories') && (
              <div className="space-y-1 ml-6">
                <button
                  onClick={() => onCategoryFilter('')}
                  className={`flex items-center justify-between w-full text-left p-2 rounded-lg transition-colors ${
                    selectedCategory === '' 
                      ? 'bg-blue-600 text-white' 
                      : 'hover:bg-slate-700 text-slate-200 hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <Archive className="h-3 w-3" />
                    <span className="text-sm">All Items</span>
                  </div>
                  <Badge variant="secondary" className="bg-slate-600 text-slate-200 text-xs">
                    {items.length}
                  </Badge>
                </button>
                
                {categories.map((category) => {
                  const IconComponent = getCategoryIcon(category.name);
                  return (
                    <button
                      key={category.name}
                      onClick={() => onCategoryFilter(category.name)}
                      className={`flex items-center justify-between w-full text-left p-2 rounded-lg transition-colors ${
                        isSelected(category.name)
                          ? 'bg-blue-600 text-white' 
                          : 'hover:bg-slate-700 text-slate-200 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <IconComponent className="h-3 w-3" />
                        <span className="text-sm truncate">{category.name}</span>
                      </div>
                      <Badge 
                        variant="secondary" 
                        className={`text-xs ${
                          isSelected(category.name)
                            ? 'bg-blue-500 text-white'
                            : 'bg-slate-600 text-slate-200'
                        }`}
                      >
                        {category.count}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Separator className="bg-slate-700" />

          {/* Quick Actions */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Target className="h-4 w-4 text-purple-400" />
              <span className="text-sm font-medium text-slate-200">Quick Actions</span>
            </div>
            
            <div className="space-y-1 ml-6">
              <button
                onClick={() => onCategoryFilter('favorites')}
                className="flex items-center space-x-2 w-full text-left p-2 rounded-lg hover:bg-slate-700 transition-colors text-slate-200 hover:text-white"
              >
                <Star className="h-3 w-3" />
                <span className="text-sm">View Favorites</span>
              </button>
              
              <button
                className="flex items-center space-x-2 w-full text-left p-2 rounded-lg hover:bg-slate-700 transition-colors text-slate-200 hover:text-white"
              >
                <Filter className="h-3 w-3" />
                <span className="text-sm">Advanced Filters</span>
              </button>
              
              <button
                className="flex items-center space-x-2 w-full text-left p-2 rounded-lg hover:bg-slate-700 transition-colors text-slate-200 hover:text-white"
              >
                <TrendingUp className="h-3 w-3" />
                <span className="text-sm">Analytics</span>
              </button>
            </div>
          </div>
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
            <Users className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium text-slate-200">Knowledge Hub</div>
            <div className="text-xs text-slate-400">Team Workspace</div>
          </div>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700"
        >
          <Settings className="h-4 w-4 mr-2" />
          Settings
        </Button>
      </div>
    </div>
  );
}