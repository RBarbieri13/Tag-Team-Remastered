import { useState, useMemo } from "react";
import { ChevronRight, ChevronDown, Star, Edit, Delete, ExternalLink, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import type { KnowledgeItem } from "@shared/schema";

interface HierarchicalKnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onSelectItem: (item: KnowledgeItem) => void;
  isLoading?: boolean;
}

interface GroupedItems {
  [key: string]: {
    items: KnowledgeItem[];
    subCategories: {
      [key: string]: KnowledgeItem[];
    };
  };
}

// Type mapping based on the image
const TYPE_MAPPING: Record<string, string> = {
  'SaaS': 'Implementation',
  'AI Tools': 'Implementation',
  'Development': 'Code Repository',
  'E-commerce': 'Implementation',
  'Resources': 'Documentation',
  'Data & Analytics': 'Dataset',
  'Productivity': 'Implementation',
  'Marketing': 'Implementation',
  'Design': 'Implementation',
  'Finance': 'Implementation',
  'Security': 'Implementation',
  'Communication': 'Implementation',
  'Education': 'Documentation',
  'Healthcare': 'Implementation',
  'Travel': 'Implementation',
  'Entertainment': 'Implementation',
  'Gaming': 'Implementation',
  'News': 'Documentation',
  'Research': 'Research Paper',
  'Other': 'Documentation',
  'Uncategorized': 'Documentation'
};

