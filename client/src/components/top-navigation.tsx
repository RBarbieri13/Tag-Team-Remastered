import React, { useState } from "react";
import {
  HomeIcon,
  NewspaperIcon,
  Cog6ToothIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  BellIcon,
  UserIcon,
  SparklesIcon,
  ChartBarIcon
} from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TopNavigationProps {
  currentView: 'grid' | 'tool-news' | 'trending-dashboard' | 'ml-recommendations';
  onViewChange: (view: 'grid' | 'tool-news' | 'trending-dashboard' | 'ml-recommendations') => void;
  onAddNew: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  totalItems: number;
  onCategoryFilter?: (category: string) => void;
}

export function TopNavigation({
  currentView,
  onViewChange,
  onAddNew,
  searchQuery,
  onSearchChange,
  totalItems,
  onCategoryFilter
}: TopNavigationProps) {
  const [activeTab, setActiveTab] = useState(currentView);

  const menuItems = [
    {
      key: 'grid',
      label: 'Knowledge Base',
      icon: HomeIcon,
      onClick: () => {
        setActiveTab('grid');
        onViewChange('grid');
      }
    },
    {
      key: 'tool-news',
      label: 'Tool News',
      icon: NewspaperIcon,
      onClick: () => {
        setActiveTab('tool-news');
        onViewChange('tool-news');
      }
    },
    {
      key: 'trending-dashboard',
      label: 'Trending Dashboard',
      icon: ChartBarIcon,
      onClick: () => {
        setActiveTab('trending-dashboard');
        onViewChange('trending-dashboard');
      }
    },
    {
      key: 'ml-recommendations',
      label: 'ML Recommendations',
      icon: SparklesIcon,
      onClick: () => {
        setActiveTab('ml-recommendations');
        onViewChange('ml-recommendations');
      }
    },
    {
      key: 'settings',
      label: 'Settings',
      icon: Cog6ToothIcon,
      onClick: () => {
        // Handle settings
      }
    }
  ];

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-full mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left Section - Logo and Navigation */}
          <div className="flex items-center space-x-8">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-semibold text-sm">TT</span>
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-semibold text-gray-900 leading-none">TagTeam</span>
                <span className="text-xs text-gray-500">Knowledge Hub</span>
              </div>
            </div>

            {/* Navigation Menu */}
            <div className="flex items-center space-x-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.key;
                
                return (
                  <button
                    key={item.key}
                    onClick={item.onClick}
                    className={`
                      flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
                      ${isActive 
                        ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      }
                    `}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Section - Search */}
          <div className="flex-1 max-w-lg mx-8">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search knowledge items, categories, tags..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-11 h-10 bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 rounded-lg text-sm"
              />
            </div>
          </div>

          {/* Right Section - Actions and User */}
          <div className="flex items-center space-x-3">
            {/* Reset Filter Button */}
            <Button
              onClick={() => {
                onSearchChange('');
                if (onCategoryFilter) {
                  onCategoryFilter('');
                }
              }}
              variant="outline"
              className="px-3 py-2 h-9 text-sm font-medium rounded-lg transition-colors"
            >
              Reset Filters
            </Button>

            {/* AI Categorize Button */}
            <Button
              onClick={async () => {
                try {
                  const response = await fetch('/api/knowledge-items/migrate-categories', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                  });
                  const result = await response.json();
                  if (response.ok) {
                    alert(`Migrated ${result.updated} of ${result.processed} items to granular categories`);
                    window.location.reload();
                  } else {
                    alert('Failed to migrate categories');
                  }
                } catch (error) {
                  alert('Error migrating categories');
                }
              }}
              className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-2 h-9 text-sm font-medium rounded-lg transition-colors"
            >
              Fix Categories
            </Button>

            {/* Add Button */}
            <Button
              onClick={onAddNew}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 h-9 text-sm font-medium rounded-lg transition-colors"
            >
              <PlusIcon className="w-4 h-4 mr-1" />
              Add Item
            </Button>

            {/* Total Items Badge */}
            <Badge variant="secondary" className="bg-gray-100 text-gray-700 px-2 py-1 rounded-lg border border-gray-200">
              <span className="font-medium">{totalItems}</span>
              <span className="ml-1 text-xs">items</span>
            </Badge>

            {/* Notifications */}
            <Button variant="ghost" size="sm" className="relative p-2 h-9 w-9 rounded-lg hover:bg-gray-100 transition-colors">
              <BellIcon className="w-4 h-4 text-gray-500" />
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></div>
            </Button>

            {/* User Avatar */}
            <Button variant="ghost" size="sm" className="p-2 h-9 w-9 rounded-lg hover:bg-gray-100 transition-colors">
              <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                <UserIcon className="w-3 h-3 text-white" />
              </div>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}