import { useMemo, useCallback, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ColDef, GridOptions, GridReadyEvent, ModuleRegistry, AllCommunityModule, GridApi, ICellRendererParams } from 'ag-grid-community';

// Register AG Grid modules
ModuleRegistry.registerModules([AllCommunityModule]);

import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-quartz.css';
import { StarIcon, PencilIcon, TrashIcon, ArrowTopRightOnSquareIcon, ChevronRightIcon, ChevronDownIcon, FolderIcon, DocumentTextIcon, BuildingOfficeIcon, TagIcon, HeartIcon, CalendarIcon, LinkIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid, FolderIcon as FolderIconSolid, HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { KnowledgeItem } from '@shared/schema';

interface AdvancedKnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onUpdateField?: (id: number, field: string, value: any) => void;
  isLoading?: boolean;
}

// Enhanced HR-style Group Cell Renderer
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
      <div className="flex items-center gap-2">
        <FolderIconSolid className="w-5 h-5 text-blue-500" />
        <span className="font-semibold text-gray-900 text-sm">{data.category}</span>
      </div>
      <Badge variant="outline" className="ml-auto text-xs bg-blue-50 text-blue-700 border-blue-200">
        {node.allChildrenCount || 0} items
      </Badge>
    </div>
  );
};

// Company Logo Renderer (gets actual favicons/logos)
const getCompanyLogo = (url: string, company: string) => {
  if (!url) return null;
  
  try {
    const domain = new URL(url).hostname;
    // Use Google's favicon service for real logos
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  } catch {
    return null;
  }
};

