import { useMemo, useCallback } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ColDef, ValueFormatterParams, GridOptions, GridReadyEvent, ModuleRegistry, AllCommunityModule } from 'ag-grid-community';

// Register AG Grid modules
ModuleRegistry.registerModules([AllCommunityModule]);
import { StarIcon, PencilIcon, TrashIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import type { KnowledgeItem } from '@shared/schema';

interface AgGridKnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

// Custom cell renderer for favorite star
const FavoriteCellRenderer = (props: any) => {
  const { data, context } = props;
  const isFavorite = data.favorite;
  
  return (
    <button
      onClick={() => context.onToggleFavorite(data.id, !isFavorite)}
      className={`p-1 rounded transition-colors ${
        isFavorite 
          ? 'text-yellow-500 hover:text-yellow-600' 
          : 'text-gray-400 hover:text-yellow-500'
      }`}
      title={isFavorite ? "Remove from favorites" : "Add to favorites"}
    >
      {isFavorite ? (
        <StarIconSolid className="w-4 h-4" />
      ) : (
        <StarIcon className="w-4 h-4" />
      )}
    </button>
  );
};

// Custom cell renderer for name and URL
const NameUrlCellRenderer = (props: any) => {
  const { data } = props;
  
  return (
    <div className="py-1">
      <div className="font-semibold text-gray-900 text-sm leading-tight">
        {data.name || 'Untitled'}
      </div>
      <div className="flex items-center gap-1 mt-1">
        <a 
          href={data.url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-xs text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 max-w-full"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="truncate max-w-[250px]">
            {data.url.length > 50 ? data.url.substring(0, 50) + '...' : data.url}
          </span>
          <ArrowTopRightOnSquareIcon className="w-3 h-3 flex-shrink-0" />
        </a>
      </div>
    </div>
  );
};

// Custom cell renderer for tags
const TagsCellRenderer = (props: any) => {
  const { value } = props;
  
  if (!value || value.length === 0) {
    return <span className="text-gray-400 text-xs">No tags</span>;
  }
  
  return (
    <div className="flex flex-wrap gap-1 py-1">
      {value.slice(0, 4).map((tag: string, index: number) => (
        <span 
          key={index}
          className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
        >
          {tag}
        </span>
      ))}
      {value.length > 4 && (
        <span className="text-xs text-gray-500">+{value.length - 4} more</span>
      )}
    </div>
  );
};

// Custom cell renderer for status
const StatusCellRenderer = (props: any) => {
  const { value } = props;
  
  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'error':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };
  
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold border ${getStatusStyle(value)}`}>
      {value}
    </span>
  );
};

// Custom cell renderer for actions
const ActionsCellRenderer = (props: any) => {
  const { data, context } = props;
  
  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => context.onEdit(data)}
        className="p-1 text-gray-400 hover:text-blue-600 transition-colors rounded"
        title="Edit item"
      >
        <PencilIcon className="w-4 h-4" />
      </button>
      <button
        onClick={() => context.onDelete(data.id)}
        className="p-1 text-gray-400 hover:text-red-600 transition-colors rounded"
        title="Delete item"
      >
        <TrashIcon className="w-4 h-4" />
      </button>
    </div>
  );
};

export function AgGridKnowledgeTable({ 
  items, 
  onToggleFavorite, 
  onEdit, 
  onDelete, 
  isLoading 
}: AgGridKnowledgeTableProps) {
  
  // Grid context for passing callbacks to cell renderers
  const gridContext = useMemo(() => ({
    onToggleFavorite,
    onEdit,
    onDelete
  }), [onToggleFavorite, onEdit, onDelete]);

  // Column definitions
  const columnDefs = useMemo<ColDef<KnowledgeItem>[]>(() => [
    {
      headerName: '#',
      valueGetter: (params) => (params.node?.rowIndex ?? 0) + 1,
      width: 60,
      pinned: 'left',
      suppressMenu: true,
      sortable: false,
      resizable: false,
      cellClass: 'text-center text-gray-500 text-sm'
    },
    {
      headerName: '',
      field: 'favorite',
      width: 50,
      pinned: 'left',
      cellRenderer: FavoriteCellRenderer,
      suppressMenu: true,
      sortable: true,
      resizable: false,
      cellClass: 'flex items-center justify-center'
    },
    {
      headerName: 'Name & URL',
      field: 'name',
      cellRenderer: NameUrlCellRenderer,
      filter: 'agTextColumnFilter',
      sortable: true,
      resizable: true,
      minWidth: 300,
      flex: 2,
      wrapText: false,
      autoHeight: true,
      cellClass: 'py-2'
    },
    {
      headerName: 'Category',
      field: 'category',
      filter: 'agSetColumnFilter',
      sortable: true,
      resizable: true,
      width: 140,
      cellClass: 'font-medium text-gray-700'
    },
    {
      headerName: 'Sub-Category',
      field: 'subCategory',
      filter: 'agSetColumnFilter',
      sortable: true,
      resizable: true,
      width: 140,
      cellClass: 'text-gray-600'
    },
    {
      headerName: 'Tags',
      field: 'tags',
      cellRenderer: TagsCellRenderer,
      filter: 'agSetColumnFilter',
      filterParams: {
        valueFormatter: (params: ValueFormatterParams) => params.value?.join(', ') || '',
      },
      sortable: false,
      resizable: true,
      minWidth: 200,
      flex: 1,
      autoHeight: true,
      cellClass: 'py-1'
    },
    {
      headerName: 'Description',
      field: 'description',
      filter: 'agTextColumnFilter',
      sortable: false,
      resizable: true,
      minWidth: 250,
      flex: 1,
      wrapText: true,
      autoHeight: true,
      cellClass: 'text-sm text-gray-600 py-2',
      cellStyle: { lineHeight: '1.4' }
    },
    {
      headerName: 'Company',
      field: 'company',
      filter: 'agTextColumnFilter',
      sortable: true,
      resizable: true,
      width: 120,
      cellClass: 'font-medium text-gray-700'
    },
    {
      headerName: 'Date Added',
      field: 'dateAdded',
      valueFormatter: (params: ValueFormatterParams<KnowledgeItem, string>) =>
        params.value ? new Date(params.value).toLocaleDateString() : 'N/A',
      sortable: true,
      filter: 'agDateColumnFilter',
      resizable: true,
      width: 110,
      cellClass: 'text-sm text-gray-600'
    },
    {
      headerName: 'Status',
      field: 'status',
      cellRenderer: StatusCellRenderer,
      filter: 'agSetColumnFilter',
      sortable: true,
      resizable: true,
      width: 100,
      cellClass: 'flex items-center'
    },
    {
      headerName: 'Actions',
      width: 90,
      pinned: 'right',
      suppressMenu: true,
      sortable: false,
      resizable: false,
      cellRenderer: ActionsCellRenderer,
      cellClass: 'flex items-center justify-center'
    }
  ], []);

  // Default column properties
  const defaultColDef = useMemo(() => ({
    sortable: true,
    resizable: true,
    filter: true,
    floatingFilter: false,
  }), []);

  // Grid options
  const gridOptions = useMemo<GridOptions>(() => ({
    pagination: true,
    paginationPageSize: 25,
    paginationPageSizeSelector: [10, 25, 50, 100],
    rowHeight: 65,
    getRowHeight: (params) => {
      // Dynamic row height based on content
      const hasLongDescription = params.data?.description && params.data.description.length > 100;
      const hasManyTags = params.data?.tags && params.data.tags.length > 3;
      return hasLongDescription || hasManyTags ? 85 : 65;
    },
    suppressRowClickSelection: true,
    rowSelection: 'single',
    animateRows: true,
    enableCellTextSelection: true,
    suppressCellFocus: true,
  }), []);

  // Handle grid ready
  const onGridReady = useCallback((params: GridReadyEvent) => {
    // Auto-size columns on grid ready
    params.api.sizeColumnsToFit();
  }, []);

  return (
    <div className="w-full">
      {/* Grid Container */}
      <div 
        className="ag-theme-alpine"
        style={{ height: '600px', width: '100%' }}
      >
        <AgGridReact
          rowData={items}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          gridOptions={gridOptions}
          context={gridContext}
          onGridReady={onGridReady}
          loading={isLoading}
          loadingOverlayComponent={() => (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-500">Loading knowledge items...</p>
              </div>
            </div>
          )}
          noRowsOverlayComponent={() => (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📚</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Knowledge Items</h3>
                <p className="text-gray-600">Add your first knowledge item to get started.</p>
              </div>
            </div>
          )}
          suppressLoadingOverlay={!isLoading}
          maintainColumnOrder={true}
          enableBrowserTooltips={true}
        />
      </div>

      {/* Grid Info */}
      <div className="mt-3 flex items-center justify-between text-sm text-gray-600">
        <div>
          Showing {items.length} knowledge items
        </div>
        <div className="flex items-center gap-4">
          <span>✦ Double-click any cell to select text</span>
          <span>🔍 Use column filters to refine results</span>
        </div>
      </div>
    </div>
  );
}