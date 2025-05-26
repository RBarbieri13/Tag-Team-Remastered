import { Link, useLocation } from "wouter";
import { Database, Youtube, Search, Network, Star } from "lucide-react";

interface Category {
  name: string;
  count: number;
}

interface SidebarProps {
  categories: Category[];
  onCategoryFilter: (category: string) => void;
  selectedCategory: string;
}

export function Sidebar({ categories, onCategoryFilter, selectedCategory }: SidebarProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Knowledge Base", icon: Database },
    { href: "/youtube", label: "YouTube Summarizer", icon: Youtube },
    { href: "/search", label: "Semantic Search", icon: Search },
    { href: "/knowledge-web", label: "Knowledge Web", icon: Network },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
      {/* Logo Section */}
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
            <Network className="text-white w-4 h-4" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">TagTeam</h1>
            <p className="text-sm text-slate-500">Knowledge Base</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            
            return (
              <li key={item.href}>
                <Link href={item.href}>
                  <div className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    isActive 
                      ? "text-primary bg-primary/10" 
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}>
                    <Icon className="mr-3 w-4 h-4" />
                    {item.label}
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
