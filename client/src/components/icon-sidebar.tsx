import React, { useState, useEffect } from 'react';
import { 
  Home, Database, Search, Youtube, Globe, 
  TreePine, Grid3x3, ChevronRight, Menu,
  Brain, Package, Code, ShoppingCart, Folder
} from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  description?: string;
}

const menuItems: MenuItem[] = [
  { id: 'home', label: 'Knowledge Base', icon: Home, path: '/', description: 'Main knowledge grid' },
  { id: 'youtube', label: 'YouTube Summarizer', icon: Youtube, path: '/youtube', description: 'Summarize YouTube videos' },
  { id: 'search', label: 'Semantic Search', icon: Search, path: '/search', description: 'AI-powered search' },
  { id: 'web', label: 'Knowledge Web', icon: Globe, path: '/knowledge-web', description: 'Visual knowledge graph' },
  { id: 'treegrid', label: 'Tree Grid', icon: TreePine, path: '/knowledge-treegrid', description: 'Hierarchical view' },
  { id: 'devexpress', label: 'DevExpress', icon: Grid3x3, path: '/devexpress', description: 'Current view' },
  { id: 'structure', label: 'Table Structure', icon: Database, path: '/table-structure', description: 'Architecture overview' },
];

// Category icons mapping
const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  'AI Tools': Brain,
  'SaaS': Package,
  'Development': Code,
  'E-commerce': ShoppingCart,
  'default': Folder,
};

interface IconSidebarProps {
  onCategorySelect?: (category: string, path: string[]) => void;
  selectedCategory?: string;
  knowledgeTreeData?: any;
}

export function IconSidebar({ onCategorySelect, selectedCategory, knowledgeTreeData }: IconSidebarProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [location] = useLocation();

  // Load saved state from localStorage
  useEffect(() => {
    const savedExpanded = localStorage.getItem('sidebar-expanded');
    if (savedExpanded === 'true') {
      setIsExpanded(true);
    }
  }, []);

  // Save state to localStorage
  const toggleExpanded = () => {
    const newExpanded = !isExpanded;
    setIsExpanded(newExpanded);
    localStorage.setItem('sidebar-expanded', String(newExpanded));
  };

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const getCategoryIcon = (category: string) => {
    const Icon = categoryIcons[category] || categoryIcons.default;
    return Icon;
  };

  return (
    <TooltipProvider>
      <div 
        className={cn(
          "bg-gray-900 text-white transition-all duration-300 ease-in-out flex flex-col h-full",
          isExpanded ? "w-64" : "w-48"
        )}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-800">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleExpanded}
            className="w-8 h-8 text-white hover:bg-gray-800"
          >
            {isExpanded ? <ChevronRight className="h-4 w-4 rotate-180" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto py-4">
          <div className="space-y-1 px-2">
            {menuItems.map((item) => {
              const isActive = location === item.path;
              return (
                <Tooltip key={item.id} delayDuration={300}>
                  <TooltipTrigger asChild>
                    <Link href={item.path}>
                      <a
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors",
                          "hover:bg-gray-800",
                          isActive && "bg-gray-800 text-blue-400",
                          !isExpanded && "justify-center"
                        )}
                      >
                        <item.icon className={cn("h-5 w-5 flex-shrink-0", isActive && "text-blue-400")} />
                        {isExpanded && (
                          <span className="text-sm font-medium">{item.label}</span>
                        )}
                      </a>
                    </Link>
                  </TooltipTrigger>
                  {!isExpanded && (
                    <TooltipContent side="right">
                      <p className="font-medium">{item.label}</p>
                      {item.description && (
                        <p className="text-xs text-gray-400">{item.description}</p>
                      )}
                    </TooltipContent>
                  )}
                </Tooltip>
              );
            })}
          </div>

          {/* Knowledge Tree Categories */}
          {knowledgeTreeData && (
            <div className="mt-6 px-2">
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 py-2">
                Categories
              </div>
              <div className="space-y-1">
                {Object.entries(knowledgeTreeData).map(([category, data]: [string, any]) => {
                  const Icon = getCategoryIcon(category);
                  const isExpanded = expandedCategories.has(category);
                  const hasSubcategories = data.subcategories && Object.keys(data.subcategories).length > 0;
                  
                  return (
                    <div key={category}>
                      <Tooltip delayDuration={300}>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => {
                              if (hasSubcategories) {
                                toggleCategory(category);
                              }
                              onCategorySelect?.(category, [category]);
                            }}
                            className={cn(
                              "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full",
                              "hover:bg-gray-800 text-left",
                              selectedCategory === category && "bg-gray-800 text-purple-400",
                              !isExpanded && "justify-center"
                            )}
                          >
                            <Icon className={cn(
                              "h-5 w-5 flex-shrink-0",
                              selectedCategory === category && "text-purple-400"
                            )} />
                            <>
                              <span className={cn(
                                "text-sm font-medium flex-1",
                                !isExpanded && "text-xs"
                              )}>{category}</span>
                              {hasSubcategories && (
                                <ChevronRight className={cn(
                                  "h-4 w-4 transition-transform",
                                  isExpanded && "rotate-90"
                                )} />
                              )}
                              {isExpanded && (
                                <span className="text-xs text-gray-400">{data.count || 0}</span>
                              )}
                            </>
                          </button>
                        </TooltipTrigger>
                        {!isExpanded && (
                          <TooltipContent side="right">
                            <p className="font-medium">{category}</p>
                            <p className="text-xs text-gray-400">{data.count || 0} items</p>
                          </TooltipContent>
                        )}
                      </Tooltip>

                      {/* Subcategories */}
                      {isExpanded && hasSubcategories && (
                        <div className={cn(
                          "mt-1 space-y-1",
                          isExpanded ? "ml-8" : "ml-4"
                        )}>
                          {Object.entries(data.subcategories).map(([subcat, subdata]: [string, any]) => (
                            <div key={subcat}>
                              <button
                                onClick={() => onCategorySelect?.(subcat, [category, subcat])}
                                className={cn(
                                  "flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors w-full text-left",
                                  "hover:bg-gray-800",
                                  isExpanded ? "text-sm" : "text-xs",
                                  selectedCategory === subcat && "bg-gray-800 text-purple-400"
                                )}
                              >
                                <span className="flex-1">{subcat}</span>
                                {isExpanded && (
                                  <span className="text-xs text-gray-400">{subdata.count || 0}</span>
                                )}
                              </button>
                              
                              {/* Third level hierarchy */}
                              {subdata.subcategories && Object.keys(subdata.subcategories).length > 0 && (
                                <div className={cn(
                                  "mt-1 space-y-1",
                                  isExpanded ? "ml-8" : "ml-4"
                                )}>
                                  {Object.entries(subdata.subcategories).map(([thirdLevel, thirdData]: [string, any]) => (
                                    <button
                                      key={thirdLevel}
                                      onClick={() => onCategorySelect?.(thirdLevel, [category, subcat, thirdLevel])}
                                      className={cn(
                                        "flex items-center gap-2 px-3 py-1 rounded-lg transition-colors w-full text-left",
                                        "hover:bg-gray-800",
                                        isExpanded ? "text-xs" : "text-[10px]",
                                        selectedCategory === thirdLevel && "bg-gray-800 text-purple-400"
                                      )}
                                    >
                                      <span className="flex-1">{thirdLevel}</span>
                                      {isExpanded && (
                                        <span className="text-[10px] text-gray-400">{thirdData.count || 0}</span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </nav>
      </div>
    </TooltipProvider>
  );
}