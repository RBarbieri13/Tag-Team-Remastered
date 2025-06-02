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
        <div className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
          <Search className="w-3 h-3 text-white" />
        </div>
        <Input
          placeholder="Search knowledge items..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-12 bg-white border-gray-300 focus:border-blue-500 focus:ring-blue-500 shadow-sm font-medium text-gray-800 placeholder-gray-500"
        />
      </div>

      {/* Quick Access */}
      <div>
        <h3 className="text-base font-black text-gray-800 mb-4 uppercase tracking-wide font-sans">⚡ Quick Access</h3>
        <div className="space-y-2">
          <button
            onClick={() => onCategoryFilter('')}
            className={`flex items-center justify-between w-full text-left p-3 rounded-xl transition-all duration-200 shadow-sm ${
              selectedCategory === '' 
                ? 'bg-gradient-to-r from-blue-100 to-blue-50 text-blue-900 border-2 border-blue-200 shadow-md' 
                : 'hover:bg-gray-100 text-gray-700 hover:shadow-md'
            }`}
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Archive className="h-4 w-4 text-white" />
              </div>
              <span className="text-base font-bold text-gray-800">All Items</span>
            </div>
            <Badge className="bg-gradient-to-r from-gray-200 to-gray-300 text-gray-800 text-xs font-bold shadow-sm">
              {items.length}
            </Badge>
          </button>
          
          <button
            onClick={() => onCategoryFilter('favorites')}
            className="flex items-center justify-between w-full text-left p-3 rounded-xl hover:bg-gray-100 transition-all duration-200 text-gray-700 hover:shadow-md"
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 rounded-xl flex items-center justify-center shadow-lg">
                <Star className="h-4 w-4 text-white" />
              </div>
              <span className="text-base font-bold text-gray-800">Starred Items</span>
            </div>
            <Badge className="bg-gradient-to-r from-yellow-200 to-yellow-300 text-yellow-800 text-xs font-bold shadow-sm">
              {starredItems.length}
            </Badge>
          </button>
        </div>
      </div>

      {/* Categories */}
      <div>
        <h3 className="text-base font-black text-gray-800 mb-4 uppercase tracking-wide font-sans">🗂️ Categories</h3>
        <div className="space-y-2">
          {categories.map((category) => {
            const IconComponent = getCategoryIcon(category.name);
            const isExpanded = expandedCategories.has(category.name);
            const categoryItems = items.filter(item => item.category === category.name);
            
            // Color mapping for different categories
            const categoryColors = {
              'AI Tools': 'from-blue-400 via-purple-500 to-pink-500',
              'Videos': 'from-red-400 via-pink-500 to-purple-500',
              'Documentation': 'from-green-400 via-emerald-500 to-teal-500',
              'Programming': 'from-indigo-400 via-blue-500 to-cyan-500',
              'Design': 'from-pink-400 via-rose-500 to-orange-500',
              'Business': 'from-yellow-400 via-orange-500 to-red-500',
              'Other': 'from-gray-400 via-slate-500 to-gray-600'
            };
            
            const gradientClass = categoryColors[category.name as keyof typeof categoryColors] || categoryColors['Other'];
            
            return (
              <div key={category.name}>
                <button
                  onClick={() => toggleCategory(category.name)}
                  className={`flex items-center justify-between w-full text-left p-3 rounded-xl transition-all duration-200 shadow-sm ${
                    selectedCategory === category.name
                      ? 'bg-gradient-to-r from-blue-100 to-blue-50 text-blue-900 border-2 border-blue-200 shadow-md' 
                      : 'hover:bg-gray-100 text-gray-700 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 bg-gradient-to-r ${gradientClass} rounded-xl flex items-center justify-center shadow-lg`}>
                      <IconComponent className="h-4 w-4 text-white" />
                    </div>
                    <span className="text-base font-bold text-gray-800">{category.name}</span>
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
        <h3 className="text-base font-black text-gray-800 mb-4 uppercase tracking-wide font-sans">🕒 Recent Items</h3>
        <div className="space-y-2">
          {recentItems.slice(0, 5).map((item) => {
            const IconComponent = getCategoryIcon(item.category || 'general');
            
            // Dynamic color for recent items based on category
            const categoryColors = {
              'AI Tools': 'from-blue-400 to-purple-500',
              'Videos': 'from-red-400 to-pink-500',
              'Documentation': 'from-green-400 to-teal-500',
              'Programming': 'from-indigo-400 to-cyan-500',
              'Design': 'from-pink-400 to-orange-500',
              'Business': 'from-yellow-400 to-red-500',
              'Other': 'from-gray-400 to-slate-600'
            };
            
            const gradientClass = categoryColors[item.category as keyof typeof categoryColors] || categoryColors['Other'];
            
            return (
              <button
                key={item.id}
                onClick={() => onQuickSearch(item.name || '')}
                className="flex items-center space-x-3 w-full text-left p-3 rounded-xl hover:bg-gradient-to-r hover:from-gray-50 hover:to-blue-50 transition-all duration-200 text-gray-700 hover:shadow-md"
              >
                <div className={`w-7 h-7 bg-gradient-to-r ${gradientClass} rounded-lg flex items-center justify-center shadow-md`}>
                  <IconComponent className="h-3 w-3 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-gray-800 truncate">{item.name}</div>
                  <div className="text-xs font-medium text-gray-600 truncate">{item.category}</div>
                </div>
                {item.favorite && (
                  <div className="w-5 h-5 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                    <Star className="h-2 w-2 text-white" />
                  </div>
                )}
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
      <div className="w-16 bg-gradient-to-b from-gray-800 via-gray-700 to-gray-800 border-r border-gray-600 flex flex-col items-center py-6 space-y-3 shadow-xl relative">
        {/* Decorative gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-purple-500/10 pointer-events-none"></div>
        
        {/* Logo area */}
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg mb-2 relative">
          <span className="text-white font-black text-lg font-mono">T</span>
          <div className="absolute inset-0 bg-white/20 rounded-2xl blur-sm"></div>
        </div>
        
        {mainSections.map((section) => {
          const Icon = section.icon;
          const isActive = activeMainSection === section.id;
          
          return (
            <button
              key={section.id}
              onClick={() => setActiveMainSection(section.id)}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 relative group ${
                isActive 
                  ? `bg-gradient-to-br ${section.color} text-white shadow-xl scale-110 ring-2 ring-white/30` 
                  : `text-gray-300 hover:text-white hover:bg-gradient-to-br ${section.hoverColor} hover:shadow-lg hover:scale-105`
              }`}
              title={section.tooltip}
            >
              <Icon className="h-6 w-6 relative z-10" />
              {isActive && (
                <div className="absolute inset-0 bg-white/20 rounded-2xl blur-sm"></div>
              )}
              {/* Pulse animation for active state */}
              {isActive && (
                <div className="absolute inset-0 bg-white/10 rounded-2xl animate-pulse"></div>
              )}
            </button>
          );
        })}
        
        {/* Decorative elements */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 w-8 h-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full opacity-50"></div>
      </div>

      {/* Main Navigation Area */}
      <div 
        className="bg-gradient-to-br from-gray-300 via-gray-250 to-gray-300 border-r border-gray-400 relative"
        style={{ width: `${localWidth - 64}px` }}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-400 bg-gradient-to-r from-gray-200 to-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-black text-gray-800 tracking-tight font-sans">
              {mainSections.find(s => s.id === activeMainSection)?.label}
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleCollapse}
              className="w-8 h-8 p-0 text-gray-600 hover:text-gray-800 hover:bg-gray-300 rounded-xl"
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
        <div className="p-4 border-t border-gray-400 bg-gradient-to-r from-gray-200 to-gray-100 shadow-inner">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg relative">
              <span className="text-white font-black text-sm font-mono">TT</span>
              <div className="absolute inset-0 bg-white/20 rounded-xl blur-sm"></div>
            </div>
            <div className="flex-1">
              <div className="text-sm font-black text-gray-800 tracking-wide font-sans">TagTeam</div>
              <div className="text-xs font-semibold text-gray-600 tracking-wider">Knowledge Hub</div>
            </div>
          </div>
        </div>
      </div>

      {/* Resize Handle */}
      <div
        ref={resizeRef}
        onMouseDown={handleMouseDown}
        className={`w-1 bg-gray-400 hover:bg-blue-500 cursor-col-resize transition-all duration-200 relative group ${
          isResizing ? 'bg-blue-500 w-2' : ''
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