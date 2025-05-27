import { useMemo, useCallback, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ColDef, ValueFormatterParams, GridOptions, GridReadyEvent, ModuleRegistry, AllCommunityModule, GridApi, CellValueChangedEvent, themeQuartz, iconSetQuartzLight } from 'ag-grid-community';

// Register AG Grid modules
ModuleRegistry.registerModules([AllCommunityModule]);

// Custom TagTeam theme using AG Grid's modern Theming API
const tagTeamTheme = themeQuartz
  .withPart(iconSetQuartzLight)
  .withParams({
    accentColor: "#6366f1", // Indigo accent matching your app
    backgroundColor: "#ffffff",
    borderColor: "#e2e8f0", // Subtle borders
    browserColorScheme: "light",
    cellFontFamily: {
      googleFont: "Inter"
    },
    cellHorizontalPadding: 16,
    columnBorder: false,
    fontFamily: {
      googleFont: "Inter"
    },
    fontSize: 14,
    foregroundColor: "#1e293b",
    headerBackgroundColor: "#f8fafc", // Light gray header
    headerColumnBorder: false,
    headerColumnResizeHandleColor: "#6366f1",
    headerFontSize: 14,
    headerFontWeight: 600,
    headerHeight: 48,
    headerTextColor: "#374151",
    iconSize: 16,
    oddRowBackgroundColor: "#f8fafc", // Subtle zebra striping
    rowBorder: false,
    sidePanelBorder: false,
    spacing: 12,
    wrapperBorder: true,
    wrapperBorderRadius: 8
  });
import { StarIcon, PencilIcon, TrashIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import type { KnowledgeItem } from '@shared/schema';

interface AgGridKnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onUpdateField?: (id: number, field: string, value: any) => void;
  isLoading?: boolean;
}

// Generate consistent colors for tags
const getTagColor = (tag: string): { background: string; text: string } => {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const hue = Math.abs(hash) % 360;
  const saturation = 65 + (Math.abs(hash) % 20); // 65-85%
  const lightness = 85 + (Math.abs(hash) % 10); // 85-95%
  
  return {
    background: `hsl(${hue}, ${saturation}%, ${lightness}%)`,
    text: `hsl(${hue}, ${saturation}%, 25%)` // Much darker for contrast
  };
};

// Custom cell renderer for favorite star - ENHANCED
const FavoriteCellRenderer = (props: any) => {
  const { data, context } = props;
  const isFavorite = data.favorite;
  
  return (
    <div className="flex items-center justify-center h-full">
      <button
        onClick={() => context.onToggleFavorite(data.id, !isFavorite)}
        className={`p-2 rounded-full transition-all duration-200 transform hover:scale-110 ${
          isFavorite 
            ? 'text-yellow-500 hover:text-yellow-600 bg-yellow-50 hover:bg-yellow-100' 
            : 'text-gray-400 hover:text-yellow-500 hover:bg-yellow-50'
        }`}
        title={isFavorite ? "Remove from favorites" : "Add to favorites"}
      >
        {isFavorite ? (
          <StarIconSolid className="w-6 h-6" />
        ) : (
          <StarIcon className="w-6 h-6" />
        )}
      </button>
    </div>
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

// Custom cell renderer for tags - ENHANCED with color-coding
const TagsCellRenderer = (props: any) => {
  const { value } = props;
  
  if (!value || value.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <span className="text-gray-400 text-xs italic">No tags</span>
      </div>
    );
  }
  
  return (
    <div className="flex flex-wrap gap-1.5 py-2 items-center">
      {value.slice(0, 5).map((tag: string, index: number) => {
        const colors = getTagColor(tag);
        return (
          <span 
            key={index}
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border shadow-sm transition-all hover:shadow-md"
            style={{
              backgroundColor: colors.background,
              color: colors.text,
              borderColor: colors.text + '20' // Add transparency to border
            }}
            title={tag}
          >
            {tag}
          </span>
        );
      })}
      {value.length > 5 && (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border">
          +{value.length - 5} more
        </span>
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

// Custom cell renderer for actions - ENHANCED
const ActionsCellRenderer = (props: any) => {
  const { data, context } = props;
  
  return (
    <div className="flex items-center justify-center gap-2 h-full">
      <button
        onClick={() => context.onEdit(data)}
        className="p-2 text-gray-400 hover:text-blue-600 transition-all duration-200 rounded-lg hover:bg-blue-50 transform hover:scale-110"
        title="Edit item"
      >
        <PencilIcon className="w-5 h-5" />
      </button>
      <button
        onClick={() => context.onDelete(data.id)}
        className="p-2 text-gray-400 hover:text-red-600 transition-all duration-200 rounded-lg hover:bg-red-50 transform hover:scale-110"
        title="Delete item"
      >
        <TrashIcon className="w-5 h-5" />
      </button>
    </div>
  );
};

export function AgGridKnowledgeTable({ 
  items, 
  onToggleFavorite, 
  onEdit, 
  onDelete, 
  onUpdateField,
  isLoading 
}: AgGridKnowledgeTableProps) {
  
  const [gridApi, setGridApi] = useState<GridApi | null>(null);
  
  // Handle cell value changes for in-grid editing
  const handleCellValueChanged = useCallback((event: CellValueChangedEvent) => {
    if (onUpdateField && event.newValue !== event.oldValue) {
      onUpdateField(event.data.id, event.colDef.field!, event.newValue);
    }
  }, [onUpdateField]);
  
  // Grid context for passing callbacks to cell renderers
  const gridContext = useMemo(() => ({
    onToggleFavorite,
    onEdit,
    onDelete,
    onUpdateField
  }), [onToggleFavorite, onEdit, onDelete, onUpdateField]);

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

  // Grid options with custom theme
  const gridOptions = useMemo<GridOptions>(() => ({
    theme: tagTeamTheme, // Use our custom theme
    pagination: true,
    paginationPageSize: 25,
    paginationPageSizeSelector: [10, 25, 50, 100],
    rowHeight: 80,
    getRowHeight: (params) => {
      // Dynamic row height based on content
      const hasLongDescription = params.data?.description && params.data.description.length > 100;
      const hasManyTags = params.data?.tags && params.data.tags.length > 3;
      return hasLongDescription || hasManyTags ? 100 : 80;
    },
    rowSelection: { mode: 'singleRow', enableClickSelection: false },
    animateRows: true,
    enableCellTextSelection: true,
    suppressCellFocus: false,
    onCellValueChanged: handleCellValueChanged,
  }), [handleCellValueChanged]);

  // Handle grid ready
  const onGridReady = useCallback((params: GridReadyEvent) => {
    // Auto-size columns on grid ready
    params.api.sizeColumnsToFit();
  }, []);

  return (
    <div className="w-full">
      {/* Grid Container with Custom Theme */}
      <div 
        className="ag-grid-custom-theme shadow-lg rounded-lg overflow-hidden border border-gray-200"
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