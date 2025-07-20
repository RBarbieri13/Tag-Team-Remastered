import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { KnowledgeItem } from '@shared/schema';
import { 
  ChevronRight, ChevronDown, Star, Filter, Search,
  Hash, Link as LinkIcon, Calendar, User, Building, Tag, GripVertical
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link } from 'wouter';
import logoImage from "@assets/c5f476ce-3d31-4534-84b7-b0f0cfa4b281_1752385464983.png";

interface UltraDenseKnowledgeGridProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onViewRelations: (item: KnowledgeItem) => void;
  selectedCategory?: string;
}

// Tab colors for different categories
const TAB_COLORS = {
  'All': 'bg-blue-500 hover:bg-blue-600 text-white',
  'AI Tools': 'bg-purple-500 hover:bg-purple-600 text-white',
  'SaaS': 'bg-green-500 hover:bg-green-600 text-white',
  'Development': 'bg-orange-500 hover:bg-orange-600 text-white',
  'E-commerce': 'bg-pink-500 hover:bg-pink-600 text-white',
  'Education': 'bg-yellow-500 hover:bg-yellow-600 text-white',
  'Finance': 'bg-red-500 hover:bg-red-600 text-white',
  'Healthcare': 'bg-teal-500 hover:bg-teal-600 text-white',
  'Productivity': 'bg-indigo-500 hover:bg-indigo-600 text-white',
  'Security': 'bg-gray-600 hover:bg-gray-700 text-white',
  'Marketing': 'bg-cyan-500 hover:bg-cyan-600 text-white',
  'Data & Analytics': 'bg-emerald-500 hover:bg-emerald-600 text-white',
  'Uncategorized': 'bg-gray-500 hover:bg-gray-600 text-white'
};

