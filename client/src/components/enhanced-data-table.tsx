import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { AgGridReact } from "ag-grid-react";
import { ColDef, GridReadyEvent, SelectionChangedEvent } from "ag-grid-community";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { 
  Star, 
  ExternalLink, 
  Calendar, 
  Tag, 
  Eye,
  MoreHorizontal,
  TrendingUp,
  Filter,
  Download,
  Columns,
  RefreshCw
} from "lucide-react";
import type { KnowledgeItem } from "@shared/schema";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";

interface EnhancedDataTableProps {
  items: KnowledgeItem[];
  onItemSelect: (items: KnowledgeItem[]) => void;
  onItemUpdate: (id: number, field: string, value: any) => void;
  isLoading: boolean;
}

// Custom cell renderers
const StarCellRenderer = (params: any) => {
  const { data, onItemUpdate } = params;
  
  return (
    <button
      onClick={() => onItemUpdate(data.id, 'favorite', !data.favorite)}
      className="flex items-center justify-center w-full h-full hover:bg-yellow-50 transition-colors"
    >
      <Star 
        className={`h-4 w-4 ${data.favorite ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`} 
      />
    </button>
  );
};

const NameCellRenderer = (params: any) => {
  const { data } = params;
  
  return (
    <div className="flex items-center space-x-3 py-1">
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-gray-900 truncate text-sm">
          {data.name || 'Untitled'}
        </div>
        {data.company && (
          <div className="text-xs text-gray-500 truncate">
            {data.company}
          </div>
        )}
      </div>
    </div>
  );
};

const CategoryCellRenderer = (params: any) => {
  const { data } = params;
  
  const categoryColors: Record<string, string> = {
    'AI Tools': 'bg-blue-100 text-blue-800 border-blue-200',
    'Videos': 'bg-red-100 text-red-800 border-red-200',
    'Documentation': 'bg-green-100 text-green-800 border-green-200',
    'Programming': 'bg-purple-100 text-purple-800 border-purple-200',
    'Design': 'bg-pink-100 text-pink-800 border-pink-200',
    'Business': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'Unsorted': 'bg-gray-100 text-gray-800 border-gray-200'
  };
  
  const colorClass = categoryColors[data.category] || categoryColors['Unsorted'];
  
  return (
    <Badge className={`${colorClass} font-semibold text-xs px-2 py-1 border`}>
      {data.category || 'Uncategorized'}
    </Badge>
  );
};

const TagsCellRenderer = (params: any) => {
  const { data } = params;
  
  if (!data.tags || data.tags.length === 0) {
    return <span className="text-gray-400 text-xs italic">No tags</span>;
  }
  
  return (
    <div className="flex flex-wrap gap-1 py-1">
      {data.tags.slice(0, 3).map((tag: string, index: number) => (
        <Badge 
          key={index} 
          variant="secondary" 
          className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-700 border border-gray-200"
        >
          {tag}
        </Badge>
      ))}
      {data.tags.length > 3 && (
        <Badge 
          variant="secondary" 
          className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-600"
        >
          +{data.tags.length - 3}
        </Badge>
      )}
    </div>
  );
};

const UrlCellRenderer = (params: any) => {
  const { data } = params;
  
  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace('www.', '');
    } catch {
      return url;
    }
  };
  
  return (
    <div className="flex items-center space-x-2">
      <button
        onClick={() => window.open(data.url, '_blank')}
        className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 transition-colors"
      >
        <ExternalLink className="h-3 w-3" />
        <span className="text-sm truncate max-w-[200px]">
          {getDomain(data.url)}
        </span>
      </button>
    </div>
  );
};

const DateCellRenderer = (params: any) => {
  const { data } = params;
  
  if (!data.dateAdded) return <span className="text-gray-400">-</span>;
  
  const date = new Date(data.dateAdded);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  
  let timeAgo = '';
  if (diffDays === 0) timeAgo = 'Today';
  else if (diffDays === 1) timeAgo = 'Yesterday';
  else if (diffDays < 7) timeAgo = `${diffDays}d ago`;
  else if (diffDays < 30) timeAgo = `${Math.floor(diffDays / 7)}w ago`;
  else if (diffDays < 365) timeAgo = `${Math.floor(diffDays / 30)}m ago`;
  else timeAgo = `${Math.floor(diffDays / 365)}y ago`;
  
  return (
    <div className="text-sm text-gray-600">
      <div>{date.toLocaleDateString()}</div>
      <div className="text-xs text-gray-400">{timeAgo}</div>
    </div>
  );
};

const StatusCellRenderer = (params: any) => {
  const { data } = params;
  
  const statusColors: Record<string, string> = {
    'Active': 'bg-green-100 text-green-800 border-green-200',
    'Pending': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'Archived': 'bg-gray-100 text-gray-800 border-gray-200'
  };
  
  const colorClass = statusColors[data.status] || statusColors['Active'];
  
  return (
    <Badge className={`${colorClass} font-medium text-xs px-2 py-1 border`}>
      {data.status || 'Active'}
    </Badge>
  );
};

