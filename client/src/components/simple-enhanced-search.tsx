import { useState } from 'react';
import { Search, Sparkles, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SimpleEnhancedSearchProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSemanticSearch?: (query: string) => void;
  placeholder?: string;
}

export function SimpleEnhancedSearch({
  searchQuery,
  onSearchChange,
  onSemanticSearch,
  placeholder = "Search knowledge items..."
}: SimpleEnhancedSearchProps) {
  const [searchMode, setSearchMode] = useState<'regular' | 'semantic'>('regular');

  const handleSearch = (value: string) => {
    onSearchChange(value);
    
    if (searchMode === 'semantic' && onSemanticSearch && value.trim()) {
      onSemanticSearch(value);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {/* Search Mode Toggle */}
      <Select
        value={searchMode}
        onValueChange={(value) => setSearchMode(value as 'regular' | 'semantic')}
      >
        <SelectTrigger className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="regular">
            <div className="flex items-center gap-2">
              <Search className="h-3 w-3" />
              Text
            </div>
          </SelectItem>
          <SelectItem value="semantic">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3 w-3" />
              AI
            </div>
          </SelectItem>
        </SelectContent>
      </Select>

      {/* Search Input */}
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder={searchMode === 'semantic' ? "Describe what you're looking for..." : placeholder}
          className="pl-10 pr-4 bg-[#d5d5f2]"
        />
        {searchMode === 'semantic' && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <Sparkles className="h-4 w-4 text-purple-500" />
          </div>
        )}
      </div>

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

      {/* Search Mode Indicator */}
      {searchQuery && (
        <Badge variant="secondary" className="gap-1">
          {searchMode === 'semantic' ? 'AI: ' : 'Text: '}
          {searchQuery.length > 15 ? `${searchQuery.substring(0, 15)}...` : searchQuery}
        </Badge>
      )}
    </div>
  );
}