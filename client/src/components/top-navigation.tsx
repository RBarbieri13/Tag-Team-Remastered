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
    <nav className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-full mx-auto px-6 py-3">
        <div className="flex items-center justify-between">
          {/* Left Section - Logo and Navigation */}
          <div className="flex items-center space-x-8">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-sm">TT</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-gray-900 leading-none">TagTeam</span>
                <span className="text-xs text-gray-500">Knowledge Hub</span>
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
                      flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300
                      ${isActive 
                        ? 'bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 border border-blue-200 shadow-md transform scale-105' 
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm'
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
              <MagnifyingGlassIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                placeholder="Search knowledge items, categories, tags..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-12 h-11 bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200 focus:bg-white focus:ring-2 focus:ring-blue-200 focus:border-blue-400 rounded-xl shadow-inner text-sm transition-all duration-300"
              />
            </div>
          </div>

          {/* Right Section - Actions and User */}
          <div className="flex items-center space-x-4">
            {/* Add Button */}
            <Button
              onClick={onAddNew}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-2.5 h-11 text-sm font-medium rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              Add Item
            </Button>

            {/* Total Items Badge */}
            <div className="flex items-center space-x-2">
              <Badge variant="secondary" className="bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 px-3 py-1.5 rounded-lg border border-gray-300 shadow-sm">
                <span className="font-medium">{totalItems}</span>
                <span className="ml-1 text-xs">items</span>
              </Badge>
            </div>

            {/* Notifications */}
            <Button variant="ghost" size="sm" className="relative p-2.5 h-11 w-11 rounded-xl hover:bg-gray-100 transition-all duration-200">
              <BellIcon className="w-5 h-5 text-gray-600" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-red-500 to-pink-500 rounded-full shadow-lg animate-pulse"></div>
            </Button>

            {/* User Avatar */}
            <Button variant="ghost" size="sm" className="p-2.5 h-11 w-11 rounded-xl hover:bg-gray-100 transition-all duration-200">
              <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                <UserIcon className="w-4 h-4 text-white" />
              </div>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}