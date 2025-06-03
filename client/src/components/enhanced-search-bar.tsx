import { useState, useCallback, useMemo } from 'react';
import { Search, Sparkles, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface EnhancedSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSemanticSearch?: (query: string) => void;
  categories?: Array<{ name: string; count: number }>;
  selectedCategories?: string[];
  onCategoriesChange?: (categories: string[]) => void;
  placeholder?: string;
}

export function EnhancedSearchBar({
  searchQuery,
  onSearchChange,
  onSemanticSearch,
  categories = [],
  selectedCategories = [],
  onCategoriesChange,
  placeholder = "Search knowledge items..."
}: EnhancedSearchBarProps) {
  const [searchMode, setSearchMode] = useState<'regular' | 'semantic'>('regular');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const handleSearch = useCallback((value: string) => {
    onSearchChange(value);
    
    if (searchMode === 'semantic' && onSemanticSearch && value.trim()) {
      onSemanticSearch(value);
    }
  }, [searchMode, onSearchChange, onSemanticSearch]);

  const handleCategoryToggle = useCallback((category: string) => {
    if (!onCategoriesChange) return;
    
    const newCategories = selectedCategories.includes(category)
      ? selectedCategories.filter(c => c !== category)
      : [...selectedCategories, category];
    
    onCategoriesChange(newCategories);
  }, [selectedCategories, onCategoriesChange]);

  const clearFilters = useCallback(() => {
    if (onCategoriesChange) {
      onCategoriesChange([]);
    }
    onSearchChange('');
  }, [onCategoriesChange, onSearchChange]);

  const activeFiltersCount = selectedCategories.length + (searchQuery ? 1 : 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {/* Search Mode Toggle */}
        <ToggleGroup
          type="single"
          value={searchMode}
          onValueChange={(value) => value && setSearchMode(value as 'regular' | 'semantic')}
          className="border rounded-lg p-1"
        >
          <ToggleGroupItem value="regular" size="sm" className="gap-1">
            <Search className="h-3 w-3" />
            Text
          </ToggleGroupItem>
          <ToggleGroupItem value="semantic" size="sm" className="gap-1">
            <Sparkles className="h-3 w-3" />
            AI
          </ToggleGroupItem>
        </ToggleGroup>

        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder={searchMode === 'semantic' ? "Describe what you're looking for..." : placeholder}
            className="pl-10 pr-4"
          />
          {searchMode === 'semantic' && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <Sparkles className="h-4 w-4 text-purple-500" />
            </div>
          )}
        </div>

        {/* Filter Button */}
        <Popover open={isFilterOpen} onOpenChange={setIsFilterOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1 relative">
              <Filter className="h-4 w-4" />
              Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 min-w-[16px] text-xs px-1">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80" align="end">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-sm">Filter by Category</h4>
                {activeFiltersCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="h-6 px-2 text-xs"
                  >
                    Clear all
                  </Button>
                )}
              </div>
              
              <Separator />
              
              <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto">
                {categories.map((category) => (
                  <label
                    key={category.name}
                    className="flex items-center justify-between p-2 rounded hover:bg-gray-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(category.name)}
                        onChange={() => handleCategoryToggle(category.name)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm truncate flex-1">{category.name}</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {category.count}
                    </Badge>
                  </label>
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Clear Search */}
        {searchQuery && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSearchChange('')}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Active Filters Display */}
      {(selectedCategories.length > 0 || searchQuery) && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-500">Active filters:</span>
          
          {searchQuery && (
            <Badge variant="secondary" className="gap-1">
              {searchMode === 'semantic' ? 'AI: ' : 'Text: '}
              {searchQuery.length > 20 ? `${searchQuery.substring(0, 20)}...` : searchQuery}
              <button onClick={() => onSearchChange('')}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          
          {selectedCategories.map((category) => (
            <Badge key={category} variant="secondary" className="gap-1">
              {category}
              <button onClick={() => handleCategoryToggle(category)}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}