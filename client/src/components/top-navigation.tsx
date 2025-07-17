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
  ChartBarIcon,
  ShareIcon,
  CubeIcon
} from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import logoImage from "@assets/TT Logo v1_1752385481035.jpg";

interface TopNavigationProps {
  currentView: 'grid' | 'hierarchical' | 'tool-news' | 'ml-recommendations' | 'knowledge-graph';
  onViewChange: (view: 'grid' | 'hierarchical' | 'tool-news' | 'ml-recommendations' | 'knowledge-graph') => void;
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
      key: 'hierarchical',
      label: 'Hierarchical View',
      icon: CubeIcon,
      onClick: () => {
        setActiveTab('hierarchical');
        onViewChange('hierarchical');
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
      key: 'ml-recommendations',
      label: 'ML Recommendations',
      icon: SparklesIcon,
      onClick: () => {
        setActiveTab('ml-recommendations');
        onViewChange('ml-recommendations');
      }
    },
    {
      key: 'knowledge-graph',
      label: 'Knowledge Graph',
      icon: ShareIcon,
      onClick: () => {
        setActiveTab('knowledge-graph');
        onViewChange('knowledge-graph');
      }
    }
  ];

  return (
    <nav className="bg-slate-50 border-b border-slate-200 shadow-sm">
      <div className="max-w-full mx-auto px-6 py-4 bg-slate-50">
        <div className="flex items-center justify-between">
          {/* Left Section - Logo and Navigation */}
          <div className="flex items-center space-x-8">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <img 
                src={logoImage} 
                alt="TagTeam Knowledge Hub Logo" 
                className="w-12 h-12 rounded-lg shadow-sm"
              />
              <div className="flex flex-col">
                <span className="text-lg font-bold text-slate-900 leading-none">TagTeam</span>
                <span className="text-xs text-slate-600 font-medium">Knowledge Hub</span>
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
                      flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200
                      ${isActive 
                        ? 'bg-blue-100 text-blue-900 border border-blue-200 shadow-sm' 
                        : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100 hover:shadow-sm'
                      }
                    `}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Section - Search */}
          <div className="flex-1 max-w-lg mx-8">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search knowledge items, categories, tags..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-11 h-10 bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-lg text-sm font-medium shadow-sm hover:border-slate-400 transition-all duration-200"
              />
            </div>
          </div>

          {/* Right Section - Actions and User */}
          <div className="flex items-center space-x-3">
            {/* Reset Filter Button - Tertiary Action */}
            <button
              onClick={() => {
                onSearchChange('');
                if (onCategoryFilter) {
                  onCategoryFilter('');
                }
              }}
              className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:underline transition-colors duration-200"
            >
              Reset Filters
            </button>

            {/* AI Categorize Button - Secondary Action */}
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
              variant="outline"
              className="border-purple-300 text-purple-700 hover:bg-purple-50 hover:border-purple-400 px-3 py-2 h-9 text-sm font-bold rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
            >
              Fix Categories
            </Button>

            {/* Add Button */}
            <Button
              onClick={onAddNew}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 h-9 text-sm font-bold rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <PlusIcon className="w-4 h-4 mr-1" />
              Add Item
            </Button>

            {/* Total Items Badge */}
            <Badge variant="secondary" className="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg border border-slate-200 shadow-sm">
              <span className="font-bold">{totalItems}</span>
              <span className="ml-1 text-xs font-medium">items</span>
            </Badge>

            {/* Notifications */}
            <Button variant="ghost" size="sm" className="relative p-2 h-9 w-9 rounded-lg hover:bg-slate-100 transition-all duration-200 hover:shadow-sm">
              <BellIcon className="w-4 h-4 text-slate-500" />
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></div>
            </Button>

            {/* User Avatar */}
            <Button variant="ghost" size="sm" className="p-2 h-9 w-9 rounded-lg hover:bg-slate-100 transition-all duration-200 hover:shadow-sm">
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