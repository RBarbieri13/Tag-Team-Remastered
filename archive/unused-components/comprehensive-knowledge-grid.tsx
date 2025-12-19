import React, { useState, useMemo, useCallback } from 'react';
import { KnowledgeItem } from '@shared/schema';
import { 
  ChevronDown, ChevronRight, Search, Filter, SortAsc, SortDesc, 
  Star, Tag, Link, User, Building, Calendar, FileText, 
  Paperclip, MessageSquare, Code, MoreVertical, Eye,
  Layers, Hash, Globe, Wrench, BookOpen
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ComprehensiveKnowledgeGridProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onSelectItem: (item: KnowledgeItem) => void;
  onAddNote: (id: number, note: string) => void;
  onRateItem: (id: number, rating: number) => void;
}

// Extended column definitions with all fields
const COLUMNS = [
  { key: 'id', label: 'ID', width: '60px', sortable: true },
  { key: 'name', label: 'Name', width: '200px', sortable: true },
  { key: 'type', label: 'Type', width: '100px', sortable: true },
  { key: 'description', label: 'Summary', width: '250px' },
  { key: 'tags', label: 'Tags', width: '150px' },
  { key: 'topic', label: 'Topic/Category', width: '120px', sortable: true },
  { key: 'parentNodes', label: 'Hierarchy', width: '150px' },
  { key: 'creator', label: 'Creator', width: '120px', sortable: true },
  { key: 'organization', label: 'Organization', width: '120px', sortable: true },
  { key: 'linkedTools', label: 'Linked Tools', width: '150px' },
  { key: 'functionality', label: 'Functionality', width: '200px' },
  { key: 'dateAdded', label: 'Date Added', width: '100px', sortable: true },
  { key: 'rating', label: 'Rating', width: '80px', sortable: true },
  { key: 'status', label: 'Status', width: '80px' },
  { key: 'actions', label: 'Actions', width: '100px', fixed: true }
];

const TYPE_ICONS = {
  'article': BookOpen,
  'pdf': FileText,
  'tool': Wrench,
  'tutorial': Code,
  'code': Code,
  'video': Eye,
  'podcast': MessageSquare,
  'website': Globe,
  'document': FileText,
  'reference': Link,
  'Implementation': Wrench,
  'Dataset': Layers,
  'Code Repository': Code,
  'Research Paper': BookOpen,
  'Documentation': FileText,
  'Technical Guide': BookOpen
};