// Professional Name Cell Renderer with Hover Detail Box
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
    <div className="relative flex items-center gap-2 h-full py-1 px-2">
      {logoUrl ? (
        <img 
          src={logoUrl} 
          alt={data.company || 'Logo'} 
          className="w-5 h-5 rounded flex-shrink-0"
          onError={(e) => {
            const target = e.currentTarget as HTMLImageElement;
            target.style.display = 'none';
          }}
        />
      ) : (
        <Avatar className="w-5 h-5 flex-shrink-0">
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
        
        {/* Hover Detail Box */}
        {showTooltip && (
          <div className="absolute z-50 left-0 top-8 w-96 bg-white border border-gray-200 rounded-lg shadow-xl p-0 overflow-hidden">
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
              
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Notes</h4>
                <p className="text-sm text-gray-600">
                  {data.notes || 'No additional notes available.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Department/Category Cell Renderer
const DepartmentCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  
  if (node.group) return null;
  
  return (
    <div className="flex items-center gap-2 h-full py-2">
      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
      <span className="text-sm text-gray-700">{data.category}</span>
    </div>
  );
};

// Employment Type / Status Cell Renderer
const StatusCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  
  if (node.group) return null;
  
  const status = data.status || 'pending';
  const statusConfig: Record<string, { color: string; label: string }> = {
    'active': { color: 'bg-green-100 text-green-800 border-green-200', label: 'Active' },
    'pending': { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
    'archived': { color: 'bg-gray-100 text-gray-800 border-gray-200', label: 'Archived' }
  };
  
  const config = statusConfig[status] || statusConfig.pending;
  
  return (
    <div className="flex items-center justify-center h-full">
      <Badge className={`${config.color} text-xs font-medium px-2 py-1`}>
        {config.label}
      </Badge>
    </div>
  );
};

// URL Cell Renderer with Big Clickable Icon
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
        <ArrowTopRightOnSquareIcon className="w-5 h-5" />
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

// Tags Cell Renderer
const TagsCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  
  if (node.group) return null;
  
  const tags = data.tags || [];
  
  // Generate consistent colors for tags
  const getTagColor = (tag: string): { background: string; text: string } => {
    let hash = 0;
    for (let i = 0; i < tag.length; i++) {
      hash = tag.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    const hue = Math.abs(hash) % 360;
    const saturation = 65 + (Math.abs(hash) % 20);
    const lightness = 85 + (Math.abs(hash) % 10);
    
    return {
      background: `hsl(${hue}, ${saturation}%, ${lightness}%)`,
      text: `hsl(${hue}, ${saturation}%, 25%)`
    };
  };
  
  return (
    <div className="flex items-center gap-1 h-full py-1 overflow-hidden">
      {tags.slice(0, 3).map((tag: string, index: number) => {
        const colors = getTagColor(tag);
        return (
          <Badge 
            key={index}
            className="text-xs px-2 py-0.5 border-0"
            style={{ 
              backgroundColor: colors.background, 
              color: colors.text 
            }}
          >
            {tag}
          </Badge>
        );
      })}
      {tags.length > 3 && (
        <Badge variant="outline" className="text-xs">
          +{tags.length - 3}
        </Badge>
      )}
    </div>
  );
};

// AI-Generated Description Cell Renderer
const DescriptionCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  
  if (node.group) return null;
  
  const description = data.description || 'AI analysis pending...';
  
  return (
    <div className="flex items-center h-full py-1 px-1">
      <span className="text-sm text-gray-700 truncate" title={description}>
        {description}
      </span>
    </div>
  );
};

// AI-Generated Company Cell Renderer
const CompanyCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  
  if (node.group) return null;
  
  // AI-extracted company name from URL or content analysis
  let companyName = data.company;
  
  if (!companyName && data.url) {
    try {
      const url = new URL(data.url);
      const domain = url.hostname.replace('www.', '');
      
      // AI-enhanced company name extraction
      const domainParts = domain.split('.');
      if (domainParts.length > 1) {
        companyName = domainParts[0]
          .split(/[-_]/)
          .map(part => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ');
      }
    } catch {
      companyName = 'Unknown';
    }
  }
  
  return (
    <div className="flex items-center gap-2 h-full py-1">
      <BuildingOfficeIcon className="w-4 h-4 text-gray-500" />
      <span className="text-sm text-gray-700 truncate font-medium">{companyName || 'Unknown'}</span>
    </div>
  );
};

// AI-Enhanced Date Cell Renderer with Smart Formatting
const DateCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  
  if (node.group) return null;
  
  const date = new Date(data.dateAdded);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  let displayDate = '';
  let timeClass = 'text-gray-700';
  
  if (diffDays === 0) {
    displayDate = 'Today';
    timeClass = 'text-green-600 font-medium';
  } else if (diffDays === 1) {
    displayDate = 'Yesterday';
    timeClass = 'text-blue-600';
  } else if (diffDays < 7) {
    displayDate = `${diffDays} days ago`;
    timeClass = 'text-blue-600';
  } else if (diffDays < 30) {
    displayDate = `${Math.floor(diffDays / 7)} weeks ago`;
    timeClass = 'text-gray-600';
  } else {
    displayDate = date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
  
  return (
    <div className="flex items-center gap-2 h-full py-1">
      <CalendarIcon className="w-4 h-4 text-gray-400" />
      <span className={`text-sm ${timeClass}`} title={date.toLocaleDateString()}>
        {displayDate}
      </span>
    </div>
  );
};

// Rating Cell Renderer
const RatingCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  
  if (node.group) return null;
  
  const rating = data.rating || 0;
  
  return (
    <div className="flex items-center gap-1 h-full py-2">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => params.context?.onUpdateField?.(data.id, 'rating', star)}
          className="text-yellow-400 hover:text-yellow-500 transition-colors"
        >
          {star <= rating ? (
            <StarIconSolid className="w-4 h-4" />
          ) : (
            <StarIcon className="w-4 h-4" />
          )}
        </button>
      ))}
    </div>
  );
};

// Actions Cell Renderer
const ActionsCellRenderer = (params: ICellRendererParams) => {
  const { data, node } = params;
  
  if (node.group) return null;
  
  return (
    <div className="flex items-center gap-1 h-full py-2">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => window.open(data.url, '_blank')}
        className="h-8 w-8 p-0 text-gray-500 hover:text-blue-500"
        title="Open link"
      >
        <ArrowTopRightOnSquareIcon className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => params.context?.onEdit?.(data)}
        className="h-8 w-8 p-0 text-gray-500 hover:text-green-500"
        title="Edit"
      >
        <PencilIcon className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => params.context?.onDelete?.(data.id)}
        className="h-8 w-8 p-0 text-gray-500 hover:text-red-500"
        title="Delete"
      >
        <TrashIcon className="w-4 h-4" />
      </Button>
    </div>
  );
};

