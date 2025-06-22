import { useState } from "react";
import { ChevronDown, ChevronRight, FolderIcon, FileIcon, Star, ExternalLink, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { KnowledgeItem } from "@shared/schema";

interface CategoryGroup {
  id: string;
  name: string;
  color: string;
  items: KnowledgeItem[];
  isExpanded: boolean;
}

interface SimpleHierarchicalKBProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

export function SimpleHierarchicalKB({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  isLoading = false
}: SimpleHierarchicalKBProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(['AI Tools', 'Development', 'Programming'])
  );
  const [searchQuery, setSearchQuery] = useState("");

  // Smart categorization function
  const categorizeItem = (item: KnowledgeItem): string => {
    const name = item.name?.toLowerCase() || '';
    const url = item.url?.toLowerCase() || '';
    const description = item.description?.toLowerCase() || '';
    const category = item.category?.toLowerCase() || '';
    const tags = item.tags?.join(' ').toLowerCase() || '';
    
    const searchText = `${name} ${url} ${description} ${category} ${tags}`;

    // AI Tools patterns
    if (searchText.includes('ai') || searchText.includes('openai') || 
        searchText.includes('gpt') || searchText.includes('machine learning') ||
        url.includes('openai') || url.includes('anthropic') || 
        category.includes('ai')) {
      return 'AI Tools';
    }

    // Development patterns  
    if (searchText.includes('github') || searchText.includes('development') ||
        searchText.includes('code') || searchText.includes('repository') ||
        url.includes('github.com') || category.includes('development')) {
      return 'Development';
    }

    // Programming patterns
    if (searchText.includes('programming') || searchText.includes('tutorial') ||
        searchText.includes('javascript') || searchText.includes('python') ||
        searchText.includes('react') || category.includes('programming')) {
      return 'Programming';
    }

    // Video content
    if (searchText.includes('video') || searchText.includes('youtube') ||
        url.includes('youtube.com') || category.includes('video')) {
      return 'Videos';
    }

    // Documentation
    if (searchText.includes('docs') || searchText.includes('documentation') ||
        url.includes('/docs/') || category.includes('documentation')) {
      return 'Documentation';
    }

    // Articles and blogs
    if (searchText.includes('article') || searchText.includes('blog') ||
        url.includes('blog') || category.includes('article')) {
      return 'Articles';
    }

    // Tools and utilities
    if (searchText.includes('tool') || searchText.includes('utility') ||
        category.includes('tool')) {
      return 'Tools';
    }

    // Use existing category or default to Uncategorized
    return item.category || 'Uncategorized';
  };

  // Group items by category
  const categorizedItems = items.reduce((acc, item) => {
    const categoryName = categorizeItem(item);
    if (!acc[categoryName]) {
      acc[categoryName] = [];
    }
    acc[categoryName].push(item);
    return acc;
  }, {} as Record<string, KnowledgeItem[]>);

  // Create category groups with colors
  const categoryGroups: CategoryGroup[] = Object.entries(categorizedItems)
    .map(([name, items]) => {
      const colors: Record<string, string> = {
        'AI Tools': 'border-l-purple-500 bg-purple-50',
        'Development': 'border-l-blue-500 bg-blue-50',
        'Programming': 'border-l-green-500 bg-green-50',
        'Videos': 'border-l-red-500 bg-red-50',
        'Documentation': 'border-l-yellow-500 bg-yellow-50',
        'Articles': 'border-l-indigo-500 bg-indigo-50',
        'Tools': 'border-l-teal-500 bg-teal-50',
        'Uncategorized': 'border-l-gray-500 bg-gray-50'
      };

      return {
        id: name,
        name,
        color: colors[name] || 'border-l-gray-500 bg-gray-50',
        items: items.filter(item => {
          if (!searchQuery) return true;
          const searchText = `${item.name} ${item.description} ${item.url}`.toLowerCase();
          return searchText.includes(searchQuery.toLowerCase());
        }),
        isExpanded: expandedCategories.has(name)
      };
    })
    .filter(group => group.items.length > 0)
    .sort((a, b) => b.items.length - a.items.length); // Sort by item count

  const toggleCategory = (categoryName: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryName)) {
      newExpanded.delete(categoryName);
    } else {
      newExpanded.add(categoryName);
    }
    setExpandedCategories(newExpanded);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-sm text-gray-500">Loading knowledge base...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Knowledge Base Hierarchy</CardTitle>
            <Badge variant="outline">{items.length} items</Badge>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search knowledge base..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardHeader>
      </Card>

      {/* Category Groups */}
      <div className="space-y-3">
        {categoryGroups.map(group => (
          <Card key={group.id} className={`border-l-4 ${group.color}`}>
            <CardHeader className="pb-3">
              <div
                className="flex items-center justify-between cursor-pointer"
                onClick={() => toggleCategory(group.name)}
              >
                <div className="flex items-center gap-2">
                  {group.isExpanded ? 
                    <ChevronDown className="h-4 w-4 text-gray-600" /> : 
                    <ChevronRight className="h-4 w-4 text-gray-600" />
                  }
                  <FolderIcon className="h-5 w-5 text-gray-600" />
                  <CardTitle className="text-base">{group.name}</CardTitle>
                  <Badge variant="secondary" className="ml-2">
                    {group.items.length}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCategory(group.name);
                  }}
                >
                  {group.isExpanded ? 'Collapse' : 'Expand'}
                </Button>
              </div>
            </CardHeader>

            {group.isExpanded && (
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {group.items.map(item => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-lg border hover:bg-gray-50 transition-colors"
                    >
                      <FileIcon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-sm truncate">
                            {item.name || 'Untitled'}
                          </h4>
                          {item.favorite && (
                            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400 flex-shrink-0" />
                          )}
                          {item.rating && item.rating > 0 && (
                            <span className="text-xs text-gray-500">
                              {'★'.repeat(item.rating)}
                            </span>
                          )}
                        </div>
                        
                        {item.description && (
                          <p className="text-xs text-gray-600 truncate mb-1">
                            {item.description}
                          </p>
                        )}
                        
                        {item.tags && item.tags.length > 0 && (
                          <div className="flex gap-1 flex-wrap">
                            {item.tags.slice(0, 3).map((tag, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs px-1 py-0 h-4">
                                {tag}
                              </Badge>
                            ))}
                            {item.tags.length > 3 && (
                              <Badge variant="outline" className="text-xs px-1 py-0 h-4">
                                +{item.tags.length - 3}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onToggleFavorite(item.id, !item.favorite)}
                          className="h-7 w-7 p-0"
                        >
                          <Star className={`h-3 w-3 ${
                            item.favorite ? 'fill-yellow-400 text-yellow-400' : 'text-gray-400'
                          }`} />
                        </Button>
                        
                        {item.url && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(item.url, '_blank')}
                            className="h-7 w-7 p-0"
                          >
                            <ExternalLink className="h-3 w-3 text-gray-400" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {categoryGroups.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <FileIcon className="h-8 w-8 mx-auto mb-2 text-gray-300" />
            <p className="text-gray-500">No items found matching your search</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}