import React, { useState } from "react";
import {
  HomeIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  BellIcon,
  UserIcon,
  SparklesIcon
} from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TopNavigationProps {
  currentView: 'grid' | 'analytics' | 'ml-recommendations' | 'advanced-table';
  onViewChange: (view: 'grid' | 'analytics' | 'ml-recommendations' | 'advanced-table') => void;
  onAddNew: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  totalItems: number;
}

export function TopNavigation({
  currentView,
  onViewChange,
  onAddNew,
  searchQuery,
  onSearchChange,
  totalItems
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
      key: 'analytics',
      label: 'Analytics',
      icon: ChartBarIcon,
      onClick: () => {
        setActiveTab('analytics');
        onViewChange('analytics');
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
    <nav className="bg-slate-800 border-b border-slate-700 shadow-lg">
      <div className="max-w-full mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left Section - Logo and Navigation */}
          <div className="flex items-center space-x-8">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg ring-2 ring-blue-400/20">
                <span className="text-white font-bold text-sm">TT</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-white leading-none">TagTeam</span>
                <span className="text-xs text-slate-300">Knowledge Hub</span>
              </div>
            </div>

            {/* Navigation Menu */}
            <div className="flex items-center space-x-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.key;
                
                return (
                  <button
                    key={item.key}
                    onClick={item.onClick}
                    className={`
                      flex items-center space-x-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-300
                      ${isActive 
                        ? 'bg-blue-600 text-white shadow-lg ring-2 ring-blue-400/30' 
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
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
              <MagnifyingGlassIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                placeholder="Search knowledge items, categories, tags..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-12 h-11 bg-slate-700/50 border-slate-600 text-white placeholder-slate-400 focus:bg-slate-700 focus:ring-2 focus:ring-blue-400/50 focus:border-blue-400 rounded-lg shadow-inner text-sm transition-all duration-300"
              />
            </div>
          </div>

          {/* Right Section - Actions and User */}
          <div className="flex items-center space-x-4">
            {/* AI Categorize Button */}
            <Button
              onClick={async () => {
                try {
                  const response = await fetch('/api/knowledge-items/categorize-unsorted', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                  });
                  const result = await response.json();
                  if (response.ok) {
                    alert(`Categorized ${result.updated} of ${result.processed} unsorted items`);
                    window.location.reload();
                  } else {
                    alert('Failed to categorize items');
                  }
                } catch (error) {
                  alert('Error categorizing items');
                }
              }}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2.5 h-11 text-sm font-medium rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <span className="text-xs">AI Categorize</span>
            </Button>

            {/* Add Button */}
            <Button
              onClick={onAddNew}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 h-11 text-sm font-medium rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              Add Item
            </Button>

            {/* Total Items Badge */}
            <div className="flex items-center space-x-2">
              <Badge variant="secondary" className="bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-600 shadow-sm">
                <span className="font-medium">{totalItems}</span>
                <span className="ml-1 text-xs">items</span>
              </Badge>
            </div>

            {/* Notifications */}
            <Button variant="ghost" size="sm" className="relative p-2.5 h-11 w-11 rounded-lg hover:bg-slate-700/50 transition-all duration-200">
              <BellIcon className="w-5 h-5 text-slate-300" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full shadow-lg animate-pulse"></div>
            </Button>

            {/* User Avatar */}
            <Button variant="ghost" size="sm" className="p-2.5 h-11 w-11 rounded-lg hover:bg-slate-700/50 transition-all duration-200">
              <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center shadow-sm">
                <UserIcon className="w-4 h-4 text-white" />
              </div>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}