export function UltraDenseKnowledgeGrid({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  onViewRelations,
  selectedCategory: propsSelectedCategory
}: UltraDenseKnowledgeGridProps) {
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(propsSelectedCategory || 'All');
  const [filterType, setFilterType] = useState<string>('all');
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({
    expand: 24,
    id: 60,
    name: 300,
    category: 120,
    type: 120,
    tags: 100,
    rating: 80,
    actions: 60
  });
  const [isResizing, setIsResizing] = useState<string | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Load saved column widths
  React.useEffect(() => {
    const savedWidths = localStorage.getItem('column-widths');
    if (savedWidths) {
      setColumnWidths(prev => ({ ...prev, ...JSON.parse(savedWidths) }));
    }
  }, []);
  
  // Save column widths when they change
  React.useEffect(() => {
    if (!isResizing) {
      localStorage.setItem('column-widths', JSON.stringify(columnWidths));
    }
  }, [columnWidths, isResizing]);
  
  // Update selected category when prop changes
  React.useEffect(() => {
    if (propsSelectedCategory) {
      setSelectedCategory(propsSelectedCategory);
    }
  }, [propsSelectedCategory]);

  // Group items by category with real data only
  const categorizedItems = useMemo(() => {
    const grouped = items.reduce((acc, item) => {
      const category = item.category || 'Uncategorized';
      if (!acc[category]) acc[category] = [];
      acc[category].push(item);
      return acc;
    }, {} as Record<string, KnowledgeItem[]>);

    // Sort categories and ensure "All" is first
    const sortedCategories = Object.keys(grouped).sort();
    return {
      'All': items,
      ...Object.fromEntries(sortedCategories.map(cat => [cat, grouped[cat]]))
    };
  }, [items]);

  // Filter items based on search and filters
  const filteredItems = useMemo(() => {
    let filtered = selectedCategory === 'All' 
      ? items 
      : (categorizedItems as Record<string, KnowledgeItem[]>)[selectedCategory] || [];

    if (searchQuery) {
      filtered = filtered.filter((item: KnowledgeItem) =>
        item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags?.some((tag: string) => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    if (filterType !== 'all') {
      filtered = filtered.filter((item: KnowledgeItem) => item.type === filterType);
    }

    return filtered;
  }, [items, selectedCategory, categorizedItems, searchQuery, filterType]);

  // Handle row hover with delay
  const handleRowHover = useCallback((itemId: number) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    
    setHoveredRow(itemId);
    
    // Auto-expand on hover after 500ms
    hoverTimeoutRef.current = setTimeout(() => {
      setExpandedRows(prev => new Set(prev).add(itemId));
    }, 500);
  }, []);

  const handleRowLeave = useCallback(() => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    setHoveredRow(null);
  }, []);

  const toggleRowExpansion = useCallback((itemId: number) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  }, []);
  
  // Column resize handlers
  const handleMouseDown = useCallback((column: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(column);
  }, []);
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing || !containerRef.current) return;
    
    const containerRect = containerRef.current.getBoundingClientRect();
    const relativeX = e.clientX - containerRect.left;
    
    // Calculate cumulative width up to the resizing column
    let cumulativeWidth = 0;
    const columns = ['expand', 'id', 'name', 'category', 'type', 'tags', 'rating', 'actions'];
    for (const col of columns) {
      if (col === isResizing) {
        const newWidth = Math.max(30, relativeX - cumulativeWidth);
        setColumnWidths(prev => ({ ...prev, [col]: newWidth }));
        break;
      }
      cumulativeWidth += columnWidths[col];
    }
  }, [isResizing, columnWidths]);
  
  const handleMouseUp = useCallback(() => {
    setIsResizing(null);
  }, []);
  
  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);

  // Generate grid template columns based on widths
  const gridTemplateColumns = useMemo(() => {
    const columns = ['expand', 'id', 'name', 'category', 'type', 'tags', 'rating', 'actions'];
    return columns.map(col => `${columnWidths[col]}px`).join(' ');
  }, [columnWidths]);

  const renderCompactRow = (item: KnowledgeItem) => {
    const isExpanded = expandedRows.has(item.id);
    const isHovered = hoveredRow === item.id;

    return (
      <div key={item.id} className="border-b border-gray-200">
        {/* Main Row - Ultra Dense 24px height */}
        <div
          className={cn(
            "grid items-center h-6 px-2 text-xs cursor-pointer transition-colors"
          )}
          style={{ gridTemplateColumns }}
          onMouseEnter={() => handleRowHover(item.id)}
          onMouseLeave={handleRowLeave}
          onClick={() => toggleRowExpansion(item.id)}
        >
          {/* Expand Icon */}
          <div className="flex items-center justify-center">
            {isExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </div>

          {/* ID */}
          <div className="text-gray-500 text-[10px]">#{item.id}</div>

          {/* Name */}
          <div className="truncate font-medium pr-2">{item.name}</div>

          {/* Category */}
          <div className="truncate text-gray-600">
            {item.category || 'Uncategorized'}
          </div>

          {/* Type */}
          <div className="truncate">
            <Badge variant="outline" className="text-[10px] px-1 py-0">
              {item.type || 'Unknown'}
            </Badge>
          </div>

          {/* Tags */}
          <div className="flex gap-1 overflow-hidden">
            {item.tags?.slice(0, 2).map((tag, idx) => (
              <Badge key={idx} variant="secondary" className="text-[10px] px-1 py-0">
                {tag}
              </Badge>
            ))}
          </div>

          {/* Rating */}
          <div className="flex items-center justify-center">
            <div className="flex items-center gap-0.5">
              <Star className={cn("h-3 w-3", item.rating && item.rating > 0 ? "fill-yellow-400 text-yellow-400" : "text-gray-300")} />
              <span className="text-[10px]">{item.rating || 0}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-4 w-4 p-0"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(item.id);
              }}
            >
              <Star className={cn("h-3 w-3", item.favorite ? "fill-yellow-400 text-yellow-400" : "text-gray-400")} />
            </Button>
          </div>
        </div>

        {/* Expanded Content */}
        {isExpanded && (
          <div className="bg-gray-50 p-4 border-t border-gray-200">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <h4 className="font-semibold mb-2">Details</h4>
                <p className="text-gray-600 mb-2">{item.description}</p>
                
                {item.creator && (
                  <div className="flex items-center gap-1 mb-1">
                    <User className="h-3 w-3 text-gray-400" />
                    <span className="text-gray-600">Creator: {item.creator}</span>
                  </div>
                )}
                
                {item.company && (
                  <div className="flex items-center gap-1 mb-1">
                    <Building className="h-3 w-3 text-gray-400" />
                    <span className="text-gray-600">Organization: {item.company}</span>
                  </div>
                )}
                
                {item.dateAdded && (
                  <div className="flex items-center gap-1 mb-1">
                    <Calendar className="h-3 w-3 text-gray-400" />
                    <span className="text-gray-600">
                      Added: {new Date(item.dateAdded).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>

              <div>
                {item.functionality && (
                  <div className="mb-2">
                    <h4 className="font-semibold mb-1">Functionality</h4>
                    <p className="text-gray-600">{item.functionality}</p>
                  </div>
                )}

                {item.linkedTools && item.linkedTools.length > 0 && (
                  <div className="mb-2">
                    <h4 className="font-semibold mb-1">Linked Tools</h4>
                    <div className="flex flex-wrap gap-1">
                      {item.linkedTools.map((tool, idx) => (
                        <Badge key={idx} variant="outline" className="text-[10px]">
                          {tool}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {item.url && (
                  <div className="flex items-center gap-1">
                    <LinkIcon className="h-3 w-3 text-gray-400" />
                    <a 
                      href={item.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-xs"
                    >
                      View Source
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 mt-3 pt-3 border-t border-gray-200">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onEdit(item)}
                className="text-xs h-6"
              >
                Edit
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onDelete(item.id)}
                className="text-xs h-6 text-red-600 hover:text-red-700"
              >
                Delete
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onViewRelations(item)}
                className="text-xs h-6"
              >
                View Relations
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header with Logo */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-3">
          <img 
            src={logoImage} 
            alt="TagTeam Logo" 
            className="h-8 w-8 object-contain"
          />
          <h1 className="text-xl font-bold">TagTeam Knowledge Hub</h1>
        </div>
        
        {/* Search and Filters */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-sm w-64"
            />
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="h-8">
              <Filter className="h-3 w-3 mr-1" />
              Filter
            </Button>
            <Link href="/table-structure">
              <Button variant="outline" size="sm" className="h-8">
                View Structure
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Colored Category Tabs */}
      <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="flex-1 flex flex-col">
        <TabsList className="h-10 p-0 bg-transparent border-b rounded-none justify-start overflow-x-auto flex-nowrap">
          {Object.entries(categorizedItems).map(([category, categoryItems]) => (
            <TabsTrigger
              key={category}
              value={category}
              className={cn(
                "h-10 px-4 rounded-none border-r last:border-r-0 data-[state=active]:shadow-none transition-colors text-sm",
                selectedCategory === category ? TAB_COLORS[category as keyof typeof TAB_COLORS] : "bg-gray-100 hover:bg-gray-200"
              )}
            >
              {category} ({categoryItems.length})
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedCategory} className="flex-1 m-0 overflow-auto" ref={containerRef}>
          {/* Grid Header */}
          <div 
            className="grid items-center h-8 px-2 bg-gray-100 border-b text-xs font-semibold sticky top-0 z-10"
            style={{ gridTemplateColumns }}
          >
            <div className="relative">
              <div className="absolute right-0 top-0 h-full w-1 hover:bg-blue-500 cursor-col-resize" 
                onMouseDown={handleMouseDown('expand')} />
            </div>
            <div className="relative">
              ID
              <div className="absolute right-0 top-0 h-full w-1 hover:bg-blue-500 cursor-col-resize" 
                onMouseDown={handleMouseDown('id')} />
            </div>
            <div className="relative">
              Name
              <div className="absolute right-0 top-0 h-full w-1 hover:bg-blue-500 cursor-col-resize" 
                onMouseDown={handleMouseDown('name')} />
            </div>
            <div className="relative">
              Category
              <div className="absolute right-0 top-0 h-full w-1 hover:bg-blue-500 cursor-col-resize" 
                onMouseDown={handleMouseDown('category')} />
            </div>
            <div className="relative">
              Type
              <div className="absolute right-0 top-0 h-full w-1 hover:bg-blue-500 cursor-col-resize" 
                onMouseDown={handleMouseDown('type')} />
            </div>
            <div className="relative">
              Tags
              <div className="absolute right-0 top-0 h-full w-1 hover:bg-blue-500 cursor-col-resize" 
                onMouseDown={handleMouseDown('tags')} />
            </div>
            <div className="relative text-center">
              Rating
              <div className="absolute right-0 top-0 h-full w-1 hover:bg-blue-500 cursor-col-resize" 
                onMouseDown={handleMouseDown('rating')} />
            </div>
            <div className="text-center">Actions</div>
          </div>

          {/* Data Rows */}
          <div className="overflow-auto">
            {filteredItems.map((item: KnowledgeItem) => renderCompactRow(item))}
          </div>

          {/* Status Bar */}
          <div className="h-6 px-4 flex items-center justify-between bg-gray-50 border-t text-xs text-gray-600">
            <span>Showing {filteredItems.length} items</span>
            <span>{expandedRows.size} expanded</span>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}