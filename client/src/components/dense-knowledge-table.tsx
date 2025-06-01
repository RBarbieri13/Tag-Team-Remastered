import { useMemo, useState } from "react";
import { AgGridReact } from 'ag-grid-react';
import { ColDef, GridOptions, ICellRendererParams, ModuleRegistry, AllCommunityModule } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

// Register AG Grid modules
ModuleRegistry.registerModules([AllCommunityModule]);
import { Star, ExternalLink, Edit, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { KnowledgeItem } from "@shared/schema";

interface DenseKnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

const getCompanyLogo = (url: string) => {
  if (!url) return null;
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=16`;
  } catch {
    return null;
  }
};

const formatDate = (date: Date | string) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { 
    month: 'numeric', 
    day: 'numeric',
    year: d.getFullYear() !== new Date().getFullYear() ? '2-digit' : undefined
  });
};

// Compact Name Cell Renderer
const NameCellRenderer = (params: ICellRendererParams) => {
  const { data } = params;
  const logoUrl = getCompanyLogo(data.url);
  
  return (
    <div className="flex items-center gap-1 py-0.5">
      <Avatar className="h-4 w-4 flex-shrink-0">
        <AvatarImage src={logoUrl || undefined} />
        <AvatarFallback className="text-[8px] bg-gray-100">
          {data.name?.charAt(0)?.toUpperCase() || '?'}
        </AvatarFallback>
      </Avatar>
      <span className="text-xs truncate font-medium">{data.name || 'Untitled'}</span>
    </div>
  );
};

// Compact Category Cell Renderer
const CategoryCellRenderer = (params: ICellRendererParams) => {
  const { value } = params;
  if (!value) return null;
  
  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'AI Tools': 'bg-purple-100 text-purple-700',
      'Development': 'bg-blue-100 text-blue-700',
      'Videos': 'bg-red-100 text-red-700',
      'Programming': 'bg-green-100 text-green-700',
      'Documentation': 'bg-yellow-100 text-yellow-700',
      'Articles': 'bg-indigo-100 text-indigo-700',
      'Tools': 'bg-gray-100 text-gray-700',
    };
    return colors[category] || 'bg-gray-100 text-gray-600';
  };
  
  return (
    <Badge variant="outline" className={`text-[10px] px-1 py-0 h-4 ${getCategoryColor(value)}`}>
      {value}
    </Badge>
  );
};

// Status Cell Renderer
const StatusCellRenderer = (params: ICellRendererParams) => {
  const { value } = params;
  const statusColors: Record<string, string> = {
    'Active': 'bg-green-100 text-green-700',
    'Pending': 'bg-yellow-100 text-yellow-700',
    'Processing': 'bg-blue-100 text-blue-700',
  };
  
  return (
    <Badge variant="outline" className={`text-[10px] px-1 py-0 h-4 ${statusColors[value] || 'bg-gray-100 text-gray-600'}`}>
      {value}
    </Badge>
  );
};

// Tags Cell Renderer
const TagsCellRenderer = (params: ICellRendererParams) => {
  const { value } = params;
  if (!value || value.length === 0) return null;
  
  return (
    <div className="flex gap-1 flex-wrap">
      {value.slice(0, 2).map((tag: string, index: number) => (
        <Badge key={index} variant="outline" className="text-[9px] px-1 py-0 h-3 bg-gray-50 text-gray-600">
          {tag}
        </Badge>
      ))}
      {value.length > 2 && (
        <Badge variant="outline" className="text-[9px] px-1 py-0 h-3 bg-gray-50 text-gray-500">
          +{value.length - 2}
        </Badge>
      )}
    </div>
  );
};

// URL Cell Renderer
const URLCellRenderer = (params: ICellRendererParams) => {
  const { value } = params;
  if (!value) return null;
  
  try {
    const domain = new URL(value).hostname.replace('www.', '');
    return (
      <div className="flex items-center gap-1">
        <span className="text-xs text-blue-600 truncate">{domain}</span>
        <ExternalLink className="h-3 w-3 text-gray-400" />
      </div>
    );
  } catch {
    return <span className="text-xs text-gray-500 truncate">{value}</span>;
  }
};

// Actions Cell Renderer
const ActionsCellRenderer = (params: ICellRendererParams) => {
  const { data, context } = params;
  
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => context.onToggleFavorite(data.id, !data.favorite)}
        className="p-0 h-auto w-4"
      >
        <Star className={`h-3 w-3 ${data.favorite ? 'fill-yellow-400 text-yellow-400' : 'text-gray-400'}`} />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => window.open(data.url, '_blank')}
        className="p-0 h-auto w-4"
      >
        <ExternalLink className="h-3 w-3 text-gray-400" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => context.onEdit(data)}
        className="p-0 h-auto w-4"
      >
        <Edit className="h-3 w-3 text-gray-400" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => context.onDelete(data.id)}
        className="p-0 h-auto w-4"
      >
        <Trash2 className="h-3 w-3 text-red-400" />
      </Button>
    </div>
  );
};

export function DenseKnowledgeTable({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  isLoading = false
}: DenseKnowledgeTableProps) {
  const columnDefs: ColDef[] = useMemo(() => [
    {
      headerName: "Name",
      field: "name",
      cellRenderer: NameCellRenderer,
      width: 200,
      minWidth: 150,
      pinned: 'left',
      sortable: true,
      filter: true,
    },
    {
      headerName: "Category",
      field: "category",
      cellRenderer: CategoryCellRenderer,
      width: 80,
      sortable: true,
      filter: true,
    },
    {
      headerName: "Status",
      field: "status",
      cellRenderer: StatusCellRenderer,
      width: 60,
      sortable: true,
      filter: true,
    },
    {
      headerName: "URL",
      field: "url",
      cellRenderer: URLCellRenderer,
      width: 120,
      sortable: true,
      filter: true,
    },
    {
      headerName: "Tags",
      field: "tags",
      cellRenderer: TagsCellRenderer,
      width: 100,
      sortable: false,
      filter: false,
    },
    {
      headerName: "Company",
      field: "company",
      width: 80,
      sortable: true,
      filter: true,
      cellStyle: { fontSize: '11px' }
    },
    {
      headerName: "Rating",
      field: "rating",
      width: 50,
      sortable: true,
      cellRenderer: (params: ICellRendererParams) => {
        const rating = params.value || 0;
        return (
          <div className="flex">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className={`h-2.5 w-2.5 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
            ))}
          </div>
        );
      }
    },
    {
      headerName: "Added",
      field: "dateAdded",
      width: 60,
      sortable: true,
      cellRenderer: (params: ICellRendererParams) => (
        <span className="text-xs text-gray-500">{formatDate(params.value)}</span>
      )
    },
    {
      headerName: "Actions",
      field: "actions",
      cellRenderer: ActionsCellRenderer,
      width: 80,
      sortable: false,
      filter: false,
      pinned: 'right',
    },
  ], []);

  const gridOptions: GridOptions = {
    columnDefs,
    rowData: items,
    defaultColDef: {
      resizable: true,
      sortable: true,
      filter: true,
    },
    headerHeight: 24,
    rowHeight: 20,
    animateRows: true,
    pagination: true,
    paginationPageSize: 100,
    paginationPageSizeSelector: [50, 100, 200, 500],
    suppressRowClickSelection: true,
    suppressColumnVirtualisation: false,
    suppressRowVirtualisation: false,
    enableRangeSelection: false,
    rowSelection: 'multiple',
    suppressRowDeselection: false,
    context: {
      onToggleFavorite,
      onEdit,
      onDelete,
    },
  };

  const gridStyle = {
    width: '100%',
    height: '100%',
    fontSize: '11px',
  };

  if (isLoading) {
    return (
      <div className="ag-theme-alpine" style={gridStyle}>
        <div className="flex items-center justify-center h-full">
          <div className="text-sm text-gray-500">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="ag-theme-alpine" style={gridStyle}>
      <AgGridReact {...gridOptions} />
    </div>
  );
}