export function AdvancedKnowledgeTable({ 
  items, 
  onToggleFavorite, 
  onEdit, 
  onDelete, 
  onUpdateField,
  isLoading 
}: AdvancedKnowledgeTableProps) {
  const [gridApi, setGridApi] = useState<GridApi | null>(null);

  // Transform data into hierarchical structure
  const hierarchicalData = useMemo(() => {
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
  }, [items]);

  // Context for cell renderers
  const gridContext = useMemo(() => ({
    onToggleFavorite,
    onEdit,
    onDelete,
    onUpdateField
  }), [onToggleFavorite, onEdit, onDelete, onUpdateField]);

  // Column definitions matching the performance demo layout exactly
  const columnDefs = useMemo<ColDef[]>(() => [
    {
      headerName: 'Name',
      field: 'name',
      width: 200,
      pinned: 'left',
      cellRenderer: NameCellRenderer,
      cellClass: 'ag-cell-wrap-text',
      suppressHeaderMenuButton: true,
      resizable: true
    },
    {
      headerName: 'Category',
      field: 'category',
      width: 120,
      cellRenderer: DepartmentCellRenderer,
      suppressHeaderMenuButton: true,
      resizable: true
    },
    {
      headerName: 'Sub Category',
      field: 'subCategory',
      width: 140,
      cellClass: 'text-sm text-gray-700',
      suppressHeaderMenuButton: true,
      resizable: true
    },
    {
      headerName: 'Description',
      field: 'description',
      width: 250,
      cellRenderer: DescriptionCellRenderer,
      suppressHeaderMenuButton: true,
      resizable: true
    },
    {
      headerName: 'URL',
      field: 'url',
      width: 180,
      cellRenderer: URLCellRenderer,
      suppressHeaderMenuButton: true,
      resizable: true
    },
    {
      headerName: 'Company',
      field: 'company',
      width: 120,
      cellRenderer: CompanyCellRenderer,
      suppressHeaderMenuButton: true,
      resizable: true
    },
    {
      headerName: 'Tags',
      field: 'tags',
      width: 160,
      cellRenderer: TagsCellRenderer,
      suppressHeaderMenuButton: true,
      resizable: true
    },
    {
      headerName: 'Rating',
      field: 'rating',
      width: 100,
      cellRenderer: RatingCellRenderer,
      suppressHeaderMenuButton: true,
      resizable: true
    },
    {
      headerName: 'Date Added',
      field: 'dateAdded',
      width: 110,
      cellRenderer: DateCellRenderer,
      suppressHeaderMenuButton: true,
      resizable: true
    },
    {
      headerName: 'Status',
      field: 'status',
      width: 90,
      cellRenderer: StatusCellRenderer,
      suppressHeaderMenuButton: true,
      resizable: true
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
    rowData: hierarchicalData,
    context: gridContext,
    animateRows: true,
    enableCellTextSelection: true,
    groupDefaultExpanded: 1,
    getDataPath: (data: any) => data._isGroup ? [data.category] : [data.category, data.id],
    treeData: true,
    autoGroupColumnDef: {
      headerName: 'CATEGORY',
      minWidth: 200,
      cellRenderer: 'agGroupCellRenderer',
      cellRendererParams: {
        suppressCount: true,
        innerRenderer: GroupCellRenderer
      }
    },
    defaultColDef: {
      sortable: true,
      filter: true,
      resizable: true,
      cellClass: 'flex items-center',
      autoHeight: false
    },
    rowHeight: 32,
    headerHeight: 40,
    suppressRowClickSelection: true,
    rowSelection: 'multiple',
    suppressCellFocus: true,
    className: 'ag-theme-quartz'
  }), [columnDefs, hierarchicalData, gridContext]);

  const onGridReady = useCallback((params: GridReadyEvent) => {
    setGridApi(params.api);
    params.api.sizeColumnsToFit();
  }, []);

  return (
    <div className="w-full h-full">
      <div 
        className="ag-theme-quartz" 
        style={{ 
          height: '600px', 
          width: '100%',
          '--ag-header-background-color': '#1e293b',
          '--ag-header-foreground-color': '#ffffff',
          '--ag-header-height': '48px',
          '--ag-row-height': '52px',
          '--ag-border-color': '#334155',
          '--ag-row-hover-color': '#f1f5f9',
          '--ag-selected-row-background-color': '#e2e8f0',
          '--ag-odd-row-background-color': '#f8fafc',
          '--ag-font-size': '14px',
          '--ag-font-family': '"Inter", "system-ui", sans-serif'
        } as any}
      >
        <AgGridReact
          {...gridOptions}
          onGridReady={onGridReady}
          loading={isLoading}
        />
      </div>
    </div>
  );
}