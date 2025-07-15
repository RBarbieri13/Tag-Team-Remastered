import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useDroppable } from '@dnd-kit/core';
import { Star } from "lucide-react";
import { 
  HomeIcon, 
  MagnifyingGlassIcon, 
  VideoCameraIcon, 
  ShareIcon,
  SparklesIcon,
  CubeIcon,
  DocumentTextIcon
} from "@heroicons/react/24/outline";
import { 
  HomeIcon as HomeIconSolid,
  MagnifyingGlassIcon as MagnifyingGlassIconSolid,
  VideoCameraIcon as VideoCameraIconSolid,
  ShareIcon as ShareIconSolid
} from "@heroicons/react/24/solid";

interface SubCategory {
  name: string;
  count: number;
}

interface Category {
  name: string;
  count: number;
  subCategories?: SubCategory[];
}

interface SidebarProps {
  categories: Category[];
  onCategoryFilter: (category: string) => void;
  selectedCategory: string;
}

export function Sidebar({ categories, onCategoryFilter, selectedCategory }: SidebarProps) {
  const [location] = useLocation();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const navItems = [
    { 
      href: "/", 
      label: "Knowledge Base", 
      icon: HomeIcon,
      iconSolid: HomeIconSolid,
      gradient: "from-indigo-500 to-purple-600"
    },
    { 
      href: "/youtube", 
      label: "YouTube Summarizer", 
      icon: VideoCameraIcon,
      iconSolid: VideoCameraIconSolid,
      gradient: "from-red-500 to-pink-600"
    },

    { 
      href: "/knowledge-web", 
      label: "Knowledge Web", 
      icon: ShareIcon,
      iconSolid: ShareIconSolid,
      gradient: "from-green-500 to-emerald-600"
    },
    { 
      href: "/knowledge-treegrid", 
      label: "TreeGrid View", 
      icon: CubeIcon,
      iconSolid: CubeIcon,
      gradient: "from-purple-500 to-indigo-600"
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
      {/* Logo Section */}
      <div className="p-6 border-b border-slate-200 bg-gradient-to-br from-white to-gray-50">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10">
            <img 
              src="/src/assets/tagteam-logo.png" 
              alt="TagTeam Logo"
              className="w-10 h-10 object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">TagTeam</h1>
            <p className="text-sm text-slate-500 flex items-center gap-1">
              <SparklesIcon className="w-3 h-3 text-indigo-500" />
              Knowledge Hub
            </p>
          </div>
        </div>
      </div>
      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2 text-[18px] font-semibold">
          {navItems.map((item) => {
            const Icon = item.icon;
            const IconSolid = item.iconSolid;
            const isActive = location === item.href;
            
            return (
              <li key={item.href}>
                <Link href={item.href}>
                  <div className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200 cursor-pointer ${
                    isActive 
                      ? `text-white bg-gradient-to-r ${item.gradient} shadow-lg transform scale-105` 
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:shadow-md hover:scale-102"
                  }`}>
                    <div className={`p-1 rounded-lg mr-3 ${isActive ? 'bg-white/20' : 'bg-slate-100'}`}>
                      {isActive ? (
                        <IconSolid className="w-5 h-5" />
                      ) : (
                        <Icon className="w-5 h-5" />
                      )}
                    </div>
                    <span className="font-medium">{item.label}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Categories Filter */}
        <div className="mt-8">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
            Categories
          </h3>
          <ul className="space-y-1">
            <li>
              <button
                onClick={() => onCategoryFilter("")}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-sm rounded-md transition-colors text-left ${
                  selectedCategory === ""
                    ? "text-primary bg-primary/10"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <span>All Categories</span>
              </button>
            </li>
            {categories.map((category) => (
              <li key={category.name}>
                <button
                  onClick={() => onCategoryFilter(category.name)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 text-sm rounded-md transition-colors text-left ${
                    selectedCategory === category.name
                      ? "text-primary bg-primary/10"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <span>{category.name}</span>
                  <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                    {category.count}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      {/* User Profile */}
      <div className="p-4 border-t border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-slate-400 to-slate-600 rounded-full flex items-center justify-center">
            <span className="text-white text-sm font-medium">U</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">Knowledge Explorer</p>
            <p className="text-xs text-slate-500 truncate">Explorer</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
