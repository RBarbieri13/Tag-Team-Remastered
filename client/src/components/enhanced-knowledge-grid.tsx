import { useMemo, useCallback, useState, useRef, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ColDef, GridOptions, GridReadyEvent, ModuleRegistry, AllCommunityModule, GridApi, ICellRendererParams, IServerSideGetRowsParams } from 'ag-grid-community';

// Register AG Grid modules
ModuleRegistry.registerModules([AllCommunityModule]);

import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-quartz.css';
import { StarIcon, PencilIcon, TrashIcon, ArrowTopRightOnSquareIcon, ChevronRightIcon, ChevronDownIcon, FolderIcon, DocumentTextIcon, BuildingOfficeIcon, TagIcon, HeartIcon, CalendarIcon, LinkIcon, EllipsisHorizontalIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid, FolderIcon as FolderIconSolid, HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { KnowledgeItem } from '@shared/schema';

interface EnhancedKnowledgeGridProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onUpdateField?: (id: number, field: string, value: any) => void;
  onBulkAction?: (action: string, items: number[]) => void;
  onExport?: (format: string) => void;
  isLoading?: boolean;
  enableGrouping?: boolean;
  enableFiltering?: boolean;
  enableColumnReordering?: boolean;
  selectedItems?: number[];
  onSelectionChange?: (selectedIds: number[]) => void;
}

// Company Logo Renderer
const getCompanyLogo = (url: string, company: string) => {
  if (!url) return null;
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  } catch {
    return null;
  }
};

