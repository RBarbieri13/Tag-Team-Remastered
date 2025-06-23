import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { AgGridReact } from 'ag-grid-react';
import { ColDef, GridReadyEvent, SelectionChangedEvent, CellClickedEvent } from 'ag-grid-community';
import { ChevronRight, ChevronDown, Star, MoreVertical, Edit, Trash2, Plus, Eye, EyeOff, Users, Lock, Search, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { KnowledgeItem } from "@shared/schema";

interface TreeNode {
  id: string;
  name: string;
  level: number;
  parent?: string;
  children: TreeNode[];
  items: KnowledgeItem[];
  isExpanded: boolean;
  itemCount: number;
  subcategoryCount: number;
  color: string;
}

interface AgGridTreeHybridProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

// Unified categorization system
const UNIFIED_CATEGORIES = [
  { id: 'ai-tools', name: 'AI & Machine Learning', level: 0, color: '#3B82F6', keywords: ['ai', 'machine learning', 'ml', 'openai', 'anthropic', 'claude', 'gpt', 'chatgpt'] },
  { id: 'development', name: 'Development Tools', level: 0, color: '#10B981', keywords: ['development', 'code', 'programming', 'frontend', 'backend', 'api', 'framework'] },
  { id: 'design', name: 'Design & UX', level: 0, color: '#F59E0B', keywords: ['design', 'ui', 'ux', 'figma', 'sketch', 'adobe', 'canva', 'prototyping'] },
  { id: 'saas', name: 'SaaS Platforms', level: 0, color: '#8B5CF6', keywords: ['saas', 'platform', 'service', 'notion', 'airtable', 'productivity', 'business'] },
  { id: 'analytics', name: 'Analytics & Data', level: 0, color: '#EF4444', keywords: ['analytics', 'data', 'tracking', 'metrics', 'dashboard', 'reporting'] },
  { id: 'marketing', name: 'Marketing Tools', level: 0, color: '#EC4899', keywords: ['marketing', 'social media', 'email', 'seo', 'advertising', 'campaign'] },
];

export function AgGridTreeHybrid({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  isLoading = false
}: AgGridTreeHybridProps) {
  const gridRef = useRef<AgGridReact>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['ai-tools', 'development', 'design', 'saas']));

  // Smart categorization function
  const categorizeItem = (item: KnowledgeItem): string => {
    const searchText = `${item.name || ''} ${item.url || ''} ${item.description || ''} ${item.category || ''} ${item.tags?.join(' ') || ''}`.toLowerCase();
    
    for (const category of UNIFIED_CATEGORIES) {
      if (category.keywords.some(keyword => searchText.includes(keyword))) {
        return category.id;
      }
    }
    return 'uncategorized';
  };

  // Build unified tree structure
  const { treeNodes, flattenedItems } = useMemo(() => {
    const nodeMap = new Map<string, TreeNode>();
    
    // Initialize categories
    UNIFIED_CATEGORIES.forEach(cat => {
      nodeMap.set(cat.id, {
        id: cat.id,
        name: cat.name,
        level: cat.level,
        children: [],
        items: [],
        isExpanded: expandedNodes.has(cat.id),
        itemCount: 0,
        subcategoryCount: 0,
        color: cat.color
      });
    });

    // Add uncategorized
    nodeMap.set('uncategorized', {
      id: 'uncategorized',
      name: 'Uncategorized',
      level: 0,
      children: [],
      items: [],
      isExpanded: expandedNodes.has('uncategorized'),
      itemCount: 0,
      subcategoryCount: 0,
      color: '#6B7280'
    });

    // Categorize items
    const processedItems: any[] = [];
    
    items.forEach(item => {
      // Apply filters
      if (searchQuery && !item.name?.toLowerCase().includes(searchQuery.toLowerCase()) && 
          !item.description?.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !item.url?.toLowerCase().includes(searchQuery.toLowerCase())) {
        return;
      }
      if (statusFilter !== "all" && item.status !== statusFilter) return;
      if (favoritesOnly && !item.favorite) return;
      if (selectedCategory && categorizeItem(item) !== selectedCategory) return;

      const categoryId = categorizeItem(item);
      const category = nodeMap.get(categoryId);
      
      if (category) {
        category.items.push(item);
        category.itemCount++;
        
        // Add processed item to flat list
        processedItems.push({
          ...item,
          categoryNode: category.name,
          priority: item.favorite ? 'High' : (item.tags && item.tags.length > 3) ? 'Medium' : 'Normal',
          processed: (item.summary || item.extractedText || item.outline) ? 'Yes' : 'No'
        });
      }
    });

    return {
      treeNodes: Array.from(nodeMap.values()),
      flattenedItems: processedItems
    };
  }, [items, expandedNodes, searchQuery, statusFilter, favoritesOnly, selectedCategory]);

  // Custom cell renderers
  const FavoriteCellRenderer = (params: any) => (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => onToggleFavorite(params.data.id, !params.data.favorite)}
      className={`h-6 w-6 p-0 ${params.data.favorite ? 'text-yellow-500' : 'text-gray-400'}`}
    >
      <Star className="h-3 w-3" />
    </Button>
  );

  const NameCellRenderer = (params: any) => (
    <div className="flex flex-col py-1">
      <div className="font-medium text-sm truncate">{params.data.name}</div>
      <a 
        href={params.data.url} 
        target="_blank" 
        rel="noopener noreferrer"
        className="text-xs text-blue-600 hover:underline truncate"
        onClick={(e) => e.stopPropagation()}
      >
        {params.data.url}
      </a>
      {params.data.description && (
        <div className="text-xs text-gray-500 truncate">
          {params.data.description.length > 60 ? `${params.data.description.substring(0, 60)}...` : params.data.description}
        </div>
      )}
    </div>
  );

  const CategoryCellRenderer = (params: any) => (
    <Badge variant="outline" className="text-xs">
      {params.value}
    </Badge>
  );

  const StatusCellRenderer = (params: any) => (
    <Badge 
      variant={params.value === 'Active' ? 'default' : 'outline'} 
      className="text-xs"
    >
      {params.value}
    </Badge>
  );

  const PriorityCellRenderer = (params: any) => (
    <Badge 
      variant={
        params.value === 'High' ? 'destructive' : 
        params.value === 'Medium' ? 'default' : 'outline'
      }
      className="text-xs"
    >
      {params.value}
    </Badge>
  );

  const ProcessedCellRenderer = (params: any) => (
    <Badge 
      variant={params.value === 'Yes' ? 'default' : 'outline'}
      className="text-xs"
    >
      {params.value}
    </Badge>
  );

  const TagsCellRenderer = (params: any) => (
    <div className="flex flex-wrap gap-1">
      {params.data.tags?.slice(0, 2).map((tag: string) => (
        <Badge key={tag} variant="secondary" className="text-xs">
          {tag.length > 8 ? `${tag.substring(0, 8)}...` : tag}
        </Badge>
      ))}
      {params.data.tags && params.data.tags.length > 2 && (
        <Badge variant="outline" className="text-xs">
          +{params.data.tags.length - 2}
        </Badge>
      )}
    </div>
  );

  const ActionsCellRenderer = (params: any) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
          <MoreVertical className="h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEdit(params.data)}>
          <Edit className="mr-2 h-3 w-3" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          onClick={() => onDelete(params.data.id)}
          className="text-red-600"
        >
          <Trash2 className="mr-2 h-3 w-3" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  // AG Grid column definitions
  const columnDefs: ColDef[] = [
    {
      headerName: "",
      field: "favorite",
      cellRenderer: FavoriteCellRenderer,
      width: 50,
      pinned: 'left',
      sortable: false,
      filter: false
    },
    {
      headerName: "Name & Description",
      field: "name",
      cellRenderer: NameCellRenderer,
      width: 400,
      pinned: 'left',
      sortable: true,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: "Category",
      field: "categoryNode",
      cellRenderer: CategoryCellRenderer,
      width: 140,
      sortable: true,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: "Sub-Category",
      field: "subCategory",
      cellRenderer: CategoryCellRenderer,
      width: 120,
      sortable: true,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: "Status",
      field: "status",
      cellRenderer: StatusCellRenderer,
      width: 100,
      sortable: true,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: "Priority",
      field: "priority",
      cellRenderer: PriorityCellRenderer,
      width: 90,
      sortable: true,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: "Processed",
      field: "processed",
      cellRenderer: ProcessedCellRenderer,
      width: 100,
      sortable: true,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: "Added",
      field: "dateAdded",
      width: 110,
      sortable: true,
      filter: 'agDateColumnFilter',
      valueFormatter: (params) => new Date(params.value).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: '2-digit'
      })
    },
    {
      headerName: "Modified",
      field: "lastModified",
      width: 110,
      sortable: true,
      filter: 'agDateColumnFilter',
      valueFormatter: (params) => new Date(params.value).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: '2-digit'
      })
    },
    {
      headerName: "Tags",
      field: "tags",
      cellRenderer: TagsCellRenderer,
      width: 200,
      sortable: false,
      filter: false,
      valueFormatter: (params) => params.value ? params.value.join(', ') : ''
    },
    {
      headerName: "Actions",
      field: "actions",
      cellRenderer: ActionsCellRenderer,
      width: 80,
      pinned: 'right',
      sortable: false,
      filter: false
    }
  ];

  const defaultColDef = {
    resizable: true,
    sortable: true,
    filter: true,
    suppressMovable: true
  };

  const toggleExpanded = useCallback((nodeId: string) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  }, []);

  const handleCategorySelect = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId === selectedCategory ? null : categoryId);
  }, [selectedCategory]);

  const renderSidebarTree = (nodes: TreeNode[]): JSX.Element[] => {
    return nodes.map(node => (
      <div key={node.id}>
        <button
          onClick={() => handleCategorySelect(node.id)}
          className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm rounded-lg transition-colors ${
            selectedCategory === node.id 
              ? 'bg-blue-100 text-blue-900 border-l-4 border-blue-500' 
              : 'hover:bg-gray-100 text-gray-700'
          }`}
        >
          <div 
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: node.color }}
          />
          <span className="flex-1">{node.name}</span>
          <Badge variant="outline" className="text-xs">
            {node.itemCount}
          </Badge>
        </button>
      </div>
    ));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-sm text-gray-500">Loading knowledge base...</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Unified Sidebar Navigation */}
      <div className="w-80 bg-white border-r overflow-y-auto">
        <div className="p-4 border-b">
          <h1 className="text-lg font-semibold text-gray-900">TagTeam Knowledge Hub</h1>
          <p className="text-sm text-gray-600 mt-1">
            {items.length} total items • {flattenedItems.length} displayed
          </p>
        </div>

        {/* Search and Filters */}
        <div className="p-4 space-y-3 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Processing">Processing</SelectItem>
              </SelectContent>
            </Select>
            
            <Button
              variant={favoritesOnly ? "default" : "outline"}
              size="sm"
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className="px-3"
            >
              <Star className="h-4 w-4" />
            </Button>
          </div>

          {selectedCategory && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedCategory(null)}
              className="w-full"
            >
              Clear Category Filter
            </Button>
          )}
        </div>

        {/* Unified Category Tree */}
        <div className="p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Categories</h3>
          <div className="space-y-1">
            {renderSidebarTree(treeNodes.filter(node => node.itemCount > 0))}
          </div>
        </div>
      </div>

      {/* Main AG Grid Content */}
      <div className="flex-1 flex flex-col">
        <div className="p-4 bg-white border-b">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">
                {selectedCategory 
                  ? treeNodes.find(n => n.id === selectedCategory)?.name || 'Category'
                  : 'All Knowledge Items'
                }
              </h2>
              <p className="text-sm text-gray-600">
                Showing {flattenedItems.length} of {items.length} items
              </p>
            </div>
            <Button className="bg-purple-600 hover:bg-purple-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Knowledge Item
            </Button>
          </div>
        </div>

        <div className="flex-1 p-4">
          <div 
            className="ag-theme-alpine h-full w-full" 
            style={{ height: 'calc(100vh - 140px)' }}
          >
            <AgGridReact
              ref={gridRef}
              rowData={flattenedItems}
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              rowHeight={48}
              headerHeight={36}
              animateRows={true}
              rowSelection={{ mode: 'multiRow', enableClickSelection: false }}
              pagination={false}
              suppressPaginationPanel={true}
              domLayout="normal"
              getRowId={(params) => params.data.id.toString()}
              suppressHorizontalScroll={false}
              suppressMenuHide={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
}