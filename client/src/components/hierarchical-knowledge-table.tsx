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

  // Enhanced column width calculation based on content analysis
  const getColumnWidth = (content: string, columnType: string, minWidth: number = 100, maxWidth: number = 500) => {
    if (!content) return minWidth;
    
    // Base character width calculations
    const averageCharWidth = 8;
    const baseWidth = content.length * averageCharWidth;
    
    // Column-specific adjustments
    const columnAdjustments = {
      'name': { min: 200, max: 600, multiplier: 1.2 }, // Names need more space
      'description': { min: 150, max: 400, multiplier: 1.0 },
      'type': { min: 100, max: 150, multiplier: 0.8 }, // Types are usually short
      'tags': { min: 120, max: 300, multiplier: 1.1 },
      'company': { min: 80, max: 200, multiplier: 0.9 },
      'rating': { min: 80, max: 120, multiplier: 0.6 }, // Fixed width for stars
      'actions': { min: 120, max: 160, multiplier: 0.5 } // Fixed width for buttons
    };
    
    const config = columnAdjustments[columnType] || { min: minWidth, max: maxWidth, multiplier: 1.0 };
    const adjustedWidth = baseWidth * config.multiplier;
    
    return Math.max(config.min, Math.min(config.max, adjustedWidth));
  };

  // Calculate optimal column widths based on all visible content
  const calculateOptimalColumnWidths = useMemo(() => {
    const sampleSize = Math.min(50, items.length); // Sample first 50 items for performance
    const sampleItems = items.slice(0, sampleSize);
    
    const columnWidths = {
      name: 200,
      type: 120,
      tags: 180,
      company: 140,
      rating: 100,
      actions: 140
    };
    
    // Analyze content to determine optimal widths
    sampleItems.forEach(item => {
      // Name column - consider both name and description
      const nameContent = `${item.name || ''} ${item.description || ''}`.substring(0, 100);
      columnWidths.name = Math.max(columnWidths.name, getColumnWidth(nameContent, 'name'));
      
      // Type column
      const itemType = TYPE_MAPPING[item.category || 'Uncategorized'] || 'Documentation';
      columnWidths.type = Math.max(columnWidths.type, getColumnWidth(itemType, 'type'));
      
      // Tags column - calculate based on tag count and length
      const tagsContent = (item.tags || []).slice(0, 3).join(', ');
      columnWidths.tags = Math.max(columnWidths.tags, getColumnWidth(tagsContent, 'tags'));
      
      // Company column
      columnWidths.company = Math.max(columnWidths.company, getColumnWidth(item.company || '', 'company'));
    });
    
    return columnWidths;
  }, [items, searchTerm]);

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
          {/* Name Column - Dynamic width based on content */}
          <div 
            className="flex-shrink-0 min-w-0" 
            style={{ width: `${calculateOptimalColumnWidths.name}px` }}
          >
            <div className="font-medium text-sm truncate" title={item.name}>
              {item.name}
            </div>
            {item.description && (
              <div className="text-xs text-gray-500 truncate mt-1" title={item.description}>
                {item.description}
              </div>
            )}
          </div>

          {/* Type Column - Dynamic width */}
          <div 
            className="flex-shrink-0" 
            style={{ width: `${calculateOptimalColumnWidths.type}px` }}
          >
            <Badge 
              variant={itemType === 'Implementation' ? 'default' : 
                     itemType === 'Code Repository' ? 'secondary' :
                     itemType === 'Research Paper' ? 'outline' : 'secondary'}
              className="text-xs"
            >
              {itemType}
            </Badge>
          </div>

          {/* Tags Column - Dynamic width based on tag content */}
          <div 
            className="flex-shrink-0" 
            style={{ width: `${calculateOptimalColumnWidths.tags}px` }}
          >
            <div className="flex flex-wrap gap-1">
              {item.tags?.slice(0, 3).map((tag, index) => (
                <Badge key={index} variant="secondary" className="text-xs" title={tag}>
                  {tag}
                </Badge>
              ))}
              {item.tags && item.tags.length > 3 && (
                <span className="text-xs text-gray-500" title={`${item.tags.length - 3} more tags`}>
                  +{item.tags.length - 3}
                </span>
              )}
            </div>
          </div>

          {/* Company Column - Dynamic width */}
          <div 
            className="flex-shrink-0" 
            style={{ width: `${calculateOptimalColumnWidths.company}px` }}
          >
            <div className="text-xs text-gray-600 truncate" title={item.company || 'No company specified'}>
              {item.company || '-'}
            </div>
          </div>

          {/* Rating Column - Fixed optimal width */}
          <div 
            className="flex-shrink-0" 
            style={{ width: `${calculateOptimalColumnWidths.rating}px` }}
          >
            <div className="flex items-center gap-1">
              {renderStars(item.rating || 0)}
            </div>
          </div>

          {/* Actions Column - Fixed optimal width */}
          <div 
            className="flex-shrink-0" 
            style={{ width: `${calculateOptimalColumnWidths.actions}px` }}
          >
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onSelectItem(item)}
                className="p-1"
                title="View relationships"
              >
                <Eye className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onToggleFavorite(item.id, !item.favorite)}
                className="p-1"
                title={item.favorite ? "Remove from favorites" : "Add to favorites"}
              >
                <Star className={`w-4 h-4 ${item.favorite ? 'text-yellow-500 fill-yellow-500' : 'text-gray-400'}`} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(item)}
                className="p-1"
                title="Edit item"
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(item.id)}
                className="p-1"
                title="Delete item"
              >
                <Delete className="w-4 h-4" />
              </Button>
              {item.url && (
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="p-1"
                  title="Open in new tab"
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
        {/* Search and Column Info */}
        <div className="p-4 border-b bg-gray-50">
          <div className="flex items-center justify-between">
            <Input
              placeholder="Search knowledge items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <div className="flex items-center gap-4 text-xs text-gray-600">
              <span>Auto-sized columns based on content</span>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-100 border border-blue-300 rounded"></div>
                <span>Categories</span>
                <div className="w-3 h-3 bg-green-100 border border-green-300 rounded"></div>
                <span>Subcategories</span>
              </div>
            </div>
          </div>
        </div>

        {/* Table Header - Dynamic widths matching content */}
        <div className="bg-gray-50 border-b">
          <div className="flex items-center p-3 gap-3 font-medium text-sm text-gray-700">
            <div 
              className="flex-shrink-0 min-w-0" 
              style={{ width: `${calculateOptimalColumnWidths.name}px` }}
            >
              <div className="flex items-center gap-1">
                <span>Name</span>
                <span className="text-xs text-gray-500">({items.length} items)</span>
              </div>
            </div>
            <div 
              className="flex-shrink-0" 
              style={{ width: `${calculateOptimalColumnWidths.type}px` }}
            >
              Type
            </div>
            <div 
              className="flex-shrink-0" 
              style={{ width: `${calculateOptimalColumnWidths.tags}px` }}
            >
              Tags
            </div>
            <div 
              className="flex-shrink-0" 
              style={{ width: `${calculateOptimalColumnWidths.company}px` }}
            >
              Company
            </div>
            <div 
              className="flex-shrink-0" 
              style={{ width: `${calculateOptimalColumnWidths.rating}px` }}
            >
              Rating
            </div>
            <div 
              className="flex-shrink-0" 
              style={{ width: `${calculateOptimalColumnWidths.actions}px` }}
            >
              Actions
            </div>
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
                {/* Category Header - Dynamic widths */}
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
                    <div 
                      className="flex-shrink-0 font-semibold text-sm" 
                      style={{ width: `${calculateOptimalColumnWidths.name - 40}px` }}
                    >
                      {category}
                    </div>
                    <div 
                      className="flex-shrink-0" 
                      style={{ width: `${calculateOptimalColumnWidths.type}px` }}
                    >
                      <Badge variant="default" className="text-xs">
                        {categoryType}
                      </Badge>
                    </div>
                    <div 
                      className="flex-shrink-0" 
                      style={{ width: `${calculateOptimalColumnWidths.tags}px` }}
                    >
                      <span className="text-xs text-blue-600 font-medium">{totalItems} items</span>
                    </div>
                    <div 
                      className="flex-shrink-0" 
                      style={{ width: `${calculateOptimalColumnWidths.company}px` }}
                    ></div>
                    <div 
                      className="flex-shrink-0" 
                      style={{ width: `${calculateOptimalColumnWidths.rating}px` }}
                    ></div>
                    <div 
                      className="flex-shrink-0" 
                      style={{ width: `${calculateOptimalColumnWidths.actions}px` }}
                    ></div>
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
                          {/* Subcategory Header - Dynamic widths */}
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
                              <div 
                                className="flex-shrink-0 font-medium text-sm" 
                                style={{ width: `${calculateOptimalColumnWidths.name - 60}px` }}
                              >
                                {subCategory}
                              </div>
                              <div 
                                className="flex-shrink-0" 
                                style={{ width: `${calculateOptimalColumnWidths.type}px` }}
                              >
                                <Badge variant="secondary" className="text-xs">
                                  {categoryType}
                                </Badge>
                              </div>
                              <div 
                                className="flex-shrink-0" 
                                style={{ width: `${calculateOptimalColumnWidths.tags}px` }}
                              >
                                <span className="text-xs text-green-600 font-medium">{subItems.length} items</span>
                              </div>
                              <div 
                                className="flex-shrink-0" 
                                style={{ width: `${calculateOptimalColumnWidths.company}px` }}
                              ></div>
                              <div 
                                className="flex-shrink-0" 
                                style={{ width: `${calculateOptimalColumnWidths.rating}px` }}
                              ></div>
                              <div 
                                className="flex-shrink-0" 
                                style={{ width: `${calculateOptimalColumnWidths.actions}px` }}
                              ></div>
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