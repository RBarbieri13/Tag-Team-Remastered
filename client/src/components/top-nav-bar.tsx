import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  Settings, 
  Plus,
  Filter,
  RotateCcw
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TopNavBarProps {
  onAddItem?: () => void;
  onResetFilters?: () => void;
  itemCount?: number;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export function TopNavBar({ 
  onAddItem, 
  onResetFilters, 
  itemCount = 0,
  searchQuery = "",
  onSearchChange 
}: TopNavBarProps) {
  const [location] = useLocation();

  const navItems = [
    { path: "/", label: "Knowledge Base", active: location === "/" || location === "/knowledge-base" },
    { path: "/tool-news", label: "Tool News", active: location === "/tool-news" },
    { path: "/ml-recommendations", label: "ML Recommendations", active: location === "/ml-recommendations" },
    { path: "/settings", label: "Settings", active: location === "/settings" },
  ];

  return (
    <div className="bg-white border-b border-gray-200">
      {/* Top Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-100">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-blue-600 rounded-sm flex items-center justify-center">
              <span className="text-white text-xs font-bold">T</span>
            </div>
            <span className="font-semibold text-gray-900">TagTeam</span>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {/* Global Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search knowledge items, categories, tags..."
              className="pl-10 w-80"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
            />
          </div>

          <Button 
            onClick={onResetFilters}
            variant="outline" 
            size="sm"
            className="text-gray-600"
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            Reset Filters
          </Button>

          <Button 
            onClick={onAddItem}
            className="bg-purple-600 hover:bg-purple-700"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Tool
          </Button>

          <Badge variant="secondary" className="text-xs">
            {itemCount} items
          </Badge>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center px-6">
        <nav className="flex space-x-8">
          {navItems.map((item) => (
            <Link key={item.path} href={item.path}>
              <button
                className={`py-4 px-1 border-b-2 text-sm font-medium transition-colors ${
                  item.active
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                {item.label}
              </button>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}