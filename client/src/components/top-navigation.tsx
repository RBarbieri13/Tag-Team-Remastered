import React, { useState } from "react";
import {
  HomeIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  BellIcon,
  UserIcon
} from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TopNavigationProps {
  currentView: 'grid' | 'analytics';
  onViewChange: (view: 'grid' | 'analytics') => void;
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
      key: 'settings',
      label: 'Settings',
      icon: Cog6ToothIcon,
      onClick: () => {
        // Handle settings
      }
    }
  ];

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-3">
      <div className="flex items-center justify-between">
        {/* Left Section - Logo and Navigation */}
        <div className="flex items-center space-x-8">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">TT</span>
            </div>
            <span className="text-xl font-bold text-gray-900">TagTeam</span>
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
                    flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                    ${isActive 
                      ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-sm' 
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
        <div className="flex-1 max-w-md mx-8">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search knowledge items..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 h-9 bg-gray-50 border-gray-200 focus:bg-white"
            />
          </div>
        </div>

        {/* Right Section - Actions and User */}
        <div className="flex items-center space-x-4">
          {/* Add Button */}
          <Button
            onClick={onAddNew}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 h-9 text-sm font-medium"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Add Item
          </Button>

          {/* Total Items Badge */}
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="bg-gray-100 text-gray-700">
              {totalItems} items
            </Badge>
          </div>

          {/* Notifications */}
          <Button variant="ghost" size="sm" className="relative p-2 h-9 w-9">
            <BellIcon className="w-4 h-4" />
            <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></div>
          </Button>

          {/* User Avatar */}
          <Button variant="ghost" size="sm" className="p-2 h-9 w-9">
            <UserIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </nav>
  );
}