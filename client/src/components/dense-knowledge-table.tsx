import React, { useMemo, useState } from "react";
import { AgGridReact } from 'ag-grid-react';
import { ColDef, GridOptions, ICellRendererParams, ModuleRegistry, AllCommunityModule, ValueFormatterParams } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import './dense-knowledge-table.css';

// Register AG Grid modules
ModuleRegistry.registerModules([AllCommunityModule]);
import { Star, StarIcon, ExternalLink, Edit, Trash2, MoreVertical, Heart, HeartOff, Brain } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { KnowledgeMapModal } from "./knowledge-map-modal";
import type { KnowledgeItem } from "@shared/schema";

// Generate description from URL and title
function generateDescription(name: string, url: string): string {
  if (!name && !url) return "";
  
  // Use the name if it's descriptive enough
  if (name && name.length > 10 && name.length <= 60) {
    return name.substring(0, 60);
  }
  
  // Extract meaningful description from URL
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname.replace('www.', '');
    const path = urlObj.pathname;
    
    // Common patterns
    if (domain.includes('github')) return "Code repository on GitHub";
    if (domain.includes('youtube')) return "Video content on YouTube";
    if (domain.includes('stackoverflow')) return "Programming Q&A discussion";
    if (domain.includes('docs.') || path.includes('docs')) return "Technical documentation";
    if (domain.includes('blog') || path.includes('blog')) return "Blog post or article";
    if (domain.includes('wiki')) return "Wiki documentation";
    if (domain.includes('npm')) return "NPM package information";
    if (domain.includes('medium')) return "Medium article";
    if (domain.includes('dev.to')) return "Developer community post";
    if (domain.includes('reddit')) return "Reddit discussion thread";
    
    // Fallback to domain name
    const company = domain.split('.')[0];
    return `${company.charAt(0).toUpperCase() + company.slice(1)} resource`;
  } catch {
    return name?.substring(0, 60) || "Web resource";
  }
}

interface DenseKnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onUpdateField?: (id: number, field: string, value: any) => void;
  isLoading?: boolean;
  selectedItems?: number[];
  onSelectionChange?: (selectedIds: number[]) => void;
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

// Enhanced Name Cell Renderer with visual hierarchy
const NameCellRenderer = (params: ICellRendererParams) => {
  const { data } = params;
  const logoUrl = getCompanyLogo(data.url);
  const summary = data.summary || generateDescription(data.name, data.url);
  
  return (
    <div className="flex items-center gap-2 py-1">
      <Avatar className="h-5 w-5 flex-shrink-0">
        <AvatarImage src={logoUrl || undefined} />
        <AvatarFallback className="text-[9px] bg-gray-100 font-medium">
          {data.name?.charAt(0)?.toUpperCase() || '?'}
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col min-w-0">
        <button
          onClick={() => window.open(data.url, '_blank')}
          className="text-sm truncate font-semibold text-gray-900 hover:text-blue-700 hover:underline cursor-pointer text-left leading-tight"
          title={`${data.name || 'Untitled'} - Click to open`}
        >
          {data.name || 'Untitled'}
        </button>
        <span className="text-xs text-gray-500 truncate leading-tight" title={summary}>
          {summary}
        </span>
      </div>
    </div>
  );
};

// Compact Category Cell Renderer
const CategoryCellRenderer = (params: ICellRendererParams) => {
  const { value } = params;
  if (!value) return null;
  
  // Categories are informational - use neutral colors
  return (
    <Badge variant="outline" className="text-[10px] px-2 py-0 h-4 bg-gray-100 text-gray-700 border-gray-300">
      {value}
    </Badge>
  );
};