export function ComprehensiveKnowledgeGrid({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  onSelectItem,
  onAddNote,
  onRateItem
}: ComprehensiveKnowledgeGridProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState('all');
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [sortConfig, setSortConfig] = useState<{field: string, direction: 'asc' | 'desc'}>({
    field: 'dateAdded',
    direction: 'desc'
  });
  const [filterConfig, setFilterConfig] = useState<{
    type?: string;
    category?: string;
    rating?: number;
    dateRange?: { start: Date; end: Date };
  }>({});
  const [viewMode, setViewMode] = useState<'table' | 'grid' | 'compact'>('table');

  // Group items by category for tabs
  const categorizedItems = useMemo(() => {
    const grouped: Record<string, KnowledgeItem[]> = { all: items };
    
    items.forEach(item => {
      const category = item.category || 'Uncategorized';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(item);
    });
    
    return grouped;
  }, [items]);

  // Filter and sort items
  const processedItems = useMemo(() => {
    let filtered = categorizedItems[selectedTab] || [];
    
    // Apply search
    if (searchQuery) {
      filtered = filtered.filter(item => 
        item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
        item.creator?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.company?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Apply filters
    if (filterConfig.type) {
      filtered = filtered.filter(item => item.type === filterConfig.type);
    }
    if (filterConfig.rating) {
      filtered = filtered.filter(item => item.rating >= filterConfig.rating);
    }
    
    // Apply sorting
    return [...filtered].sort((a, b) => {
      const aVal = a[sortConfig.field as keyof KnowledgeItem];
      const bVal = b[sortConfig.field as keyof KnowledgeItem];
      
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [categorizedItems, selectedTab, searchQuery, filterConfig, sortConfig]);

  const handleSort = (field: string) => {
    setSortConfig(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleRowClick = (item: KnowledgeItem) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(item.id)) {
        newSet.delete(item.id);
      } else {
        newSet.add(item.id);
      }
      return newSet;
    });
    onSelectItem(item);
  };

  const renderStarRating = (item: KnowledgeItem) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map(star => (
          <Star
            key={star}
            className={cn(
              "w-3 h-3 cursor-pointer transition-colors",
              star <= (item.rating || 0) 
                ? "fill-yellow-400 text-yellow-400" 
                : "text-gray-300"
            )}
            onClick={(e) => {
              e.stopPropagation();
              onRateItem(item.id, star);
            }}
          />
        ))}
      </div>
    );
  };

  const renderTableView = () => (
    <div className="overflow-auto">
      <table className="w-full text-xs">
        <thead className="sticky top-0 bg-gray-50 border-b border-gray-200 z-10">
          <tr>
            <th className="w-8 p-2">
              <input 
                type="checkbox"
                className="w-3 h-3"
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedRows(new Set(processedItems.map(i => i.id)));
                  } else {
                    setSelectedRows(new Set());
                  }
                }}
              />
            </th>
            {COLUMNS.map(col => (
              <th
                key={col.key}
                className={cn(
                  "p-2 text-left font-medium text-gray-700",
                  col.sortable && "cursor-pointer hover:bg-gray-100"
                )}
                style={{ width: col.width, minWidth: col.width }}
                onClick={() => col.sortable && handleSort(col.key)}
              >
                <div className="flex items-center gap-1">
                  <span>{col.label}</span>
                  {col.sortable && sortConfig.field === col.key && (
                    sortConfig.direction === 'asc' ? 
                      <SortAsc className="w-3 h-3" /> : 
                      <SortDesc className="w-3 h-3" />
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {processedItems.map(item => (
            <React.Fragment key={item.id}>
              <tr 
                className={cn(
                  "border-b border-gray-100 hover:bg-gray-50 cursor-pointer",
                  selectedRows.has(item.id) && "bg-blue-50"
                )}
                onClick={() => handleRowClick(item)}
              >
                <td className="p-2">
                  <input
                    type="checkbox"
                    className="w-3 h-3"
                    checked={selectedRows.has(item.id)}
                    onChange={(e) => {
                      e.stopPropagation();
                      setSelectedRows(prev => {
                        const newSet = new Set(prev);
                        if (e.target.checked) {
                          newSet.add(item.id);
                        } else {
                          newSet.delete(item.id);
                        }
                        return newSet;
                      });
                    }}
                  />
                </td>
                <td className="p-2 text-gray-600">{item.id}</td>
                <td className="p-2 font-medium">
                  <div className="flex items-center gap-1">
                    {expandedRows.has(item.id) ? 
                      <ChevronDown className="w-3 h-3" /> : 
                      <ChevronRight className="w-3 h-3" />
                    }
                    <span className="truncate">{item.name}</span>
                  </div>
                </td>
                <td className="p-2">
                  <Badge variant="outline" className="text-xs">
                    {item.type || item.nodeType || 'item'}
                  </Badge>
                </td>
                <td className="p-2 text-gray-600">
                  <span className="line-clamp-2">{item.description || item.summary}</span>
                </td>
                <td className="p-2">
                  <div className="flex flex-wrap gap-1">
                    {item.tags?.slice(0, 3).map(tag => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                    {item.tags && item.tags.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{item.tags.length - 3}
                      </Badge>
                    )}
                  </div>
                </td>
                <td className="p-2 text-gray-600">{item.category}</td>
                <td className="p-2 text-gray-600">
                  <span className="text-xs truncate">
                    {item.parentNodes?.join(' > ') || item.hierarchyPath}
                  </span>
                </td>
                <td className="p-2 text-gray-600">{item.creator}</td>
                <td className="p-2 text-gray-600">{item.company}</td>
                <td className="p-2">
                  <div className="flex flex-wrap gap-1">
                    {item.linkedTools?.slice(0, 2).map(tool => (
                      <Badge key={tool} variant="outline" className="text-xs">
                        {tool}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="p-2 text-gray-600">
                  <span className="line-clamp-2">{item.functionality}</span>
                </td>
                <td className="p-2 text-gray-600">
                  {new Date(item.dateAdded!).toLocaleDateString()}
                </td>
                <td className="p-2">{renderStarRating(item)}</td>
                <td className="p-2">
                  <Badge 
                    variant={item.status === 'Active' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {item.status}
                  </Badge>
                </td>
                <td className="p-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                        <MoreVertical className="h-3 w-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(item)}>
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onToggleFavorite(item.id)}>
                        {item.favorite ? 'Unfavorite' : 'Favorite'}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onAddNote(item.id, '')}>
                        Add Note
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => onDelete(item.id)}
                        className="text-red-600"
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
              {expandedRows.has(item.id) && (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="p-4 bg-gray-50">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-semibold mb-2">Full Description</h4>
                        <p className="text-sm text-gray-600">
                          {item.fullDescription || item.extractedText || 'No detailed description available.'}
                        </p>
                        
                        <h4 className="font-semibold mt-4 mb-2">Related Topics</h4>
                        <div className="flex flex-wrap gap-2">
                          {item.relatedTopics?.map(topic => (
                            <Badge key={topic} variant="outline">{topic}</Badge>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-semibold mb-2">Notes & Comments</h4>
                        <div className="bg-white p-2 rounded border border-gray-200">
                          <p className="text-sm text-gray-600">
                            {item.notes || 'No notes added yet.'}
                          </p>
                        </div>
                        
                        <h4 className="font-semibold mt-4 mb-2">Attachments</h4>
                        <div className="space-y-1">
                          {item.attachments?.map((att, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-sm">
                              <Paperclip className="w-3 h-3" />
                              <a href={att.url} className="text-blue-600 hover:underline">
                                {att.name}
                              </a>
                              <Badge variant="outline" className="text-xs">{att.type}</Badge>
                            </div>
                          ))}
                        </div>
                        
                        <h4 className="font-semibold mt-4 mb-2">Source</h4>
                        <a 
                          href={item.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                        >
                          <Link className="w-3 h-3" />
                          {item.url}
                        </a>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderGridView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
      {processedItems.map(item => {
        const IconComponent = TYPE_ICONS[item.type as keyof typeof TYPE_ICONS] || FileText;
        
        return (
          <div
            key={item.id}
            className={cn(
              "bg-white border rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer",
              selectedRows.has(item.id) && "border-blue-500 bg-blue-50"
            )}
            onClick={() => handleRowClick(item)}
          >
            <div className="flex items-start justify-between mb-2">
              <IconComponent className="w-5 h-5 text-gray-400" />
              <Badge variant="outline" className="text-xs">
                {item.type || 'item'}
              </Badge>
            </div>
            
            <h3 className="font-semibold text-sm mb-1 line-clamp-2">{item.name}</h3>
            <p className="text-xs text-gray-600 mb-2 line-clamp-3">
              {item.description || item.summary}
            </p>
            
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <User className="w-3 h-3" />
                <span>{item.creator || 'Unknown'}</span>
              </div>
              {renderStarRating(item)}
            </div>
            
            <div className="flex flex-wrap gap-1 mb-2">
              {item.tags?.slice(0, 3).map(tag => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
            
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>{new Date(item.dateAdded!).toLocaleDateString()}</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-5 w-5 p-0">
                    <MoreVertical className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={(e) => {
                    e.stopPropagation();
                    onEdit(item);
                  }}>
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item.id);
                  }} className="text-red-600">
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header with Search and Filters */}
      <div className="px-4 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by name, tags, creator, organization..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-sm"
              />
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  <Filter className="w-3 h-3 mr-1" />
                  Filter
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <div className="p-2 space-y-2">
                  <div>
                    <label className="text-xs font-medium">Type</label>
                    <select 
                      className="w-full mt-1 p-1 text-xs border rounded"
                      onChange={(e) => setFilterConfig(prev => ({
                        ...prev,
                        type: e.target.value || undefined
                      }))}
                    >
                      <option value="">All Types</option>
                      <option value="article">Article</option>
                      <option value="tool">Tool</option>
                      <option value="tutorial">Tutorial</option>
                      <option value="code">Code</option>
                      <option value="video">Video</option>
                      <option value="podcast">Podcast</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium">Min Rating</label>
                    <select 
                      className="w-full mt-1 p-1 text-xs border rounded"
                      onChange={(e) => setFilterConfig(prev => ({
                        ...prev,
                        rating: e.target.value ? parseInt(e.target.value) : undefined
                      }))}
                    >
                      <option value="">Any Rating</option>
                      <option value="1">1+ Stars</option>
                      <option value="2">2+ Stars</option>
                      <option value="3">3+ Stars</option>
                      <option value="4">4+ Stars</option>
                      <option value="5">5 Stars</option>
                    </select>
                  </div>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'table' ? 'default' : 'outline'}
              size="sm"
              className="h-8"
              onClick={() => setViewMode('table')}
            >
              Table
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              className="h-8"
              onClick={() => setViewMode('grid')}
            >
              Grid
            </Button>
          </div>
        </div>
        
        {/* Category Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="mt-3">
          <TabsList className="h-8">
            <TabsTrigger value="all" className="text-xs">
              All ({items.length})
            </TabsTrigger>
            {Object.entries(categorizedItems)
              .filter(([cat]) => cat !== 'all')
              .slice(0, 6)
              .map(([category, items]) => (
                <TabsTrigger key={category} value={category} className="text-xs">
                  {category} ({items.length})
                </TabsTrigger>
              ))}
          </TabsList>
        </Tabs>
      </div>
      
      {/* Main Content Area */}
      <div className="flex-1 overflow-auto">
        {viewMode === 'table' ? renderTableView() : renderGridView()}
      </div>
      
      {/* Footer */}
      <div className="px-4 py-2 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>{selectedRows.size} of {processedItems.length} items selected</span>
          <span>Showing {processedItems.length} items</span>
        </div>
      </div>
    </div>
  );
}