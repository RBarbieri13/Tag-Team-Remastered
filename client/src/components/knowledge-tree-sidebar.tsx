import { useState } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Category {
  name: string;
  count: number;
  subCategories?: { name: string; count: number }[];
}

interface KnowledgeTreeSidebarProps {
  categories: Category[];
  selectedCategory: string;
  onCategorySelect: (category: string) => void;
  onClearFilter: () => void;
}

export function KnowledgeTreeSidebar({ 
  categories, 
  selectedCategory, 
  onCategorySelect, 
  onClearFilter 
}: KnowledgeTreeSidebarProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const toggleCategory = (categoryName: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryName)) {
      newExpanded.delete(categoryName);
    } else {
      newExpanded.add(categoryName);
    }
    setExpandedCategories(newExpanded);
  };

  const categoryHierarchy = [
    {
      name: 'AI & Machine Learning',
      count: categories.find(c => c.name === 'AI Tools')?.count || 0,
      subCategories: [
        { name: 'Digital Assistant', count: 8 },
        { name: 'Text to Speech', count: 5 },
        { name: 'Machine Learning', count: 12 }
      ]
    },
    {
      name: 'Development',
      count: categories.find(c => c.name === 'Development')?.count || 0,
      subCategories: [
        { name: 'Web Development', count: 15 },
        { name: 'Mobile Development', count: 7 },
        { name: 'DevOps', count: 9 }
      ]
    },
    {
      name: 'Design & UX',
      count: categories.find(c => c.name === 'Design')?.count || 0,
      subCategories: [
        { name: 'UI Design', count: 11 },
        { name: 'UX Research', count: 6 },
        { name: 'Design Systems', count: 4 }
      ]
    },
    {
      name: 'SaaS & Products',
      count: categories.find(c => c.name === 'SaaS')?.count || 0,
      subCategories: [
        { name: 'Product Management', count: 13 },
        { name: 'SaaS Tools', count: 18 },
        { name: 'Business Strategy', count: 8 }
      ]
    },
    {
      name: 'Analytics & Data',
      count: categories.find(c => c.name === 'Analytics')?.count || 0,
      subCategories: [
        { name: 'Data Analysis', count: 10 },
        { name: 'Business Intelligence', count: 7 },
        { name: 'Metrics & KPIs', count: 5 }
      ]
    },
    {
      name: 'Marketing',
      count: categories.find(c => c.name === 'Marketing')?.count || 0,
      subCategories: [
        { name: 'Content Marketing', count: 9 },
        { name: 'SEO', count: 6 },
        { name: 'Social Media', count: 4 }
      ]
    }
  ];

  return (
    <div className="w-64 bg-white border-r border-gray-200 h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Knowledge Tree</h2>
          {selectedCategory && selectedCategory !== 'all' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilter}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
        {selectedCategory && selectedCategory !== 'all' && (
          <p className="text-xs text-gray-500 mt-1">
            Filtered by: {selectedCategory}
          </p>
        )}
      </div>

      {/* Tree Structure */}
      <div className="flex-1 overflow-y-auto p-2">
        {/* All Items */}
        <button
          onClick={() => onCategorySelect('all')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm
            ${selectedCategory === 'all' 
              ? 'bg-blue-50 text-blue-700 font-medium' 
              : 'text-gray-700 hover:bg-gray-50'
            }`}
        >
          <span>All Items</span>
          <span className="text-xs text-gray-500">
            {categories.reduce((sum, cat) => sum + cat.count, 0)}
          </span>
        </button>

        <div className="mt-4 space-y-1">
          {categoryHierarchy.map((category) => {
            const isExpanded = expandedCategories.has(category.name);
            const isSelected = selectedCategory === category.name;

            return (
              <div key={category.name}>
                {/* Parent Category */}
                <div className="flex items-center">
                  <button
                    onClick={() => toggleCategory(category.name)}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-500" />
                    )}
                  </button>
                  <button
                    onClick={() => onCategorySelect(category.name)}
                    className={`flex-1 flex items-center justify-between px-2 py-2 rounded-md text-sm
                      ${isSelected 
                        ? 'bg-blue-50 text-blue-700 font-medium' 
                        : 'text-gray-700 hover:bg-gray-50'
                      }`}
                  >
                    <span>{category.name}</span>
                    <span className="text-xs text-gray-500">{category.count}</span>
                  </button>
                </div>

                {/* Sub Categories */}
                {isExpanded && category.subCategories && (
                  <div className="ml-6 mt-1 space-y-1">
                    {category.subCategories.map((subCategory) => {
                      const isSubSelected = selectedCategory === subCategory.name;
                      return (
                        <button
                          key={subCategory.name}
                          onClick={() => onCategorySelect(subCategory.name)}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-md text-sm
                            ${isSubSelected 
                              ? 'bg-blue-50 text-blue-700 font-medium' 
                              : 'text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                          <span>{subCategory.name}</span>
                          <span className="text-xs text-gray-500">{subCategory.count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}