// Status Cell Renderer
const StatusCellRenderer = (params: ICellRendererParams) => {
  const { value } = params;
  const statusColors: Record<string, string> = {
    'Active': 'bg-green-100 text-green-700 border-green-300',
    'Pending': 'bg-yellow-100 text-yellow-700 border-yellow-300',
    'Processing': 'bg-blue-100 text-blue-700 border-blue-300',
    'Archived': 'bg-gray-100 text-gray-700 border-gray-300',
  };
  
  return (
    <Badge variant="outline" className={`text-[10px] px-2 py-0 h-4 ${statusColors[value] || 'bg-gray-100 text-gray-600 border-gray-300'}`}>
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
      {value.slice(0, 1).map((tag: string, index: number) => (
        <Badge key={index} variant="outline" className="text-[9px] px-1 py-0 h-3 bg-gray-50 text-gray-600 border-gray-300">
          {tag}
        </Badge>
      ))}
      {value.length > 1 && (
        <Badge variant="outline" className="text-[9px] px-1 py-0 h-3 bg-gray-50 text-gray-500 border-gray-300">
          +{value.length - 1} more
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
        <a 
          href={value} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-xs text-blue-600 hover:text-blue-800 hover:underline truncate"
          onClick={(e) => e.stopPropagation()}
        >
          {domain}
        </a>
        <ExternalLink className="h-3 w-3 text-gray-400" />
      </div>
    );
  } catch {
    return <span className="text-xs text-gray-500 truncate">{value}</span>;
  }
};

// Enhanced Star Rating Cell Renderer with hover effects
const StarRatingCellRenderer = (params: ICellRendererParams) => {
  const { value, data, context } = params;
  const rating = value || 0;
  const [hoverRating, setHoverRating] = useState(0);
  
  const handleStarClick = (newRating: number) => {
    if (context.onUpdateField) {
      context.onUpdateField(data.id, 'rating', newRating);
    }
  };
  
  const handleStarHover = (star: number) => {
    setHoverRating(star);
  };
  
  const handleMouseLeave = () => {
    setHoverRating(0);
  };
  
  return (
    <div className="star-rating-container" onMouseLeave={handleMouseLeave}>
      {[1, 2, 3, 4, 5].map((star) => {
        const isActive = star <= rating;
        const isHovered = hoverRating > 0 && star <= hoverRating;
        
        return (
          <button
            key={star}
            onClick={() => handleStarClick(star)}
            onMouseEnter={() => handleStarHover(star)}
            className="star-button"
            title={`Rate ${star} star${star > 1 ? 's' : ''}`}
          >
            <Star 
              className={`star-icon ${
                isHovered ? 'hover-fill' : isActive ? 'filled' : 'empty'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};

// Company Cell Renderer
const CompanyCellRenderer = (params: ICellRendererParams) => {
  const { value, data } = params;
  if (!value && !data.url) return <span className="text-gray-400">-</span>;
  
  let company = value;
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
    <div className="flex items-center space-x-1">
      <Avatar className="w-4 h-4">
        <AvatarImage 
          src={`https://www.google.com/s2/favicons?domain=${data.url}&sz=32`} 
          alt={company}
        />
        <AvatarFallback className="text-xs">
          {company?.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <span className="text-xs truncate">{company}</span>
    </div>
  );
};

// Enhanced Actions Cell Renderer with hover-to-show icons and kebab menu
const ActionsCellRenderer = (params: ICellRendererParams) => {
  const { data, context } = params;
  
  return (
    <div className="actions-hover row-actions">
      {/* Quick Action Icons (shown on hover) */}
      <Button
        variant="ghost"
        size="sm"
        className={`action-button favorite-button rounded-lg transition-all duration-200 hover:bg-slate-100 hover:shadow-sm ${data.favorite ? 'active text-red-500' : 'text-slate-500'}`}
        onClick={(e) => {
          e.stopPropagation();
          context.onToggleFavorite(data.id, !data.favorite);
        }}
        title={data.favorite ? "Remove from favorites" : "Add to favorites"}
      >
        <Heart className={`h-3 w-3 ${data.favorite ? 'fill-current' : ''}`} />
      </Button>
      
      <Button
        variant="ghost"
        size="sm"
        className="action-button edit-button rounded-lg transition-all duration-200 hover:bg-slate-100 hover:shadow-sm text-slate-500 hover:text-slate-700"
        onClick={(e) => {
          e.stopPropagation();
          context.onEdit(data);
        }}
        title="Edit item"
      >
        <Edit className="h-3 w-3" />
      </Button>
      
      <Button
        variant="ghost"
        size="sm"
        className="action-button delete-button rounded-lg transition-all duration-200 hover:bg-red-50 hover:shadow-sm text-slate-500 hover:text-red-600"
        onClick={(e) => {
          e.stopPropagation();
          if (confirm(`Are you sure you want to delete "${data.name || 'this item'}"?`)) {
            context.onDelete(data.id);
          }
        }}
        title="Delete item"
      >
        <Trash2 className="h-3 w-3" />
      </Button>
      
      {/* Kebab Menu for additional actions */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="action-button p-1 h-6 w-6 rounded-lg transition-all duration-200 hover:bg-slate-100 hover:shadow-sm text-slate-500 hover:text-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertical className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => window.open(data.url, '_blank')}>
            <ExternalLink className="mr-2 h-3 w-3" />
            Open in New Tab
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigator.clipboard.writeText(data.url)}>
            <ExternalLink className="mr-2 h-3 w-3" />
            Copy URL
          </DropdownMenuItem>
          <KnowledgeMapModal item={data}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <Brain className="mr-2 h-3 w-3" />
              Knowledge Map
            </DropdownMenuItem>
          </KnowledgeMapModal>
          <DropdownMenuItem onClick={() => context.onToggleFavorite(data.id, !data.favorite)}>
            {data.favorite ? (
              <>
                <HeartOff className="mr-2 h-3 w-3" />
                Remove from Favorites
              </>
            ) : (
              <>
                <Heart className="mr-2 h-3 w-3" />
                Add to Favorites
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => context.onEdit(data)}>
            <Edit className="mr-2 h-3 w-3" />
            Edit Details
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

export function DenseKnowledgeTable({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  onUpdateField,
  isLoading = false,
  selectedItems = [],
  onSelectionChange
}: DenseKnowledgeTableProps) {
  const columnDefs: ColDef[] = useMemo(() => [
    {
      headerName: "Name",
      field: "name",
      cellRenderer: NameCellRenderer,
      width: 180,
      minWidth: 150,
      pinned: 'left',
      sortable: true,
      filter: true,
      editable: true,
    },
    {
      headerName: "Category",
      field: "category",
      cellRenderer: CategoryCellRenderer,
      width: 120,
      sortable: true,
      filter: true,
      editable: true,
    },
    {
      headerName: "Company",
      field: "company",
      cellRenderer: CompanyCellRenderer,
      width: 100,
      sortable: true,
      filter: true,
      editable: true,
    },
    {
      headerName: "Summary",
      field: "summary",
      flex: 1,
      minWidth: 120,
      sortable: true,
      filter: true,
      editable: true,
      hide: true,
      cellRenderer: (params: ICellRendererParams) => {
        const summary = params.value || generateDescription(params.data.name, params.data.url);
        return (
          <span className="text-xs text-gray-600 truncate" title={summary}>
            {summary}
          </span>
        );
      }
    },
    {
      headerName: "Description",
      field: "description",
      width: 200,
      sortable: true,
      filter: true,
      editable: true,
      hide: true,
      cellRenderer: (params: ICellRendererParams) => {
        const description = params.value;
        if (!description) return <span className="text-gray-400 text-xs">-</span>;
        return (
          <div className="text-xs text-gray-600">
            <div className="truncate" title={description}>
              {description}
            </div>
          </div>
        );
      }
    },
    {
      headerName: "Tags",
      field: "tags",
      cellRenderer: TagsCellRenderer,
      width: 100,
      sortable: false,
      filter: false,
      editable: true,
      valueFormatter: (params: ValueFormatterParams) => {
        if (Array.isArray(params.value)) {
          return params.value.join(', ');
        }
        return params.value || '';
      },
      valueParser: (params) => {
        if (typeof params.newValue === 'string') {
          return params.newValue.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
        }
        return params.newValue;
      }
    },
    {
      headerName: "Rating",
      field: "rating",
      width: 60,
      sortable: true,
      cellRenderer: StarRatingCellRenderer,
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
      headerName: "Status",
      field: "status",
      cellRenderer: StatusCellRenderer,
      width: 80,
      sortable: true,
      filter: true,
      editable: true,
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
    headerHeight: 28,
    rowHeight: 28,
    animateRows: true,
    pagination: true,
    paginationPageSize: 100,
    paginationPageSizeSelector: [50, 100, 200, 500],
    suppressColumnVirtualisation: true,
    onGridReady: (params) => {
      params.api.sizeColumnsToFit();
    },
    onGridSizeChanged: (params) => {
      params.api.sizeColumnsToFit();
    },
    rowSelection: {
      mode: 'multiRow',
      enableClickSelection: true,
      enableSelectionWithoutKeys: true,
      headerCheckbox: true,
    },
    onSelectionChanged: (event: any) => {
      if (onSelectionChange && event.api) {
        const selectedNodes = event.api.getSelectedNodes();
        const selectedIds = selectedNodes.map((node: any) => node.data.id);
        onSelectionChange(selectedIds);
      }
    },
    suppressRowVirtualisation: false,
    // Enhanced styling for better readability with hover effects
    rowClass: 'ag-row-hover-enabled',
    getRowStyle: (params) => {
      // Zebra striping for better scannability
      if (params.node.rowIndex && params.node.rowIndex % 2 === 0) {
        return { backgroundColor: '#fafafa' };
      }
      return { backgroundColor: '#ffffff' };
    },
    cellSelection: false,
    context: {
      onToggleFavorite,
      onEdit,
      onDelete,
      onUpdateField,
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
    <div className="ag-theme-alpine hover-actions-container" style={gridStyle}>
      <AgGridReact {...gridOptions} />
      

    </div>
  );
}

export default React.memo(DenseKnowledgeTable);