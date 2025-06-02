import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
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
  Archive,
  Home,
  Zap,
  Wrench,
  BarChart3,
  FolderOpen,
  Hash
} from "lucide-react";
import type { KnowledgeItem } from "@shared/schema";

interface TwoLevelSidebarProps {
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

type MainSection = 'knowledge-hub' | 'productivity' | 'tools' | 'settings';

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

export function TwoLevelSidebar({
  items,
  onCategoryFilter,
  selectedCategory,
  onQuickSearch,
  onAddNew,
  isCollapsed,
  onToggleCollapse,
  width,
  onWidthChange
}: TwoLevelSidebarProps) {
  const [activeMainSection, setActiveMainSection] = useState<MainSection>('knowledge-hub');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch categories
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Get starred and recent items
  const starredItems = items.filter(item => item.favorite).slice(0, 5);
  const recentItems = items
    .sort((a, b) => new Date(b.dateAdded || 0).getTime() - new Date(a.dateAdded || 0).getTime())
    .slice(0, 6);

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(category)) {
      newExpanded.delete(category);
    } else {
      newExpanded.add(category);
    }
    setExpandedCategories(newExpanded);
  };

  const mainSections = [
    {
      id: 'knowledge-hub' as MainSection,
      icon: Database,
      label: 'Knowledge Hub',
      tooltip: 'Knowledge Hub'
    },
    {
      id: 'productivity' as MainSection,
      icon: TrendingUp,
      label: 'Productivity',
      tooltip: 'Productivity'
    },
    {
      id: 'tools' as MainSection,
      icon: Wrench,
      label: 'New Tools',
      tooltip: 'New Tools'
    },
    {
      id: 'settings' as MainSection,
      icon: Settings,
      label: 'Settings',
      tooltip: 'Settings'
    }
  ];

  const renderKnowledgeHubContent = () => (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
        <Input
          placeholder="Search knowledge items..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-white border-gray-300 focus:border-blue-500 focus:ring-blue-500"
        />
      </div>

      {/* Quick Access */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-3 uppercase tracking-wide">Quick Access</h3>
        <div className="space-y-1">
          <button
            onClick={() => onCategoryFilter('')}
            className={`flex items-center justify-between w-full text-left p-3 rounded-lg transition-colors ${
              selectedCategory === '' 
                ? 'bg-blue-100 text-blue-900 border border-blue-200' 
                : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <div className="flex items-center space-x-3">
              <Archive className="h-4 w-4" />
              <span className="text-sm font-medium">All Items</span>
            </div>
            <Badge variant="secondary" className="bg-gray-200 text-gray-700 text-xs">
              {items.length}
            </Badge>
          </button>
          
          <button
            onClick={() => onCategoryFilter('favorites')}
            className="flex items-center space-x-3 w-full text-left p-3 rounded-lg hover:bg-gray-100 transition-colors text-gray-700"
          >
            <Star className="h-4 w-4 text-yellow-500" />
            <span className="text-sm font-medium">Starred Items</span>
            <Badge variant="secondary" className="bg-gray-200 text-gray-700 text-xs ml-auto">
              {starredItems.length}
            </Badge>
          </button>
        </div>
      </div>

      {/* Categories */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-3 uppercase tracking-wide">Categories</h3>
        <div className="space-y-1">
          {categories.map((category) => {
            const IconComponent = getCategoryIcon(category.name);
            const isExpanded = expandedCategories.has(category.name);
            const categoryItems = items.filter(item => item.category === category.name);
            
            return (
              <div key={category.name}>
                <button
                  onClick={() => toggleCategory(category.name)}
                  className={`flex items-center justify-between w-full text-left p-3 rounded-lg transition-colors ${
                    selectedCategory === category.name
                      ? 'bg-blue-100 text-blue-900 border border-blue-200' 
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <IconComponent className="h-4 w-4" />
                    <span className="text-sm font-medium">{category.name}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="bg-gray-200 text-gray-700 text-xs">
                      {category.count}
                    </Badge>
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronRight className="h-3 w-3" />
                    )}
                  </div>
                </button>
                
                {isExpanded && (
                  <div className="ml-7 mt-1 space-y-1">
                    {categoryItems.slice(0, 8).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => onQuickSearch(item.name || '')}
                        className="flex items-center space-x-2 w-full text-left p-2 rounded-md hover:bg-gray-50 transition-colors text-gray-600"
                      >
                        <Hash className="h-3 w-3" />
                        <span className="text-xs truncate">{item.name}</span>
                        {item.favorite && <Star className="h-3 w-3 text-yellow-500 ml-auto" />}
                      </button>
                    ))}
                    {categoryItems.length > 8 && (
                      <button
                        onClick={() => onCategoryFilter(category.name)}
                        className="text-xs text-blue-600 hover:text-blue-800 ml-5 p-1"
                      >
                        View all {categoryItems.length} items →
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Items */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-3 uppercase tracking-wide">Recent</h3>
        <div className="space-y-1">
          {recentItems.slice(0, 5).map((item) => {
            const IconComponent = getCategoryIcon(item.category || 'general');
            return (
              <button
                key={item.id}
                onClick={() => onQuickSearch(item.name || '')}
                className="flex items-center space-x-3 w-full text-left p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-700"
              >
                <IconComponent className="h-3 w-3" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium truncate">{item.name}</div>
                  <div className="text-xs text-gray-500 truncate">{item.category}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderProductivityContent = () => (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-gray-700 mb-3 uppercase tracking-wide">Productivity Tools</h3>
      <div className="space-y-2">
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm font-medium text-gray-700">Analytics Dashboard</div>
          <div className="text-xs text-gray-500">View knowledge base insights</div>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm font-medium text-gray-700">Export Tools</div>
          <div className="text-xs text-gray-500">Export your data</div>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm font-medium text-gray-700">Bulk Operations</div>
          <div className="text-xs text-gray-500">Manage multiple items</div>
        </div>
      </div>
    </div>
  );

  const renderToolsContent = () => (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-gray-700 mb-3 uppercase tracking-wide">AI Tools</h3>
      <div className="space-y-2">
        <button
          onClick={onAddNew}
          className="flex items-center space-x-3 w-full text-left p-3 rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors text-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span className="text-sm font-medium">Add Knowledge Item</span>
        </button>
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm font-medium text-gray-700">ML Recommendations</div>
          <div className="text-xs text-gray-500">AI-powered content suggestions</div>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm font-medium text-gray-700">Smart Categorization</div>
          <div className="text-xs text-gray-500">Auto-categorize items</div>
        </div>
      </div>
    </div>
  );

  const renderSettingsContent = () => (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-gray-700 mb-3 uppercase tracking-wide">System Settings</h3>
      <div className="space-y-2">
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm font-medium text-gray-700">API Configuration</div>
          <div className="text-xs text-gray-500">Manage API keys</div>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm font-medium text-gray-700">Import/Export</div>
          <div className="text-xs text-gray-500">Data management</div>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm font-medium text-gray-700">Preferences</div>
          <div className="text-xs text-gray-500">Customize your experience</div>
        </div>
      </div>
    </div>
  );

  const renderMainContent = () => {
    switch (activeMainSection) {
      case 'knowledge-hub':
        return renderKnowledgeHubContent();
      case 'productivity':
        return renderProductivityContent();
      case 'tools':
        return renderToolsContent();
      case 'settings':
        return renderSettingsContent();
      default:
        return renderKnowledgeHubContent();
    }
  };

  return (
    <div className="flex h-full">
      {/* Outer Icon Strip */}
      <div className="w-16 bg-gray-700 border-r border-gray-600 flex flex-col items-center py-4 space-y-2">
        {mainSections.map((section) => {
          const Icon = section.icon;
          const isActive = activeMainSection === section.id;
          
          return (
            <button
              key={section.id}
              onClick={() => setActiveMainSection(section.id)}
              className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200 ${
                isActive 
                  ? 'bg-blue-600 text-white shadow-lg' 
                  : 'text-gray-300 hover:text-white hover:bg-gray-600'
              }`}
              title={section.tooltip}
            >
              <Icon className="h-5 w-5" />
            </button>
          );
        })}
      </div>

      {/* Main Navigation Area */}
      <div 
        className="bg-gray-300 border-r border-gray-400"
        style={{ width: `${width - 64}px` }}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-400 bg-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-800">
              {mainSections.find(s => s.id === activeMainSection)?.label}
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleCollapse}
              className="w-8 h-8 p-0 text-gray-600 hover:text-gray-800 hover:bg-gray-300"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <ScrollArea className="h-[calc(100vh-200px)]">
          <div className="p-4">
            {renderMainContent()}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-4 border-t border-gray-400 bg-gray-200">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xs">TT</span>
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium text-gray-800">TagTeam</div>
              <div className="text-xs text-gray-600">Knowledge Hub</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}