export function HierarchicalKnowledgeTable({ 
  items, 
  onToggleFavorite, 
  onEdit, 
  onDelete, 
  onSelectItem,
  isLoading 
}: HierarchicalKnowledgeTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [expandedSubCategories, setExpandedSubCategories] = useState<Set<string>>(new Set());

  // Group items by category and subcategory
  const groupedItems = useMemo(() => {
    const filtered = items.filter(item =>
      item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const grouped: GroupedItems = {};
    
    filtered.forEach(item => {
      const category = item.category || 'Uncategorized';
      if (!grouped[category]) {
        grouped[category] = {
          items: [],
          subCategories: {}
        };
      }

      if (item.subCategory) {
        if (!grouped[category].subCategories[item.subCategory]) {
          grouped[category].subCategories[item.subCategory] = [];
        }
        grouped[category].subCategories[item.subCategory].push(item);
      } else {
        grouped[category].items.push(item);
      }
    });

    return grouped;
  }, [items, searchTerm]);

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(category)) {
      newExpanded.delete(category);
    } else {
      newExpanded.add(category);
    }
    setExpandedCategories(newExpanded);
  };

  const toggleSubCategory = (category: string, subCategory: string) => {
    const key = `${category}-${subCategory}`;
    const newExpanded = new Set(expandedSubCategories);
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpandedSubCategories(newExpanded);
  };

  const getColumnWidth = (content: string, minWidth: number = 100, maxWidth: number = 300) => {
    const baseWidth = content.length * 8; // Approximate character width
    return Math.max(minWidth, Math.min(maxWidth, baseWidth));
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`}
      />
    ));
  };

  const renderItem = (item: KnowledgeItem, level: number = 0) => {
    const itemType = TYPE_MAPPING[item.category || 'Uncategorized'] || 'Documentation';
    const paddingLeft = level * 20;

    return (
      <div
        key={item.id}
        className="border-b border-gray-100 hover:bg-gray-50 transition-colors duration-150"
      >
        <div className="flex items-center p-3 gap-3" style={{ paddingLeft }}>
          {/* Name Column */}
          <div className="flex-1 min-w-0" style={{ width: getColumnWidth(item.name || '', 200, 400) }}>
            <div className="font-medium text-sm truncate">{item.name}</div>
            {item.description && (
              <div className="text-xs text-gray-500 truncate mt-1">{item.description}</div>
            )}
          </div>

          {/* Type Column */}
          <div className="w-32 flex-shrink-0">
            <Badge 
              variant={itemType === 'Implementation' ? 'default' : 
                     itemType === 'Code Repository' ? 'secondary' :
                     itemType === 'Research Paper' ? 'outline' : 'secondary'}
              className="text-xs"
            >
              {itemType}
            </Badge>
          </div>

          {/* Tags Column */}
          <div className="w-48 flex-shrink-0">
            <div className="flex flex-wrap gap-1">
              {item.tags?.slice(0, 3).map((tag, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {item.tags && item.tags.length > 3 && (
                <span className="text-xs text-gray-500">+{item.tags.length - 3}</span>
              )}
            </div>
          </div>

          {/* Company Column */}
          <div className="w-32 flex-shrink-0">
            <div className="text-xs text-gray-600 truncate">{item.company || '-'}</div>
          </div>

          {/* Rating Column */}
          <div className="w-24 flex-shrink-0">
            <div className="flex items-center gap-1">
              {renderStars(item.rating || 0)}
            </div>
          </div>

          {/* Actions Column */}
          <div className="w-32 flex-shrink-0">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onSelectItem(item)}
                className="p-1"
              >
                <Eye className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onToggleFavorite(item.id, !item.favorite)}
                className="p-1"
              >
                <Star className={`w-4 h-4 ${item.favorite ? 'text-yellow-500 fill-yellow-500' : 'text-gray-400'}`} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(item)}
                className="p-1"
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(item.id)}
                className="p-1"
              >
                <Delete className="w-4 h-4" />
              </Button>
              {item.url && (
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="p-1"
                >
                  <a href={item.url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-lg">Loading knowledge items...</div>
      </div>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        {/* Search */}
        <div className="p-4 border-b">
          <Input
            placeholder="Search knowledge items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>

        {/* Table Header */}
        <div className="bg-gray-50 border-b">
          <div className="flex items-center p-3 gap-3 font-medium text-sm text-gray-700">
            <div className="flex-1 min-w-0" style={{ width: '300px' }}>Name</div>
            <div className="w-32 flex-shrink-0">Type</div>
            <div className="w-48 flex-shrink-0">Tags</div>
            <div className="w-32 flex-shrink-0">Company</div>
            <div className="w-24 flex-shrink-0">Rating</div>
            <div className="w-32 flex-shrink-0">Actions</div>
          </div>
        </div>

        {/* Table Content */}
        <div className="max-h-[600px] overflow-y-auto">
          {Object.entries(groupedItems).map(([category, data]) => {
            const isExpanded = expandedCategories.has(category);
            const categoryType = TYPE_MAPPING[category] || 'Documentation';
            const totalItems = data.items.length + Object.values(data.subCategories).reduce((sum, items) => sum + items.length, 0);

            return (
              <div key={category}>
                {/* Category Header */}
                <div className="bg-blue-50 border-b border-blue-200">
                  <div className="flex items-center p-3 gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleCategory(category)}
                      className="p-1"
                    >
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </Button>
                    <div className="flex-1 font-semibold text-sm">{category}</div>
                    <div className="w-32 flex-shrink-0">
                      <Badge variant="default" className="text-xs">
                        {categoryType}
                      </Badge>
                    </div>
                    <div className="w-48 flex-shrink-0">
                      <span className="text-xs text-blue-600">{totalItems} items</span>
                    </div>
                    <div className="w-32 flex-shrink-0"></div>
                    <div className="w-24 flex-shrink-0"></div>
                    <div className="w-32 flex-shrink-0"></div>
                  </div>
                </div>

                {isExpanded && (
                  <div>
                    {/* Direct category items */}
                    {data.items.map(item => renderItem(item, 1))}

                    {/* Subcategories */}
                    {Object.entries(data.subCategories).map(([subCategory, subItems]) => {
                      const subKey = `${category}-${subCategory}`;
                      const isSubExpanded = expandedSubCategories.has(subKey);

                      return (
                        <div key={subKey}>
                          {/* Subcategory Header */}
                          <div className="bg-green-50 border-b border-green-200">
                            <div className="flex items-center p-3 gap-3" style={{ paddingLeft: 20 }}>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleSubCategory(category, subCategory)}
                                className="p-1"
                              >
                                {isSubExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                              </Button>
                              <div className="flex-1 font-medium text-sm">{subCategory}</div>
                              <div className="w-32 flex-shrink-0">
                                <Badge variant="secondary" className="text-xs">
                                  {categoryType}
                                </Badge>
                              </div>
                              <div className="w-48 flex-shrink-0">
                                <span className="text-xs text-green-600">{subItems.length} items</span>
                              </div>
                              <div className="w-32 flex-shrink-0"></div>
                              <div className="w-24 flex-shrink-0"></div>
                              <div className="w-32 flex-shrink-0"></div>
                            </div>
                          </div>

                          {isSubExpanded && subItems.map(item => renderItem(item, 2))}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}