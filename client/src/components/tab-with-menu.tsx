import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { KnowledgeItem } from '@shared/schema';

interface TabWithMenuProps {
  items: KnowledgeItem[];
  categoryData: any;
  selectedCategory: string;
  onCategorySelect: (category: string, path: string[]) => void;
  children: React.ReactNode;
}

export function TabWithMenu({ 
  items, 
  categoryData, 
  selectedCategory, 
  onCategorySelect,
  children 
}: TabWithMenuProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const renderHierarchy = (
    data: any, 
    parentPath: string[] = [], 
    level: number = 0
  ) => {
    if (!data || typeof data !== 'object') return null;

    return Object.entries(data).map(([key, value]: [string, any]) => {
      const currentPath = [...parentPath, key];
      const hasSubcategories = value.subcategories && Object.keys(value.subcategories).length > 0;
      const isExpanded = expandedCategories.has(currentPath.join('/'));
      const itemCount = value.count || value.items?.length || 0;

      return (
        <div key={key}>
          <button
            onClick={() => {
              if (hasSubcategories) {
                toggleCategory(currentPath.join('/'));
              }
              onCategorySelect(key, currentPath);
            }}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg transition-colors w-full text-left",
              "hover:bg-[#f5f7fa]",
              selectedCategory === key && "bg-[#e4f1ff] text-[#111827]",
              level === 0 ? "text-base font-medium" : level === 1 ? "text-sm" : "text-xs",
              selectedCategory !== key && "text-[#4b5563]"
            )}
            style={{ paddingLeft: `${(level * 16) + 12}px` }}
          >
            {hasSubcategories && (
              <ChevronRight className={cn(
                "h-3 w-3 transition-transform flex-shrink-0",
                isExpanded && "rotate-90"
              )} />
            )}
            {!hasSubcategories && <span className="w-3" />}
            <span className="flex-1 truncate">{key}</span>
            <span className="text-[10px] text-gray-500">{itemCount}</span>
          </button>

          {hasSubcategories && isExpanded && (
            <div className="mt-0.5">
              {renderHierarchy(value.subcategories, currentPath, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="flex h-full">
      {/* Left sidebar menu */}
      <div className="w-56 bg-white border-r border-[#ebecef] overflow-y-auto">
        <div className="p-4">
          <h3 className="text-base font-semibold text-[#4b5563] uppercase tracking-wider mb-3">
            Categories
          </h3>
          <div className="space-y-1">
            {renderHierarchy(categoryData)}
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="flex-1 overflow-hidden bg-[#f5f7fa]">
        {children}
      </div>
    </div>
  );
}