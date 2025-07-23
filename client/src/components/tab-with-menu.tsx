import React from 'react';
import { KnowledgeItem } from '@shared/schema';
import TreeView from './TreeView';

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



  return (
    <div className="flex h-full">
      {/* Left sidebar menu */}
      <div className="w-56 bg-white border-r border-[#ebecef] overflow-y-auto">
        <div className="p-4">
          <h3 className="text-base font-semibold text-[#4b5563] uppercase tracking-wider mb-3">
            Categories
          </h3>
          <div className="space-y-1">
            <TreeView 
              data={categoryData}
              selectedCategory={selectedCategory}
              onCategorySelect={onCategorySelect}
            />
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