import { useState, useCallback, useRef, useEffect } from "react";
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
  Hash,
  GripVertical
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
  const [isResizing, setIsResizing] = useState(false);
  const [localWidth, setLocalWidth] = useState(width);
  const resizeRef = useRef<HTMLDivElement>(null);

  // Handle resize functionality
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing) return;
    
    const newWidth = Math.min(Math.max(280, e.clientX), 600); // Min 280px, max 600px
    setLocalWidth(newWidth);
    onWidthChange(newWidth);
  }, [isResizing, onWidthChange]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);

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
      tooltip: 'Knowledge Hub',
      color: 'from-blue-500 to-blue-600',
      hoverColor: 'from-blue-600 to-blue-700'
    },
    {
      id: 'productivity' as MainSection,
      icon: TrendingUp,
      label: 'Productivity',
      tooltip: 'Productivity',
      color: 'from-green-500 to-green-600',
      hoverColor: 'from-green-600 to-green-700'
    },
    {
      id: 'tools' as MainSection,
      icon: Wrench,
      label: 'New Tools',
      tooltip: 'New Tools',
      color: 'from-purple-500 to-purple-600',
      hoverColor: 'from-purple-600 to-purple-700'
    },
    {
      id: 'settings' as MainSection,
      icon: Settings,
      label: 'Settings',
      tooltip: 'Settings',
      color: 'from-orange-500 to-orange-600',
      hoverColor: 'from-orange-600 to-orange-700'
    }
  ];

  const renderKnowledgeHubContent = () => (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <div className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 bg-blue-600 rounded flex items-center justify-center">
          <Search className="w-2 h-2 text-white" />
        </div>
        <Input
          placeholder="Search knowledge items..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-white border-blue-200 focus:border-blue-400 focus:ring-blue-300 shadow-sm text-blue-900 placeholder-blue-400"
        />
      </div>

      {/* Quick Access */}
      <div>
        <h3 className="text-xs font-medium text-blue-700 mb-3 uppercase tracking-wide">Navigation</h3>
        <div className="space-y-1">
          <button
            onClick={() => onCategoryFilter('')}
            className={`flex items-center justify-between w-full text-left p-3 rounded-lg transition-colors ${
              selectedCategory === '' 
                ? 'bg-white text-blue-700 border border-blue-300 shadow-sm' 
                : 'hover:bg-white/50 text-blue-600'
            }`}
          >
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 bg-blue-600 rounded flex items-center justify-center">
                <Archive className="h-2 w-2 text-white" />
              </div>
              <span className="text-sm font-medium">All Items</span>
            </div>
            <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs border-blue-200">
              {items.length}
            </Badge>
          </button>
          
          <button
            onClick={() => onCategoryFilter('favorites')}
            className="flex items-center justify-between w-full text-left p-3 rounded-lg hover:bg-white/50 transition-colors text-blue-600"
          >
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 bg-amber-500 rounded flex items-center justify-center">
                <Star className="h-2 w-2 text-white" />
              </div>
              <span className="text-sm font-medium">Starred Items</span>
            </div>
            <Badge variant="secondary" className="bg-amber-100 text-amber-700 text-xs border-amber-200">
              {starredItems.length}
            </Badge>
          </button>
        </div>
      </div>

      {/* AI Generated Categories */}
      <div>
        <h3 className="text-xs font-medium text-blue-700 mb-3 uppercase tracking-wide">AI Categories</h3>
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
                      ? 'bg-white text-blue-700 border border-blue-300 shadow-sm' 
                      : 'hover:bg-white/50 text-blue-600'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-4 h-4 bg-blue-600 rounded flex items-center justify-center">
                      <IconComponent className="h-2 w-2 text-white" />
                    </div>
                    <span className="text-sm font-medium">{category.name}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs border-blue-200">
                      {category.count}
                    </Badge>
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3 text-blue-400" />
                    ) : (
                      <ChevronRight className="h-3 w-3 text-blue-400" />
                    )}
                  </div>
                </button>
                
                {isExpanded && (
                  <div className="ml-6 mt-1 space-y-1">
                    {categoryItems.slice(0, 8).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => onQuickSearch(item.name || '')}
                        className="flex items-center space-x-2 w-full text-left p-2 rounded-lg hover:bg-white/30 transition-colors text-blue-600"
                      >
                        <Hash className="h-3 w-3" />
                        <span className="text-xs font-medium truncate">{item.name}</span>
                        {item.favorite && <Star className="h-3 w-3 text-amber-500 ml-auto" />}
                      </button>
                    ))}
                    {categoryItems.length > 8 && (
                      <button
                        onClick={() => onCategoryFilter(category.name)}
                        className="text-xs text-blue-700 hover:text-blue-900 ml-5 p-1 font-medium"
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
    <div className="flex h-full relative">
      {/* Outer Icon Strip */}
      <div className="w-16 bg-gradient-to-b from-blue-50 to-blue-100 border-r border-blue-200 flex flex-col items-center py-6 space-y-3 shadow-sm">
        {/* Logo area */}
        <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center mb-4 shadow-lg">
          <span className="text-white font-bold text-sm">T</span>
        </div>
        
        {mainSections.map((section) => {
          const Icon = section.icon;
          const isActive = activeMainSection === section.id;
          
          return (
            <button
              key={section.id}
              onClick={() => setActiveMainSection(section.id)}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 ${
                isActive 
                  ? 'bg-blue-600 text-white shadow-lg' 
                  : 'text-blue-400 hover:text-blue-600 hover:bg-blue-200'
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
        className="bg-gradient-to-br from-blue-50 to-blue-100 border-r border-blue-200 relative"
        style={{ width: `${localWidth - 64}px` }}
      >
        {/* Header */}
        <div className="p-6 border-b border-blue-200 bg-gradient-to-r from-blue-100 to-blue-50 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-blue-900 tracking-tight">
              {mainSections.find(s => s.id === activeMainSection)?.label}
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleCollapse}
              className="w-8 h-8 p-0 text-blue-600 hover:text-blue-800 hover:bg-blue-200 rounded-lg"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <ScrollArea className="h-[calc(100vh-200px)]">
          <div className="p-6">
            {renderMainContent()}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-6 border-t border-blue-200 bg-gradient-to-r from-blue-100 to-blue-50 shadow-inner">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-sm">TT</span>
            </div>
            <div className="flex-1">
              <div className="text-sm font-semibold text-blue-900 tracking-tight">TagTeam</div>
              <div className="text-xs text-blue-600">Knowledge Hub</div>
            </div>
          </div>
        </div>
      </div>

      {/* Resize Handle */}
      <div
        ref={resizeRef}
        onMouseDown={handleMouseDown}
        className={`w-1 bg-blue-200 hover:bg-blue-400 cursor-col-resize transition-all duration-200 relative group ${
          isResizing ? 'bg-blue-400 w-2' : ''
        }`}
      >
        <div className="absolute inset-y-0 -left-1 -right-1 flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <GripVertical className="h-4 w-4 text-gray-600" />
          </div>
        </div>
        {/* Visual feedback when resizing */}
        {isResizing && (
          <div className="absolute top-1/2 -translate-y-1/2 -right-16 bg-gray-800 text-white px-2 py-1 rounded text-xs font-mono">
            {Math.round(localWidth)}px
          </div>
        )}
      </div>
    </div>
  );
}