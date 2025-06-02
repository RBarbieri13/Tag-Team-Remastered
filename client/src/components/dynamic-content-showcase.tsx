import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  ExternalLink, 
  Star, 
  Calendar, 
  Tag, 
  Filter,
  Grid3X3,
  List,
  Search,
  Sparkles,
  TrendingUp,
  Eye,
  Clock,
  Hash
} from "lucide-react";
import type { KnowledgeItem } from "@shared/schema";

interface DynamicContentShowcaseProps {
  items: KnowledgeItem[];
  onItemClick: (item: KnowledgeItem) => void;
  onToggleFavorite: (id: number, favorite: boolean) => void;
}

export function DynamicContentShowcase({ 
  items, 
  onItemClick, 
  onToggleFavorite 
}: DynamicContentShowcaseProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterQuery, setFilterQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'category' | 'favorite'>('recent');

  // Get unique categories from items
  const categories = useMemo(() => {
    const categorySet = new Set(items.map(item => item.category).filter(Boolean));
    return Array.from(categorySet);
  }, [items]);

  // Filter and sort items
  const processedItems = useMemo(() => {
    let filtered = items;

    // Apply text filter
    if (filterQuery) {
      const query = filterQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.name?.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.category?.toLowerCase().includes(query) ||
        item.tags?.some(tag => tag.toLowerCase().includes(query))
      );
    }

    // Apply category filter
    if (selectedCategory) {
      filtered = filtered.filter(item => item.category === selectedCategory);
    }

    // Sort items
    switch (sortBy) {
      case 'recent':
        return filtered.sort((a, b) => 
          new Date(b.dateAdded || 0).getTime() - new Date(a.dateAdded || 0).getTime()
        );
      case 'name':
        return filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      case 'category':
        return filtered.sort((a, b) => (a.category || '').localeCompare(b.category || ''));
      case 'favorite':
        return filtered.sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));
      default:
        return filtered;
    }
  }, [items, filterQuery, selectedCategory, sortBy]);

  const getCategoryColor = (category: string) => {
    const colors = {
      'AI Tools': 'from-blue-500 to-purple-600',
      'Videos': 'from-red-500 to-pink-600',
      'Documentation': 'from-green-500 to-emerald-600',
      'Programming': 'from-indigo-500 to-blue-600',
      'Design': 'from-pink-500 to-rose-600',
      'Business': 'from-yellow-500 to-orange-600',
      'Other': 'from-gray-500 to-slate-600'
    };
    return colors[category as keyof typeof colors] || colors['Other'];
  };

  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace('www.', '');
    } catch {
      return url;
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return date.toLocaleDateString();
  };

  const GridView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {processedItems.map((item) => (
        <Card 
          key={item.id} 
          className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-blue-200 bg-gradient-to-br from-white to-gray-50"
          onClick={() => onItemClick(item)}
        >
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className={`w-12 h-12 bg-gradient-to-r ${getCategoryColor(item.category || 'Other')} rounded-xl flex items-center justify-center mb-3 shadow-lg`}>
                  <span className="text-white font-bold text-lg">
                    {(item.name || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
                <h3 className="font-bold text-gray-900 text-sm leading-tight truncate group-hover:text-blue-600 transition-colors">
                  {item.name || 'Untitled'}
                </h3>
                <p className="text-xs text-gray-600 mt-1 truncate">
                  {getDomain(item.url)}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(item.id, !item.favorite);
                }}
                className="ml-2 p-1 hover:bg-yellow-50 rounded-full transition-colors"
              >
                <Star 
                  className={`h-4 w-4 ${
                    item.favorite 
                      ? 'text-yellow-500 fill-yellow-500' 
                      : 'text-gray-300 hover:text-yellow-400'
                  }`} 
                />
              </button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              <Badge 
                className={`bg-gradient-to-r ${getCategoryColor(item.category || 'Other')} text-white text-xs font-semibold px-2 py-1 border-0`}
              >
                {item.category || 'Uncategorized'}
              </Badge>
              
              {item.description && (
                <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
                  {item.description}
                </p>
              )}
              
              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {item.tags.slice(0, 2).map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs px-1 py-0.5">
                      {tag}
                    </Badge>
                  ))}
                  {item.tags.length > 2 && (
                    <Badge variant="secondary" className="text-xs px-1 py-0.5">
                      +{item.tags.length - 2}
                    </Badge>
                  )}
                </div>
              )}
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDate(item.dateAdded)}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 hover:bg-blue-50"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(item.url, '_blank');
                  }}
                >
                  <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  const ListView = () => (
    <div className="space-y-3">
      {processedItems.map((item) => (
        <Card 
          key={item.id}
          className="group hover:shadow-md transition-all duration-200 cursor-pointer border hover:border-blue-200"
          onClick={() => onItemClick(item)}
        >
          <CardContent className="p-4">
            <div className="flex items-center space-x-4">
              <div className={`w-10 h-10 bg-gradient-to-r ${getCategoryColor(item.category || 'Other')} rounded-lg flex items-center justify-center shadow-lg flex-shrink-0`}>
                <span className="text-white font-bold text-sm">
                  {(item.name || 'U').charAt(0).toUpperCase()}
                </span>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                    {item.name || 'Untitled'}
                  </h3>
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(item.id, !item.favorite);
                      }}
                      className="p-1 hover:bg-yellow-50 rounded-full transition-colors"
                    >
                      <Star 
                        className={`h-4 w-4 ${
                          item.favorite 
                            ? 'text-yellow-500 fill-yellow-500' 
                            : 'text-gray-300 hover:text-yellow-400'
                        }`} 
                      />
                    </button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 hover:bg-blue-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(item.url, '_blank');
                      }}
                    >
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                
                <div className="flex items-center space-x-4 mt-1">
                  <Badge 
                    className={`bg-gradient-to-r ${getCategoryColor(item.category || 'Other')} text-white text-xs font-semibold px-2 py-1 border-0`}
                  >
                    {item.category || 'Uncategorized'}
                  </Badge>
                  <span className="text-xs text-gray-500">{getDomain(item.url)}</span>
                  <span className="text-xs text-gray-500">{formatDate(item.dateAdded)}</span>
                </div>
                
                {item.description && (
                  <p className="text-sm text-gray-600 mt-2 line-clamp-1">
                    {item.description}
                  </p>
                )}
                
                {item.tags && item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {item.tags.slice(0, 4).map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs px-1 py-0.5">
                        {tag}
                      </Badge>
                    ))}
                    {item.tags.length > 4 && (
                      <Badge variant="secondary" className="text-xs px-1 py-0.5">
                        +{item.tags.length - 4}
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header with controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-gray-900">Knowledge Collection</h2>
          <p className="text-gray-600">
            {processedItems.length} of {items.length} items
            {selectedCategory && ` in ${selectedCategory}`}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className="px-3"
          >
            <Grid3X3 className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('list')}
            className="px-3"
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Input
            placeholder="Search items..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white"
        >
          <option value="">All Categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white"
        >
          <option value="recent">Recent</option>
          <option value="name">Name</option>
          <option value="category">Category</option>
          <option value="favorite">Favorites</option>
        </select>
      </div>

      {/* Content */}
      {processedItems.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gradient-to-r from-gray-300 to-gray-400 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Search className="h-8 w-8 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No items found</h3>
          <p className="text-gray-600">Try adjusting your search or filter criteria.</p>
        </div>
      ) : (
        <>
          {viewMode === 'grid' ? <GridView /> : <ListView />}
        </>
      )}
    </div>
  );
}