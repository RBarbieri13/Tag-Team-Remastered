import { useMemo, useState } from "react";
import { AgGridReact } from 'ag-grid-react';
import { ColDef, GridOptions, ICellRendererParams, ModuleRegistry, AllCommunityModule } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import { Star, ExternalLink, Edit, Trash2, Heart, MoreVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { KnowledgeItem } from "@shared/schema";

// Register AG Grid modules
ModuleRegistry.registerModules([AllCommunityModule]);

interface KnowledgeDataGridProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

// Name Cell Renderer with clickable link
const NameCellRenderer = (params: ICellRendererParams) => {
  const { data } = params;
  return (
    <div className="flex items-center space-x-2">
      <a 
        href={data.url} 
        target="_blank" 
        rel="noopener noreferrer"
        className="text-blue-600 hover:text-blue-800 font-medium text-sm truncate"
        onClick={(e) => e.stopPropagation()}
      >
        {data.name || 'Untitled'}
      </a>
    </div>
  );
};

// Category Cell Renderer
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
    <Badge variant="outline" className={`text-xs px-2 py-1 ${getCategoryColor(value)}`}>
      {value}
    </Badge>
  );
};

// Company Cell Renderer with favicon
const CompanyCellRenderer = (params: ICellRendererParams) => {
  const { data } = params;
  let company = data.company;
  
  if (!company && data.url) {
    try {
      const domain = new URL(data.url).hostname.replace('www.', '');
      company = domain.split('.')[0];
      company = company.charAt(0).toUpperCase() + company.slice(1);
    } catch {
      company = '-';
    }
  }
  
  return (
    <div className="flex items-center space-x-2">
      <Avatar className="w-5 h-5">
        <AvatarImage 
          src={`https://www.google.com/s2/favicons?domain=${data.url}&sz=32`} 
          alt={company}
        />
        <AvatarFallback className="text-xs">
          {company?.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <span className="text-sm truncate">{company}</span>
    </div>
  );
};

// Tags Cell Renderer
const TagsCellRenderer = (params: ICellRendererParams) => {
  const { value } = params;
  if (!value || value.length === 0) return null;
  
  return (
    <div className="flex gap-1 flex-wrap">
      {value.slice(0, 3).map((tag: string, index: number) => (
        <Badge key={index} variant="outline" className="text-xs px-1 py-0 bg-gray-50 text-gray-600">
          {tag}
        </Badge>
      ))}
      {value.length > 3 && (
        <Badge variant="outline" className="text-xs px-1 py-0 bg-gray-50 text-gray-500">
          +{value.length - 3}
        </Badge>
      )}
    </div>
  );
};

// Rating Cell Renderer
const RatingCellRenderer = (params: ICellRendererParams) => {
  const { value, data, context } = params;
  const rating = value || 0;
  
  return (
    <div className="flex items-center space-x-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={(e) => {
            e.stopPropagation();
            context.onUpdateField(data.id, 'rating', star);
          }}
          className="hover:scale-110 transition-transform"
        >
          <Star
            className={`h-3 w-3 ${
              star <= rating 
                ? 'fill-yellow-400 text-yellow-400' 
                : 'text-gray-300 hover:text-yellow-400'
            }`}
          />
        </button>
      ))}
    </div>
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
    <Badge variant="outline" className={`text-xs px-2 py-1 ${statusColors[value] || 'bg-gray-100 text-gray-600'}`}>
      {value}
    </Badge>
  );
};

// Actions Cell Renderer
const ActionsCellRenderer = (params: ICellRendererParams) => {
  const { data, context } = params;
  
  return (
    <div className="flex items-center space-x-1">
      <Button
        variant="ghost"
        size="sm"
        className="h-6 w-6 p-0"
        onClick={(e) => {
          e.stopPropagation();
          context.onToggleFavorite(data.id, !data.favorite);
        }}
        title={data.favorite ? "Remove from favorites" : "Add to favorites"}
      >
        <Heart className={`h-3 w-3 ${data.favorite ? 'fill-current text-red-500' : 'text-gray-400'}`} />
      </Button>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertical className="h-3 w-3 text-gray-500" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => window.open(data.url, '_blank')}>
            <ExternalLink className="mr-2 h-3 w-3" />
            Open in New Tab
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => context.onEdit(data)}>
            <Edit className="mr-2 h-3 w-3" />
            Edit Item
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={() => {
              if (confirm(`Are you sure you want to delete "${data.name || 'this item'}"?`)) {
                context.onDelete(data.id);
              }
            }}
            className="text-red-600 focus:text-red-600"
          >
            <Trash2 className="mr-2 h-3 w-3" />
            Delete Item
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export function KnowledgeDataGrid({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  isLoading = false
}: KnowledgeDataGridProps) {
  const columnDefs: ColDef[] = useMemo(() => [
    {
      headerName: "Name",
      field: "name",
      cellRenderer: NameCellRenderer,
      width: 300,
      minWidth: 200,
      pinned: 'left',
      sortable: true,
      filter: true,
    },
    {
      headerName: "Company",
      field: "company",
      cellRenderer: CompanyCellRenderer,
      width: 150,
      sortable: true,
      filter: true,
    },
    {
      headerName: "Category",
      field: "category",
      cellRenderer: CategoryCellRenderer,
      width: 130,
      sortable: true,
      filter: true,
    },
    {
      headerName: "Summary",
      field: "summary",
      flex: 1,
      minWidth: 200,
      sortable: true,
      filter: true,
      cellRenderer: (params: ICellRendererParams) => {
        const summary = params.value || params.data.description || 'No description available';
        return (
          <span className="text-sm text-gray-600 truncate" title={summary}>
            {summary}
          </span>
        );
      }
    },
    {
      headerName: "Tags",
      field: "tags",
      cellRenderer: TagsCellRenderer,
      width: 150,
      sortable: false,
      filter: false,
    },
    {
      headerName: "Rating",
      field: "rating",
      cellRenderer: RatingCellRenderer,
      width: 120,
      sortable: true,
      filter: false,
    },
    {
      headerName: "Status",
      field: "status",
      cellRenderer: StatusCellRenderer,
      width: 100,
      sortable: true,
      filter: true,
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
    context: {
      onToggleFavorite,
      onEdit,
      onDelete,
      onUpdateField: (id: number, field: string, value: any) => {
        // Handle field updates here
        console.log('Update field:', id, field, value);
      }
    },
    defaultColDef: {
      resizable: true,
      sortable: true,
      filter: true,
    },
    suppressRowClickSelection: true,
    rowSelection: 'multiple',
    animateRows: true,
    pagination: true,
    paginationPageSize: 100,
    getRowHeight: () => 48,
  };

  return (
    <div className="ag-theme-alpine h-[600px] w-full">
      <AgGridReact
        rowData={items}
        columnDefs={columnDefs}
        gridOptions={gridOptions}
        loading={isLoading}
        loadingOverlayComponent="Loading your knowledge items..."
      />
    </div>
  );
}