// Enhanced Name Cell Renderer with Hover Details
const NameCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  const [showTooltip, setShowTooltip] = useState(false);
  
  if (node.group) return <GroupCellRenderer {...params} />;
  
  const logoUrl = getCompanyLogo(data.url, data.company);
  const initials = data.name ? data.name.substring(0, 2).toUpperCase() : 'KI';
  
  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };
  
  return (
    <div className="relative flex items-center gap-3 h-full py-2 px-2">
      {logoUrl ? (
        <img 
          src={logoUrl} 
          alt={data.company || 'Logo'} 
          className="w-6 h-6 rounded flex-shrink-0"
          onError={(e) => {
            const target = e.currentTarget as HTMLImageElement;
            target.style.display = 'none';
          }}
        />
      ) : (
        <Avatar className="w-6 h-6 flex-shrink-0">
          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
      )}
      <div 
        className="flex-1 min-w-0 relative"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <a 
          href={data.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-blue-600 hover:text-blue-800 hover:underline truncate text-sm block"
          onClick={(e) => e.stopPropagation()}
        >
          {data.name || 'Untitled Knowledge Item'}
        </a>
        
        {/* Rich Hover Tooltip */}
        {showTooltip && (
          <div className="absolute z-50 left-0 top-10 w-96 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden">
            <div className="bg-gray-900 text-white p-4">
              <div className="flex items-start gap-3">
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo" className="w-12 h-12 rounded" />
                ) : (
                  <Avatar className="w-12 h-12">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-lg leading-tight">{data.name}</h3>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {data.tags?.map((tag: string, idx: number) => (
                      <Badge key={idx} variant="secondary" className="text-xs bg-gray-700 text-gray-200">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-gray-300 text-sm mt-3 leading-relaxed">
                {data.description || 'A valuable knowledge resource for your collection.'}
              </p>
            </div>
            
            <div className="p-4 space-y-4">
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Details</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">URL:</span>
                    <a 
                      href={data.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline truncate max-w-48"
                    >
                      {data.url?.replace(/^https?:\/\//, '')}
                    </a>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Created:</span>
                    <span className="text-gray-900">{formatDate(data.dateAdded)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Category:</span>
                    <span className="text-gray-900">{data.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Rating:</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span key={star} className="text-yellow-400">
                          {star <= (data.rating || 0) ? '★' : '☆'}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Actions</h4>
                <div className="grid grid-cols-2 gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-blue-600 border-blue-200 hover:bg-blue-50"
                    onClick={() => window.open(data.url, '_blank')}
                  >
                    <LinkIcon className="w-4 h-4 mr-2" />
                    Visit Website
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="text-gray-600 border-gray-200 hover:bg-gray-50"
                    onClick={() => params.context?.onToggleFavorite?.(data.id, !data.favorite)}
                  >
                    <HeartIcon className="w-4 h-4 mr-2" />
                    Add to Favorites
                  </Button>
                </div>
                <Button 
                  variant="default" 
                  size="sm" 
                  className="w-full mt-2 bg-gray-800 hover:bg-gray-900"
                  onClick={() => params.context?.onEdit?.(data)}
                >
                  <PencilIcon className="w-4 h-4 mr-2" />
                  Edit Entry
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Group Cell Renderer for Categories
const GroupCellRenderer = (params: ICellRendererParams) => {
  const { node, data } = params;
  const isExpanded = node.expanded;
  
  return (
    <div className="flex items-center gap-3 h-full py-2 px-2">
      <button
        onClick={() => node.setExpanded(!isExpanded)}
        className="text-gray-600 hover:text-gray-800 transition-colors p-1 rounded hover:bg-gray-100"
      >
        {isExpanded ? (
          <ChevronDownIcon className="w-4 h-4" />
        ) : (
          <ChevronRightIcon className="w-4 h-4" />
        )}
      </button>
      <FolderIconSolid className="w-5 h-5 text-blue-500" />
      <span className="font-semibold text-gray-900 text-sm">{data.category}</span>
      <Badge variant="outline" className="ml-auto text-xs bg-blue-50 text-blue-700 border-blue-200">
        {node.allChildrenCount || 0} items
      </Badge>
    </div>
  );
};

// Enhanced Actions Cell Renderer
const ActionsCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  
  if (node.group) return null;
  
  return (
    <div className="flex items-center gap-1 h-full py-2">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => window.open(data.url, '_blank')}
        className="h-7 w-7 p-0 text-gray-500 hover:text-blue-500"
        title="Open link"
      >
        <ArrowTopRightOnSquareIcon className="w-4 h-4" />
      </Button>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-gray-500 hover:text-gray-700"
          >
            <EllipsisHorizontalIcon className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => params.context?.onEdit?.(data)}>
            <PencilIcon className="w-4 h-4 mr-2" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => params.context?.onToggleFavorite?.(data.id, !data.favorite)}>
            <HeartIcon className="w-4 h-4 mr-2" />
            {data.favorite ? 'Remove from Favorites' : 'Add to Favorites'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem 
            onClick={() => params.context?.onDelete?.(data.id)}
            className="text-red-600"
          >
            <TrashIcon className="w-4 h-4 mr-2" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

// Additional cell renderers...
const CategoryCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  if (node.group) return null;
  
  return (
    <div className="flex items-center gap-2 h-full py-2">
      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
      <span className="text-sm text-gray-700">{data.category}</span>
    </div>
  );
};

const URLCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  if (node.group) return null;
  
  const displayUrl = data.url ? data.url.replace(/^https?:\/\//, '').replace(/^www\./, '') : '';
  
  return (
    <div className="flex items-center gap-2 h-full py-1">
      <a 
        href={data.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:text-blue-800 transition-colors p-1 rounded hover:bg-blue-50"
        onClick={(e) => e.stopPropagation()}
        title="Open link"
      >
        <ArrowTopRightOnSquareIcon className="w-4 h-4" />
      </a>
      <a 
        href={data.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm text-blue-600 hover:text-blue-800 hover:underline truncate flex-1"
        onClick={(e) => e.stopPropagation()}
      >
        {displayUrl}
      </a>
    </div>
  );
};

export function EnhancedKnowledgeGrid({ 
  items, 
  onToggleFavorite, 
  onEdit, 
  onDelete, 
  onUpdateField,
  onBulkAction,
  onExport,
  isLoading,
  enableGrouping = true,
  enableFiltering = true,
  enableColumnReordering = true,
  selectedItems = [],
  onSelectionChange
}: EnhancedKnowledgeGridProps) {
  const [gridApi, setGridApi] = useState<GridApi | null>(null);
  const gridRef = useRef<AgGridReact>(null);

  // Transform data for grouping
  const hierarchicalData = useMemo(() => {
    if (!enableGrouping) return items;
    
    const groupedData = items.reduce((acc, item) => {
      const category = item.category || 'Uncategorized';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(item);
      return acc;
    }, {} as Record<string, KnowledgeItem[]>);

    const result: any[] = [];
    Object.entries(groupedData).forEach(([category, categoryItems]) => {
      result.push({
        category,
        _isGroup: true,
        children: categoryItems
      });
    });

    return result;
  }, [items, enableGrouping]);

  const gridContext = useMemo(() => ({
    onToggleFavorite,
    onEdit,
    onDelete,
    onUpdateField
  }), [onToggleFavorite, onEdit, onDelete, onUpdateField]);

  // Enhanced column definitions
  const columnDefs = useMemo<ColDef[]>(() => [
    {
      headerName: '',
      field: 'id',
      width: 50,
      checkboxSelection: true,
      headerCheckboxSelection: true,
      pinned: 'left',
      suppressHeaderMenuButton: true,
      sortable: false,
      filter: false,
      resizable: false
    },
    {
      headerName: 'Name',
      field: 'name',
      width: 300,
      pinned: 'left',
      cellRenderer: NameCellRenderer,
      suppressHeaderMenuButton: false,
      resizable: true,
      sortable: true,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: 'Category',
      field: 'category',
      width: 120,
      cellRenderer: CategoryCellRenderer,
      suppressHeaderMenuButton: false,
      resizable: true,
      filter: 'agSetColumnFilter'
    },
    {
      headerName: 'Sub Category',
      field: 'subCategory',
      width: 140,
      suppressHeaderMenuButton: false,
      resizable: true,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: 'Description',
      field: 'description',
      width: 250,
      suppressHeaderMenuButton: false,
      resizable: true,
      filter: 'agTextColumnFilter',
      tooltipField: 'description'
    },
    {
      headerName: 'URL',
      field: 'url',
      width: 200,
      cellRenderer: URLCellRenderer,
      suppressHeaderMenuButton: false,
      resizable: true,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: 'Company',
      field: 'company',
      width: 120,
      suppressHeaderMenuButton: false,
      resizable: true,
      filter: 'agSetColumnFilter'
    },
    {
      headerName: 'Tags',
      field: 'tags',
      width: 160,
      suppressHeaderMenuButton: false,
      resizable: true,
      filter: 'agTextColumnFilter',
      valueFormatter: (params) => {
        return params.value ? params.value.join(', ') : '';
      }
    },
    {
      headerName: 'Rating',
      field: 'rating',
      width: 100,
      suppressHeaderMenuButton: false,
      resizable: true,
      filter: 'agNumberColumnFilter'
    },
    {
      headerName: 'Date Added',
      field: 'dateAdded',
      width: 120,
      suppressHeaderMenuButton: false,
      resizable: true,
      filter: 'agDateColumnFilter',
      valueFormatter: (params) => {
        return new Date(params.value).toLocaleDateString();
      }
    },
    {
      headerName: 'Status',
      field: 'status',
      width: 100,
      suppressHeaderMenuButton: false,
      resizable: true,
      filter: 'agSetColumnFilter'
    },
    {
      headerName: 'Actions',
      field: 'actions',
      width: 100,
      cellRenderer: ActionsCellRenderer,
      pinned: 'right',
      suppressHeaderMenuButton: true,
      sortable: false,
      filter: false,
      resizable: false
    }
  ], []);

  const gridOptions = useMemo<GridOptions>(() => ({
    columnDefs,
    rowData: enableGrouping ? hierarchicalData : items,
    context: {
      ...gridContext,
      'data-replit-metadata': null,
      'data-component-name': null
    },
    animateRows: true,
    enableCellTextSelection: true,
    rowSelection: 'multiple',
    suppressRowDeselection: false,
    groupDefaultExpanded: 1,
    enableRangeSelection: true,
    enableFillHandle: true,
    enableRangeHandle: true,
    allowContextMenuWithControlKey: true,
    getContextMenuItems: (params) => [
      'copy',
      'copyWithHeaders',
      'separator',
      'export'
    ],
    ...(enableGrouping && {
      getDataPath: (data: any) => data._isGroup ? [data.category] : [data.category, data.id],
      treeData: true,
      autoGroupColumnDef: {
        headerName: 'Categories',
        minWidth: 200,
        cellRenderer: 'agGroupCellRenderer',
        cellRendererParams: {
          suppressCount: true,
          innerRenderer: GroupCellRenderer
        }
      }
    }),
    defaultColDef: {
      sortable: true,
      filter: enableFiltering,
      resizable: true,
      enableRowGroup: true,
      enablePivot: false,
      enableValue: true,
      floatingFilter: enableFiltering,
      menuTabs: ['filterMenuTab', 'generalMenuTab', 'columnsMenuTab']
    },
    rowHeight: 48,
    headerHeight: 56,
    suppressCellFocus: false,
    suppressRowClickSelection: false,
    rowMultiSelectWithClick: true,
    sideBar: enableFiltering ? {
      toolPanels: [
        {
          id: 'filters',
          labelDefault: 'Filters',
          labelKey: 'filters',
          iconKey: 'filter',
          toolPanel: 'agFiltersToolPanel'
        },
        {
          id: 'columns',
          labelDefault: 'Columns',
          labelKey: 'columns',
          iconKey: 'columns',
          toolPanel: 'agColumnsToolPanel'
        }
      ],
      defaultToolPanel: 'filters'
    } : false
  }), [columnDefs, hierarchicalData, items, gridContext, enableGrouping, enableFiltering]);

  const onGridReady = useCallback((params: GridReadyEvent) => {
    setGridApi(params.api);
    params.api.sizeColumnsToFit();
  }, []);

  const onSelectionChanged = useCallback(() => {
    if (gridApi && onSelectionChange) {
      const selectedNodes = gridApi.getSelectedNodes();
      const selectedIds = selectedNodes.map(node => node.data?.id).filter(Boolean);
      onSelectionChange(selectedIds);
    }
  }, [gridApi, onSelectionChange]);

  // Export functionality
  const exportData = useCallback((format: string) => {
    if (!gridApi) return;
    
    switch (format) {
      case 'excel':
        gridApi.exportDataAsExcel({
          fileName: 'knowledge-base.xlsx',
          sheetName: 'Knowledge Items'
        });
        break;
      case 'csv':
        gridApi.exportDataAsCsv({
          fileName: 'knowledge-base.csv'
        });
        break;
      default:
        break;
    }
  }, [gridApi]);

  useEffect(() => {
    if (onExport) {
      // Make export function available to parent
      onExport = exportData;
    }
  }, [exportData, onExport]);

  return (
    <div className="w-full h-full bg-white">
      <div 
        className="ag-theme-quartz" 
        style={{ 
          height: '100%', 
          width: '100%',
          '--ag-header-background-color': '#1e293b',
          '--ag-header-foreground-color': '#ffffff',
          '--ag-header-height': '56px',
          '--ag-row-height': '48px',
          '--ag-border-color': '#e2e8f0',
          '--ag-row-hover-color': '#f8fafc',
          '--ag-selected-row-background-color': '#dbeafe',
          '--ag-odd-row-background-color': '#f9fafb',
          '--ag-font-size': '14px',
          '--ag-font-family': '"Inter", "system-ui", sans-serif',
          '--ag-checkbox-checked-color': '#3b82f6'
        } as any}
      >
        <AgGridReact
          ref={gridRef}
          {...gridOptions}
          onGridReady={onGridReady}
          onSelectionChanged={onSelectionChanged}
          loading={isLoading}
        />
      </div>
    </div>
  );
}