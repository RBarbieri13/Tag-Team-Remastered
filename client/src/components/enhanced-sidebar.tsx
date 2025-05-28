import { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  HomeIcon, 
  MagnifyingGlassIcon, 
  CogIcon, 
  ChartBarIcon,
  BookOpenIcon,
  StarIcon,
  TagIcon,
  BuildingOfficeIcon,
  FolderIcon,
  PlusIcon,
  BoltIcon,
  LightBulbIcon,
  ArchiveBoxIcon,
  CalendarIcon,
  FireIcon,
  ArrowTrendingUpIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  Bars3Icon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import { 
  HomeIcon as HomeIconSolid,
  StarIcon as StarIconSolid,
  FolderIcon as FolderIconSolid,
  FireIcon as FireIconSolid
} from "@heroicons/react/24/solid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Category {
  name: string;
  count: number;
  subCategories?: { name: string; count: number }[];
}

interface EnhancedSidebarProps {
  categories: Category[];
  onCategoryFilter: (category: string) => void;
  selectedCategory: string;
  stats?: {
    total: number;
    active: number;
    pending: number;
    favorites: number;
  };
  onQuickSearch?: (query: string) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function EnhancedSidebar({ 
  categories, 
  onCategoryFilter, 
  selectedCategory,
  stats,
  onQuickSearch,
  isCollapsed = false,
  onToggleCollapse
}: EnhancedSidebarProps) {
  const [location] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['categories', 'insights']));

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    onQuickSearch?.(value);
  };

  const navigationItems = [
    {
      name: "Dashboard",
      href: "/",
      icon: HomeIcon,
      iconSolid: HomeIconSolid,
      current: location === "/"
    },
    {
      name: "Knowledge Base",
      href: "/knowledge",
      icon: BookOpenIcon,
      iconSolid: BookOpenIcon,
      current: location === "/knowledge"
    },
    {
      name: "Analytics",
      href: "/analytics",
      icon: ChartBarIcon,
      iconSolid: ChartBarIcon,
      current: location === "/analytics"
    },
    {
      name: "Settings",
      href: "/settings",
      icon: CogIcon,
      iconSolid: CogIcon,
      current: location === "/settings"
    }
  ];

  const quickActions = [
    { name: "Add Knowledge", icon: PlusIcon, action: "add", color: "bg-blue-500" },
    { name: "AI Insights", icon: LightBulbIcon, action: "insights", color: "bg-purple-500" },
    { name: "Export Data", icon: ArchiveBoxIcon, action: "export", color: "bg-green-500" },
    { name: "Smart Categorize", icon: BoltIcon, action: "categorize", color: "bg-orange-500" }
  ];

  if (isCollapsed) {
    return (
      <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4 space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className="p-2"
        >
          <Bars3Icon className="w-5 h-5" />
        </Button>
        
        {navigationItems.map((item) => {
          const Icon = item.current ? item.iconSolid : item.icon;
          return (
            <Link key={item.name} href={item.href}>
              <Button
                variant={item.current ? "default" : "ghost"}
                size="sm"
                className="p-2"
                title={item.name}
              >
                <Icon className="w-5 h-5" />
              </Button>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-teal-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">TT</span>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">TagTeam</h1>
              <p className="text-xs text-gray-500">Knowledge Hub</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="p-1"
          >
            <XMarkIcon className="w-4 h-4" />
          </Button>
        </div>

        {/* Quick Search */}
        <div className="relative">
          <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Quick search..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10 h-9"
          />
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-1">
          {navigationItems.map((item) => {
            const Icon = item.current ? item.iconSolid : item.icon;
            return (
              <Link key={item.name} href={item.href}>
                <Button
                  variant={item.current ? "default" : "ghost"}
                  className="w-full justify-start h-9"
                >
                  <Icon className="w-4 h-4 mr-3" />
                  {item.name}
                </Button>
              </Link>
            );
          })}
        </div>

        <Separator className="mx-4" />

        {/* Quick Actions */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-900">Quick Actions</h3>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((action) => (
              <Button
                key={action.name}
                variant="outline"
                size="sm"
                className="h-16 flex-col gap-1 text-xs"
              >
                <div className={`w-6 h-6 rounded ${action.color} flex items-center justify-center`}>
                  <action.icon className="w-3 h-3 text-white" />
                </div>
                {action.name}
              </Button>
            ))}
          </div>
        </div>

        <Separator className="mx-4" />

        {/* Stats Overview */}
        {stats && (
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-900">Overview</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Card className="p-3">
                <div className="text-center">
                  <div className="text-xl font-bold text-blue-600">{stats.total}</div>
                  <div className="text-xs text-gray-500">Total Items</div>
                </div>
              </Card>
              <Card className="p-3">
                <div className="text-center">
                  <div className="text-xl font-bold text-green-600">{stats.active}</div>
                  <div className="text-xs text-gray-500">Active</div>
                </div>
              </Card>
              <Card className="p-3">
                <div className="text-center">
                  <div className="text-xl font-bold text-orange-600">{stats.pending}</div>
                  <div className="text-xs text-gray-500">Processing</div>
                </div>
              </Card>
              <Card className="p-3">
                <div className="text-center">
                  <div className="text-xl font-bold text-purple-600">{stats.favorites}</div>
                  <div className="text-xs text-gray-500">Favorites</div>
                </div>
              </Card>
            </div>
          </div>
        )}

        <Separator className="mx-4" />

        {/* Categories Section */}
        <div className="p-4">
          <button
            onClick={() => toggleSection('categories')}
            className="flex items-center justify-between w-full mb-3 text-sm font-semibold text-gray-900 hover:text-gray-700"
          >
            <div className="flex items-center gap-2">
              <FolderIcon className="w-4 h-4" />
              Categories
            </div>
            {expandedSections.has('categories') ? (
              <ChevronDownIcon className="w-4 h-4" />
            ) : (
              <ChevronRightIcon className="w-4 h-4" />
            )}
          </button>

          {expandedSections.has('categories') && (
            <div className="space-y-1 max-h-40 overflow-y-auto">
              <button
                onClick={() => onCategoryFilter("")}
                className={`w-full flex items-center justify-between px-2 py-2 text-sm rounded-md transition-colors ${
                  selectedCategory === ""
                    ? "bg-indigo-100 text-indigo-900"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                <div className="flex items-center gap-2">
                  <FolderIcon className="w-4 h-4" />
                  All Categories
                </div>
                <Badge variant="outline" className="text-xs">
                  {categories.reduce((sum, cat) => sum + cat.count, 0)}
                </Badge>
              </button>

              {categories.map((category) => (
                <button
                  key={category.name}
                  onClick={() => onCategoryFilter(category.name)}
                  className={`w-full flex items-center justify-between px-2 py-2 text-sm rounded-md transition-colors ${
                    selectedCategory === category.name
                      ? "bg-indigo-100 text-indigo-900"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {selectedCategory === category.name ? (
                      <FolderIconSolid className="w-4 h-4" />
                    ) : (
                      <FolderIcon className="w-4 h-4" />
                    )}
                    {category.name}
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {category.count}
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </div>

        <Separator className="mx-4" />

        {/* AI Insights Section */}
        <div className="p-4">
          <button
            onClick={() => toggleSection('insights')}
            className="flex items-center justify-between w-full mb-3 text-sm font-semibold text-gray-900 hover:text-gray-700"
          >
            <div className="flex items-center gap-2">
              <LightBulbIcon className="w-4 h-4" />
              AI Insights
            </div>
            {expandedSections.has('insights') ? (
              <ChevronDownIcon className="w-4 h-4" />
            ) : (
              <ChevronRightIcon className="w-4 h-4" />
            )}
          </button>

          {expandedSections.has('insights') && (
            <div className="space-y-2">
              <Card className="p-3 bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
                <div className="flex items-center gap-2 mb-2">
                  <FireIconSolid className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-medium text-purple-900">Trending Now</span>
                </div>
                <p className="text-xs text-purple-700">
                  Programming resources are getting more attention this week
                </p>
              </Card>

              <Card className="p-3 bg-gradient-to-r from-green-50 to-teal-50 border-green-200">
                <div className="flex items-center gap-2 mb-2">
                  <ArrowTrendingUpIcon className="w-4 h-4 text-green-500" />
                  <span className="text-sm font-medium text-green-900">Recommendation</span>
                </div>
                <p className="text-xs text-green-700">
                  Consider organizing similar items into sub-categories
                </p>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}