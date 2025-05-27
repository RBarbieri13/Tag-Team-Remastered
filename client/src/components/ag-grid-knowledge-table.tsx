import { useMemo, useCallback, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ColDef, ValueFormatterParams, GridOptions, GridReadyEvent, ModuleRegistry, AllCommunityModule, GridApi, CellValueChangedEvent, themeQuartz, iconSetQuartzLight } from 'ag-grid-community';

// Register AG Grid modules
ModuleRegistry.registerModules([AllCommunityModule]);

// Custom TagTeam theme using AG Grid's modern Theming API - based on your specifications
const tagTeamTheme = themeQuartz
  .withPart(iconSetQuartzLight)
  .withParams({
    accentColor: "#6795FF",
    backgroundColor: "#ffffff",
    borderColor: "#00000087",
    browserColorScheme: "light",
    cellFontFamily: {
      googleFont: "Open Sans"
    },
    cellHorizontalPadding: 19,
    columnBorder: true,
    fontFamily: {
      googleFont: "Open Sans"
    },
    fontSize: 16,
    foregroundColor: "#000000",
    headerBackgroundColor: "#0A0A0DD1", // Dark header like example
    headerColumnBorder: true,
    headerColumnResizeHandleColor: "#FFFFFF",
    headerFontSize: 18,
    headerFontWeight: 600,
    headerHeight: 39,
    headerTextColor: "#FFFFFF", // White text on dark header
    iconSize: 17,
    oddRowBackgroundColor: "#D6DCE9", // Zebra striping
    rowBorder: false,
    sidePanelBorder: true,
    spacing: 8,
    wrapperBorder: false,
    wrapperBorderRadius: 0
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

// 5-Star Rating System - Enhanced
const StarRatingCellRenderer = (props: any) => {
  const { data, context } = props;
  const [hoveredRating, setHoveredRating] = useState(0);
  const currentRating = data.rating || 0; // Assuming we'll add rating field to schema
  
  const handleRatingClick = (rating: number) => {
    if (context.onUpdateField) {
      context.onUpdateField(data.id, 'rating', rating);
    }
  };
  
  return (
    <div className="flex items-center justify-center h-full gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => handleRatingClick(star)}
          onMouseEnter={() => setHoveredRating(star)}
          onMouseLeave={() => setHoveredRating(0)}
          className="transition-all duration-200 transform hover:scale-110"
          title={`Rate ${star} star${star > 1 ? 's' : ''}`}
        >
          {(hoveredRating >= star || currentRating >= star) ? (
            <StarIconSolid className="w-4 h-4 text-yellow-500" />
          ) : (
            <StarIcon className="w-4 h-4 text-gray-300" />
          )}
        </button>
      ))}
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
      headerName: 'Rating',
      field: 'rating',
      width: 140,
      pinned: 'left',
      cellRenderer: StarRatingCellRenderer,
      suppressHeaderMenuButton: true,
      sortable: true,
      resizable: false,
      cellStyle: { textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }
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
      cellStyle: { textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }
    },
    {
      headerName: 'Category',
      field: 'category',
      filter: 'agTextColumnFilter',
      sortable: true,
      resizable: true,
      width: 140,
      cellStyle: { textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '500' }
    },
    {
      headerName: 'Sub-Category',
      field: 'subCategory',
      filter: 'agTextColumnFilter',
      sortable: true,
      resizable: true,
      width: 140,
      cellStyle: { textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }
    },
    {
      headerName: 'Tags',
      field: 'tags',
      cellRenderer: TagsCellRenderer,
      filter: 'agTextColumnFilter',
      filterParams: {
        valueFormatter: (params: ValueFormatterParams) => params.value?.join(', ') || '',
      },
      sortable: false,
      resizable: true,
      minWidth: 200,
      flex: 1,
      cellStyle: { textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }
    },
    {
      headerName: 'Description',
      field: 'description',
      filter: 'agTextColumnFilter',
      sortable: false,
      resizable: true,
      minWidth: 250,
      flex: 1,
      cellStyle: { textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }
    },
    {
      headerName: 'Company',
      field: 'company',
      filter: 'agTextColumnFilter',
      sortable: true,
      resizable: true,
      width: 120,
      cellStyle: { textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '500' }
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
      cellStyle: { textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }
    },
    {
      headerName: 'Actions',
      width: 90,
      pinned: 'right',
      suppressHeaderMenuButton: true,
      sortable: false,
      resizable: false,
      cellRenderer: ActionsCellRenderer,
      cellStyle: { textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }
    }
  ], []);

  // Default column properties
  const defaultColDef = useMemo(() => ({
    sortable: true,
    resizable: true,
    filter: true,
    floatingFilter: false,
  }), []);

  // Grid options with custom theme and consistent row heights
  const gridOptions = useMemo<GridOptions>(() => ({
    theme: tagTeamTheme, // Use our custom theme
    pagination: true,
    paginationPageSize: 25,
    paginationPageSizeSelector: [10, 25, 50, 100],
    rowHeight: 55, // Fixed consistent height for standardized formatting
    rowSelection: { mode: 'singleRow', enableClickSelection: false },
    animateRows: true,
    enableCellTextSelection: true,
    suppressCellFocus: false,
    onCellValueChanged: handleCellValueChanged,
    // Enable floating filters like in the AG Grid example
    floatingFilter: true,
    sideBar: {
      toolPanels: [
        {
          id: 'filters',
          labelDefault: 'Filters',
          labelKey: 'filters',
          iconKey: 'filter',
          toolPanel: 'agFiltersToolPanel',
        },
      ],
      defaultToolPanel: 'filters',
    },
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