export function EnhancedDataTable({ 
  items, 
  onItemSelect, 
  onItemUpdate, 
  isLoading 
}: EnhancedDataTableProps) {
  const [selectedRows, setSelectedRows] = useState<KnowledgeItem[]>([]);
  const [quickFilter, setQuickFilter] = useState("");
  const [gridApi, setGridApi] = useState<any>(null);

  const columnDefs: ColDef[] = useMemo(() => [
    {
      headerName: "",
      field: "favorite",
      width: 50,
      cellRenderer: StarCellRenderer,
      cellRendererParams: { onItemUpdate },
      sortable: true,
      filter: false,
      pinned: 'left'
    },
    {
      headerName: "Name",
      field: "name",
      width: 300,
      cellRenderer: NameCellRenderer,
      sortable: true,
      filter: 'agTextColumnFilter',
      pinned: 'left',
      checkboxSelection: true,
      headerCheckboxSelection: true
    },
    {
      headerName: "Category",
      field: "category",
      width: 140,
      cellRenderer: CategoryCellRenderer,
      sortable: true,
      filter: 'agSetColumnFilter'
    },
    {
      headerName: "Tags",
      field: "tags",
      width: 200,
      cellRenderer: TagsCellRenderer,
      sortable: false,
      filter: false
    },
    {
      headerName: "URL",
      field: "url",
      width: 250,
      cellRenderer: UrlCellRenderer,
      sortable: false,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: "Description",
      field: "description",
      width: 300,
      cellRenderer: (params: any) => (
        <div className="text-sm text-gray-700 truncate py-2" title={params.value}>
          {params.value || <span className="text-gray-400 italic">No description</span>}
        </div>
      ),
      sortable: false,
      filter: 'agTextColumnFilter'
    },
    {
      headerName: "Date Added",
      field: "dateAdded",
      width: 120,
      cellRenderer: DateCellRenderer,
      sortable: true,
      filter: 'agDateColumnFilter'
    },
    {
      headerName: "Status",
      field: "status",
      width: 100,
      cellRenderer: StatusCellRenderer,
      sortable: true,
      filter: 'agSetColumnFilter'
    }
  ], [onItemUpdate]);

  const defaultColDef = useMemo(() => ({
    resizable: true,
    sortable: true,
    filter: true,
    floatingFilter: false,
    suppressMenu: false
  }), []);

  const onGridReady = (params: GridReadyEvent) => {
    setGridApi(params.api);
  };

  const onSelectionChanged = (event: SelectionChangedEvent) => {
    const selectedNodes = event.api.getSelectedNodes();
    const selectedData = selectedNodes.map(node => node.data);
    setSelectedRows(selectedData);
    onItemSelect(selectedData);
  };

  const handleExport = () => {
    if (gridApi) {
      gridApi.exportDataAsCsv({
        fileName: `knowledge-items-${new Date().toISOString().split('T')[0]}.csv`
      });
    }
  };

  const handleRefresh = () => {
    if (gridApi) {
      gridApi.refreshCells();
    }
  };

  const getRowStyle = (params: any) => {
    if (params.data.favorite) {
      return { backgroundColor: '#fefce8' }; // Light yellow for favorites
    }
    return undefined;
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            Knowledge Items
            <Badge className="bg-blue-100 text-blue-800 font-bold">
              {items.length} total
            </Badge>
            {selectedRows.length > 0 && (
              <Badge className="bg-orange-100 text-orange-800 font-bold">
                {selectedRows.length} selected
              </Badge>
            )}
          </CardTitle>
          
          <div className="flex items-center gap-2">
            <div className="relative">
              <Input
                placeholder="Quick filter..."
                value={quickFilter}
                onChange={(e) => setQuickFilter(e.target.value)}
                className="w-64 text-sm"
              />
              <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              className="text-green-700 border-green-300 hover:bg-green-50"
            >
              <Download className="h-4 w-4 mr-1" />
              Export
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              className="text-blue-700 border-blue-300 hover:bg-blue-50"
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 p-0">
        <div className="ag-theme-alpine h-full w-full">
          <AgGridReact
            columnDefs={columnDefs}
            rowData={items}
            defaultColDef={defaultColDef}
            onGridReady={onGridReady}
            onSelectionChanged={onSelectionChanged}
            rowSelection="multiple"
            suppressRowClickSelection={true}
            quickFilterText={quickFilter}
            animateRows={true}
            getRowStyle={getRowStyle}
            rowHeight={60}
            headerHeight={48}
            suppressCellFocus={true}
            enableRangeSelection={true}
            pagination={true}
            paginationPageSize={50}
            paginationPageSizeSelector={[25, 50, 100, 200]}
            loading={isLoading}
            overlayLoadingTemplate="<span>Loading knowledge items...</span>"
            overlayNoRowsTemplate="<span>No knowledge items found</span>"
          />
        </div>
      </CardContent>
    </Card>
  );
}