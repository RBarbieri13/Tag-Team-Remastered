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
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [adaptiveWidth, setAdaptiveWidth] = useState(width);
  const resizeRef = useRef<HTMLDivElement>(null);

  // Responsive breakpoints
  const BREAKPOINTS = {
    mobile: 768,
    tablet: 1024,
    desktop: 1280
  };

  const ADAPTIVE_WIDTHS = {
    mobile: 280,
    tablet: 320,
    desktop: 380,
    wide: 420
  };

  // Detect screen size and set responsive state
  useEffect(() => {
    const handleResize = () => {
      const screenWidth = window.innerWidth;
      const newIsMobile = screenWidth < BREAKPOINTS.mobile;
      const newIsTablet = screenWidth >= BREAKPOINTS.mobile && screenWidth < BREAKPOINTS.tablet;
      
      setIsMobile(newIsMobile);
      setIsTablet(newIsTablet);

      // Calculate adaptive width based on screen size
      let newAdaptiveWidth;
      if (newIsMobile) {
        newAdaptiveWidth = ADAPTIVE_WIDTHS.mobile;
      } else if (newIsTablet) {
        newAdaptiveWidth = ADAPTIVE_WIDTHS.tablet;
      } else if (screenWidth < 1400) {
        newAdaptiveWidth = ADAPTIVE_WIDTHS.desktop;
      } else {
        newAdaptiveWidth = ADAPTIVE_WIDTHS.wide;
      }

      setAdaptiveWidth(newAdaptiveWidth);
      
      // Update local width if not manually resized
      if (!isResizing) {
        setLocalWidth(newAdaptiveWidth);
        onWidthChange(newAdaptiveWidth);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isResizing, onWidthChange]);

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
      <div className={`relative ${isMobile ? 'mb-3' : 'mb-4'}`}>
        <div className={`absolute left-3 top-1/2 transform -translate-y-1/2 bg-blue-500 rounded flex items-center justify-center shadow-sm ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`}>
          <Search className={`text-white ${isMobile ? 'w-1.5 h-1.5' : 'w-2 h-2'}`} />
        </div>
        <Input
          placeholder={isMobile ? "Search..." : "Search knowledge items..."}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={`bg-white/90 border-gray-200/50 focus:border-blue-400 focus:ring-1 focus:ring-blue-200 shadow-sm text-gray-900 placeholder-gray-500 backdrop-blur-sm ${
            isMobile ? 'pl-8 h-7 text-xs' : 'pl-10 h-8 text-sm'
          }`}
        />
      </div>

      {/* Quick Access */}
      <div className={`${isMobile ? 'mb-3' : 'mb-4'}`}>
        <h3 className={`font-medium text-gray-700 uppercase tracking-wide px-1 ${isMobile ? 'text-xs mb-1.5' : 'text-xs mb-2'}`}>Navigation</h3>
        <div className="space-y-1">
          <button
            onClick={() => onCategoryFilter('')}
            className={`flex items-center justify-between w-full text-left rounded-md transition-all duration-150 ${
              selectedCategory === '' 
                ? 'bg-white/90 text-gray-900 border border-gray-200/50 shadow-sm backdrop-blur-sm' 
                : 'hover:bg-white/60 text-gray-700 hover:shadow-sm'
            } ${isMobile ? 'px-2 py-1.5 h-7' : 'px-3 py-2 h-8'}`}
          >
            <div className={`flex items-center ${isMobile ? 'space-x-1.5' : 'space-x-2'}`}>
              <div className={`bg-blue-500 rounded flex items-center justify-center shadow-sm ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`}>
                <Archive className={`text-white ${isMobile ? 'h-1.5 w-1.5' : 'h-2 w-2'}`} />
              </div>
              <span className={`font-medium ${isMobile ? 'text-xs' : 'text-sm'}`}>All Items</span>
            </div>
            <Badge variant="secondary" className={`bg-gray-100 text-gray-700 border-gray-200 ${isMobile ? 'text-xs px-1 py-0' : 'text-xs'}`}>
              {items.length}
            </Badge>
          </button>
          
          <button
            onClick={() => onCategoryFilter('favorites')}
            className={`flex items-center justify-between w-full text-left rounded-md hover:bg-white/60 transition-all duration-150 text-gray-700 hover:shadow-sm ${isMobile ? 'px-2 py-1.5 h-7' : 'px-3 py-2 h-8'}`}
          >
            <div className={`flex items-center ${isMobile ? 'space-x-1.5' : 'space-x-2'}`}>
              <div className={`bg-amber-500 rounded flex items-center justify-center shadow-sm ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`}>
                <Star className={`text-white ${isMobile ? 'h-1.5 w-1.5' : 'h-2 w-2'}`} />
              </div>
              <span className={`font-medium ${isMobile ? 'text-xs' : 'text-sm'}`}>Starred Items</span>
            </div>
            <Badge variant="secondary" className={`bg-amber-100 text-amber-700 border-amber-200 ${isMobile ? 'text-xs px-1 py-0' : 'text-xs'}`}>
              {starredItems.length}
            </Badge>
          </button>
        </div>
      </div>

      {/* AI Generated Categories */}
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
                <button
                  onClick={() => {
                    const newExpanded = new Set(expandedCategories);
                    if (isExpanded) {
                      newExpanded.delete(category.name);
                    } else {
                      newExpanded.add(category.name);
                    }
                    setExpandedCategories(newExpanded);
                  }}
                  className={`flex items-center justify-between w-full text-left rounded-md transition-all duration-150 group ${
                    selectedCategory === category.name 
                      ? 'bg-white/90 text-gray-900 border border-gray-200/50 shadow-sm backdrop-blur-sm' 
                      : 'hover:bg-white/60 text-gray-700 hover:shadow-sm'
                  } ${isMobile ? 'px-2 py-1.5 h-7' : 'px-3 py-2 h-8'}`}
                >
                  <div className={`flex items-center ${isMobile ? 'space-x-1.5' : 'space-x-2'}`}>
                    {/* Expand/Collapse Chevron */}
                    <div className={`flex items-center justify-center ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`}>
                      {isExpanded ? (
                        <ChevronDown className={`text-gray-500 group-hover:text-gray-700 transition-colors ${isMobile ? 'h-2.5 w-2.5' : 'h-3 w-3'}`} />
                      ) : (
                        <ChevronRight className={`text-gray-500 group-hover:text-gray-700 transition-colors ${isMobile ? 'h-2.5 w-2.5' : 'h-3 w-3'}`} />
                      )}
                    </div>
                    
                    {/* Category Icon */}
                    <div className={`${isAICategory ? 'bg-gradient-to-br from-purple-500 to-indigo-600' : 'bg-gradient-to-br from-blue-500 to-cyan-600'} rounded flex items-center justify-center shadow-sm ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`}>
                      <IconComponent className={`text-white ${isMobile ? 'h-1.5 w-1.5' : 'h-2 w-2'}`} />
                    </div>
                    
                    <span className={`font-medium truncate ${isMobile ? 'text-xs' : 'text-sm'}`}>
                      {category.name}
                    </span>
                  </div>
                  
                  <Badge 
                    variant="secondary" 
                    className={`${isAICategory ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-blue-100 text-blue-700 border-blue-200'} flex-shrink-0 ${isMobile ? 'text-xs px-1 py-0' : 'text-xs'}`}
                  >
                    {category.count}
                  </Badge>
                </button>
                
                {/* Subcategory/Items List */}
                {isExpanded && categoryItems.length > 0 && (
                  <div className={`ml-6 mt-1 space-y-1 border-l-2 border-gray-100 pl-3 ${isMobile ? 'ml-4 pl-2' : ''}`}>
                    {categoryItems.slice(0, 8).map((item) => {
                      const isSelected = selectedCategory === `${category.name}/${item.subCategory || 'uncategorized'}`;
                      const logoUrl = item.url ? `https://www.google.com/s2/favicons?domain=${new URL(item.url).hostname}&sz=16` : null;
                      
                      return (
                        <button
                          key={item.id}
                          onClick={() => onCategoryFilter(`${category.name}/${item.subCategory || 'uncategorized'}`)}
                          className={`flex items-center w-full text-left rounded-md transition-all duration-150 group ${
                            isSelected 
                              ? 'bg-white/80 text-gray-900 border border-gray-200/30 shadow-sm' 
                              : 'hover:bg-white/40 text-gray-600 hover:text-gray-800'
                          } ${isMobile ? 'px-2 py-1 h-6' : 'px-2 py-1.5 h-7'}`}
                        >
                          <div className={`flex items-center ${isMobile ? 'space-x-1' : 'space-x-1.5'}`}>
                            {/* Item Icon/Favicon */}
                            <div className={`flex items-center justify-center ${isMobile ? 'w-2.5 h-2.5' : 'w-3 h-3'}`}>
                              {logoUrl ? (
                                <img 
                                  src={logoUrl} 
                                  alt="" 
                                  className={`rounded-sm ${isMobile ? 'w-2.5 h-2.5' : 'w-3 h-3'}`}
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div className={`w-1 h-1 bg-gray-400 rounded-full`} />
                              )}
                            </div>
                            
                            <span className={`truncate font-normal ${isMobile ? 'text-xs' : 'text-xs'}`}>
                              {item.name || new URL(item.url).hostname.replace('www.', '')}
                            </span>
                            
                            {item.favorite && (
                              <Star className={`text-amber-500 flex-shrink-0 ${isMobile ? 'h-2 w-2' : 'h-2.5 w-2.5'}`} fill="currentColor" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                    
                    {categoryItems.length > 8 && (
                      <button
                        onClick={() => onCategoryFilter(category.name)}
                        className={`flex items-center w-full text-left rounded-md transition-all duration-150 text-gray-500 hover:text-gray-700 hover:bg-white/30 ${isMobile ? 'px-2 py-1 h-6' : 'px-2 py-1.5 h-7'}`}
                      >
                        <span className={`text-xs italic`}>
                          +{categoryItems.length - 8} more items...
                        </span>
                      </button>
                    )}
                  </div>
                )
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3 text-gray-500" />
                    ) : (
                      <ChevronRight className="h-3 w-3 text-gray-500" />
                    )}
                  </div>
                </button>
                
                {isExpanded && (
                  <div className="ml-5 mt-1 space-y-1">
                    {categoryItems.slice(0, 8).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => onQuickSearch(item.name || '')}
                        className="flex items-center space-x-2 w-full text-left px-2 py-1.5 h-7 rounded-md hover:bg-white/40 transition-all duration-150 text-gray-600 hover:shadow-sm text-xs"
                      >
                        <Hash className="h-2.5 w-2.5 text-gray-400" />
                        <span className="font-medium truncate">{item.name}</span>
                        {item.favorite && <Star className="h-2.5 w-2.5 text-amber-500 ml-auto" />}
                      </button>
                    ))}
                    {categoryItems.length > 8 && (
                      <button
                        onClick={() => onCategoryFilter(category.name)}
                        className="text-xs text-blue-600 hover:text-blue-800 ml-4 p-1 font-medium"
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

  function getCategoryIconColor(categoryName: string): string {
    // AI Tool Categories - Purple/Blue spectrum
    if (categoryName.includes('AI Chatbots')) return 'bg-purple-500';
    if (categoryName.includes('AI Code')) return 'bg-blue-600';
    if (categoryName.includes('AI Writing')) return 'bg-violet-500';
    if (categoryName.includes('AI Image')) return 'bg-pink-500';
    if (categoryName.includes('AI Voice')) return 'bg-indigo-500';
    if (categoryName.includes('AI Video')) return 'bg-purple-600';
    if (categoryName.includes('AI Research')) return 'bg-cyan-500';
    if (categoryName.includes('AI Data')) return 'bg-teal-500';
    if (categoryName.includes('AI Agents')) return 'bg-orange-500';
    if (categoryName.includes('AI Training')) return 'bg-green-500';
    if (categoryName.includes('Prompt Engineering')) return 'bg-yellow-500';
    if (categoryName.includes('Machine Learning')) return 'bg-emerald-500';
    if (categoryName.includes('AI Business')) return 'bg-blue-500';
    if (categoryName.includes('AI Security')) return 'bg-red-500';
    if (categoryName.includes('AI Infrastructure')) return 'bg-gray-600';
    
    // General Categories - Varied spectrum
    if (categoryName.includes('Developer Tools')) return 'bg-slate-600';
    if (categoryName.includes('Healthcare')) return 'bg-red-400';
    if (categoryName.includes('Real Estate')) return 'bg-green-600';
    if (categoryName.includes('Finance')) return 'bg-emerald-600';
    if (categoryName.includes('News')) return 'bg-blue-400';
    if (categoryName.includes('Education')) return 'bg-amber-500';
    if (categoryName.includes('Business')) return 'bg-gray-500';
    if (categoryName.includes('Social Media')) return 'bg-pink-400';
    if (categoryName.includes('E-commerce')) return 'bg-orange-400';
    if (categoryName.includes('Government')) return 'bg-blue-700';
    if (categoryName.includes('Entertainment')) return 'bg-purple-400';
    if (categoryName.includes('Productivity')) return 'bg-teal-400';
    if (categoryName.includes('Home Automation')) return 'bg-lime-500';
    if (categoryName.includes('Research')) return 'bg-cyan-600';
    if (categoryName.includes('Miscellaneous')) return 'bg-gray-400';
    
    // Fallback for existing categories
    if (categoryName.includes('AI')) return 'bg-purple-500';
    return 'bg-blue-500';
  }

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
    <div className={`flex h-full relative ${isMobile ? 'fixed inset-y-0 left-0 z-50' : ''} ${isCollapsed && isMobile ? 'hidden' : ''}`}>
      {/* Mobile Backdrop */}
      {isMobile && !isCollapsed && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" onClick={onToggleCollapse} />
      )}
      
      {/* Outer Icon Strip */}
      <div className={`${isMobile ? 'w-12' : 'w-16'} bg-gradient-to-b from-gray-100/80 to-gray-200/80 backdrop-blur-sm border-r border-gray-300/50 flex flex-col items-center py-4 space-y-2 shadow-lg ${isMobile ? 'z-50' : ''}`}>
        {/* Logo area */}
        <div className={`${isMobile ? 'w-8 h-8' : 'w-10 h-10'} bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center mb-3 shadow-md`}>
          <span className={`text-white font-bold ${isMobile ? 'text-xs' : 'text-sm'}`}>T</span>
        </div>
        
        {mainSections.map((section) => {
          const Icon = section.icon;
          const isActive = activeMainSection === section.id;
          
          return (
            <button
              key={section.id}
              onClick={() => setActiveMainSection(section.id)}
              className={`${isMobile ? 'w-8 h-8' : 'w-10 h-10'} rounded-lg flex items-center justify-center transition-all duration-200 backdrop-blur-sm ${
                isActive 
                  ? 'bg-white/90 text-blue-600 shadow-md border border-blue-200/50' 
                  : 'text-gray-600 hover:text-blue-600 hover:bg-white/70 hover:shadow-sm'
              }`}
              title={section.tooltip}
            >
              <Icon className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'}`} />
            </button>
          );
        })}
      </div>

      {/* Main Navigation Area */}
      <div 
        className={`bg-gradient-to-br from-white/85 to-gray-50/85 backdrop-blur-md border-r border-gray-200/50 relative shadow-xl ${isMobile ? 'z-50' : ''}`}
        style={{ width: `${localWidth - (isMobile ? 48 : 64)}px` }}
      >
        {/* Header */}
        <div className={`px-4 py-3 border-b border-gray-200/30 bg-gradient-to-r from-white/90 to-gray-50/90 backdrop-blur-sm shadow-sm ${isMobile ? 'px-3 py-2' : ''}`}>
          <div className="flex items-center justify-between">
            <h2 className={`font-semibold text-gray-900 tracking-tight ${isMobile ? 'text-xs' : 'text-sm'}`}>
              {isMobile ? 
                mainSections.find(s => s.id === activeMainSection)?.label.split(' ')[0] :
                mainSections.find(s => s.id === activeMainSection)?.label
              }
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleCollapse}
              className={`p-0 text-gray-600 hover:text-gray-900 hover:bg-white/60 rounded-md ${isMobile ? 'w-6 h-6' : 'w-7 h-7'}`}
            >
              <ChevronRight className={`${isMobile ? 'h-2.5 w-2.5' : 'h-3 w-3'}`} />
            </Button>
          </div>
        </div>

        {/* Content */}
        <ScrollArea className={`${isMobile ? 'h-[calc(100vh-120px)]' : 'h-[calc(100vh-140px)]'}`}>
          <div className={`${isMobile ? 'p-3' : 'p-4'}`}>
            {renderMainContent()}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className={`border-t border-gray-200/30 bg-gradient-to-r from-white/90 to-gray-50/90 backdrop-blur-sm shadow-inner ${isMobile ? 'px-3 py-2' : 'px-4 py-3'}`}>
          <div className={`flex items-center ${isMobile ? 'space-x-1.5' : 'space-x-2'}`}>
            <div className={`bg-gradient-to-br from-blue-500 to-blue-600 rounded-md flex items-center justify-center shadow-sm ${isMobile ? 'w-5 h-5' : 'w-6 h-6'}`}>
              <span className={`text-white font-bold ${isMobile ? 'text-xs' : 'text-xs'}`}>TT</span>
            </div>
            <div className="flex-1">
              <div className={`font-semibold text-gray-900 tracking-tight ${isMobile ? 'text-xs' : 'text-xs'}`}>
                {isMobile ? 'TagTeam' : 'TagTeam'}
              </div>
              {!isMobile && (
                <div className="text-xs text-gray-600">Knowledge Hub</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Resize Handle - Hidden on mobile */}
      {!isMobile && (
        <div
          ref={resizeRef}
          onMouseDown={handleMouseDown}
          className={`w-1 bg-gray-200/50 hover:bg-blue-400 cursor-col-resize transition-all duration-200 relative group ${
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
      )}
    </div>
  );
}