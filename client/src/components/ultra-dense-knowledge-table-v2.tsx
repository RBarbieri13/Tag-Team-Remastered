import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { KnowledgeItem } from '@shared/schema';
import { 
  ChevronRight, ChevronDown, Star, Copy, Link as LinkIcon, 
  Paperclip, MessageSquare, Calendar, Building, User,
  FileText, Video, Wrench, Code, Mic, BookOpen, Hash,
  Brain, Package, ShoppingCart, Folder
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';


interface UltraDenseKnowledgeTableV2Props {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onViewRelations: (item: KnowledgeItem) => void;
  onUpdateRating: (id: number, rating: number) => void;
  onUpdateNotes: (id: number, notes: string) => void;
  selectedCategory?: string;
}

// Type icons mapping
const TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'Article': FileText,
  'Video': Video,
  'Tool': Wrench,
  'Code': Code,
  'Podcast': Mic,
  'Tutorial': BookOpen,
  'default': Hash
};

// Column configuration
interface ColumnConfig {
  id: string;
  name: string;
  width: number;
  minWidth: number;
  fixed?: boolean;
  group?: string;
}

const COLUMN_CONFIGS: ColumnConfig[] = [
  { id: 'selector', name: '', width: 24, minWidth: 24, fixed: true },
  { id: 'id', name: 'ID', width: 45, minWidth: 40, fixed: true },
  { id: 'name', name: 'Name', width: 220, minWidth: 150, fixed: true },
  { id: 'type', name: 'Type', width: 90, minWidth: 70, fixed: true },
  // Content Group
  { id: 'shortSummary', name: 'Summary', width: 200, minWidth: 120, group: 'content' },
  { id: 'tags', name: 'Tags', width: 120, minWidth: 80, group: 'content' },
  { id: 'topicCategory', name: 'Category', width: 100, minWidth: 80, group: 'content' },
  // Hierarchy Group
  { id: 'parentNodes', name: 'Hierarchy', width: 150, minWidth: 100, group: 'hierarchy' },
  { id: 'relatedTopics', name: 'Related', width: 150, minWidth: 100, group: 'hierarchy' },
  // Source Group
  { id: 'sourceUrl', name: 'Source', width: 140, minWidth: 100, group: 'source' },
  { id: 'creator', name: 'Author', width: 120, minWidth: 80, group: 'source' },
  { id: 'organization', name: 'Org', width: 120, minWidth: 80, group: 'source' },
  // Connections Group
  { id: 'linkedTools', name: 'Linked Tools', width: 200, minWidth: 120, group: 'connections' },
  // Functionality Group
  { id: 'functionality', name: 'Functionality', width: 180, minWidth: 120, group: 'functionality' },
  // User Data Group
  { id: 'notes', name: 'Notes', width: 180, minWidth: 120, group: 'userData' },
  { id: 'ratingFavorite', name: 'Rate/Fav', width: 60, minWidth: 60, group: 'userData' },
  { id: 'attachments', name: 'Files', width: 80, minWidth: 60, group: 'userData' },
  // Meta Group
  { id: 'dateAdded', name: 'Added', width: 100, minWidth: 80, group: 'meta' }
];

export function UltraDenseKnowledgeTableV2({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  onViewRelations,
  onUpdateRating,
  onUpdateNotes,
  selectedCategory
}: UltraDenseKnowledgeTableV2Props) {
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [isResizing, setIsResizing] = useState<string | null>(null);
  const [expandedNotes, setExpandedNotes] = useState<Set<number>>(new Set());
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Load saved column widths
  useEffect(() => {
    const savedWidths = localStorage.getItem('knowledgeTableV2Widths');
    if (savedWidths) {
      setColumnWidths(JSON.parse(savedWidths));
    } else {
      // Initialize with default widths
      const defaultWidths: Record<string, number> = {};
      COLUMN_CONFIGS.forEach(col => {
        defaultWidths[col.id] = col.width;
      });
      setColumnWidths(defaultWidths);
    }
  }, []);
  
  // Save column widths when they change
  useEffect(() => {
    if (!isResizing && Object.keys(columnWidths).length > 0) {
      localStorage.setItem('knowledgeTableV2Widths', JSON.stringify(columnWidths));
    }
  }, [columnWidths, isResizing]);
  
  // Column resize handlers
  const handleMouseDown = useCallback((columnId: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(columnId);
  }, []);
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing || !containerRef.current) return;
    
    const containerRect = containerRef.current.getBoundingClientRect();
    const relativeX = e.clientX - containerRect.left;
    
    // Calculate cumulative width up to the resizing column
    let cumulativeWidth = 0;
    for (const col of COLUMN_CONFIGS) {
      if (col.id === isResizing) {
        const newWidth = Math.max(col.minWidth, relativeX - cumulativeWidth);
        setColumnWidths(prev => ({ ...prev, [col.id]: newWidth }));
        break;
      }
      cumulativeWidth += columnWidths[col.id] || col.width;
    }
  }, [isResizing, columnWidths]);
  
  const handleMouseUp = useCallback(() => {
    setIsResizing(null);
  }, []);
  
  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);
  
  // Generate grid template columns
  const gridTemplateColumns = useMemo(() => {
    return COLUMN_CONFIGS.map(col => `${columnWidths[col.id] || col.width}px`).join(' ');
  }, [columnWidths]);
  
  // Toggle selection
  const toggleSelection = (itemId: number) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };
  
  const toggleSelectAll = () => {
    if (selectedItems.size === items.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(items.map(item => item.id)));
    }
  };
  
  // Cell renderers
  const renderSelectorCell = (item: KnowledgeItem) => (
    <div className="h-6 flex items-center justify-center">
      <Checkbox
        checked={selectedItems.has(item.id)}
        onCheckedChange={() => toggleSelection(item.id)}
        className="h-3 w-3"
      />
    </div>
  );
  
  const renderIdCell = (item: KnowledgeItem) => (
    <div className="h-6 flex items-center justify-end px-1 text-[10px] text-gray-400">
      #{item.id}
    </div>
  );
  
  const renderNameCell = (item: KnowledgeItem) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="h-6 flex items-center px-1 group">
            <span className="font-semibold text-[12px] truncate flex-1">
              {item.name || <span className="text-gray-400 italic">Untitled</span>}
            </span>
            <Copy 
              className="w-3 h-3 opacity-0 group-hover:opacity-50 ml-1 cursor-pointer flex-shrink-0" 
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard.writeText(item.name || '');
              }}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>{item.name}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
  
  const renderTypeCell = (item: KnowledgeItem) => {
    const Icon = TYPE_ICONS[item.type || 'default'] || TYPE_ICONS.default;
    return (
      <div className="h-6 flex items-center gap-1 px-1">
        <Icon className="w-3 h-3" />
        <span className="text-[11px] truncate">{item.type || 'Unknown'}</span>
      </div>
    );
  };
  
  const renderSummaryCell = (item: KnowledgeItem) => {
    const summary = item.description || '';
    const preview = summary.substring(0, 80) + (summary.length > 80 ? '...' : '');
    
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="h-6 flex items-center px-1 text-[11px] text-gray-700">
              <span className="truncate">
                {preview || <span className="text-gray-400">No description</span>}
              </span>
            </div>
          </TooltipTrigger>
          {summary && (
            <TooltipContent className="max-w-sm">
              <p>{summary}</p>
            </TooltipContent>
          )}
        </Tooltip>
      </TooltipProvider>
    );
  };
  
  const renderTagsCell = (item: KnowledgeItem) => {
    const tags = item.tags || [];
    return (
      <div className="h-6 flex items-center gap-1 px-1 overflow-hidden">
        {tags.slice(0, 3).map((tag, i) => (
          <span 
            key={i} 
            className="px-1.5 py-0 text-[9px] bg-blue-100 text-blue-700 rounded-full whitespace-nowrap"
          >
            {tag}
          </span>
        ))}
        {tags.length > 3 && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <span className="text-[10px] text-gray-500">
                  +{tags.length - 3}
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p>{tags.slice(3).join(', ')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
    );
  };
  
  const renderCategoryCell = (item: KnowledgeItem) => (
    <div className="h-6 flex items-center px-1 text-[11px]">
      <span className="truncate">
        {item.category} {item.subCategory && `> ${item.subCategory}`}
      </span>
    </div>
  );
  
  const renderParentNodesCell = (item: KnowledgeItem) => (
    <div className="h-6 flex items-center px-1 text-[10px]">
      <span className="text-gray-400 mr-1">┗━</span>
      <span className="truncate text-gray-600">
        {item.category || 'Root'}
      </span>
    </div>
  );
  
  const renderRelatedTopicsCell = (item: KnowledgeItem) => {
    const related = (item.relatedTopics as string[]) || [];
    return (
      <div className="h-6 flex items-center gap-1 px-1">
        {related.slice(0, 2).map((topic, i) => (
          <span 
            key={i}
            className="px-1.5 py-0 text-[9px] bg-purple-100 text-purple-700 rounded-full whitespace-nowrap"
          >
            {topic}
          </span>
        ))}
        {related.length > 2 && (
          <span className="text-[10px] text-gray-500">+{related.length - 2}</span>
        )}
      </div>
    );
  };
  
  const renderSourceUrlCell = (item: KnowledgeItem) => {
    if (!item.url) {
      return <div className="h-6 flex items-center px-1 text-[10px] text-gray-400">No source</div>;
    }
    
    try {
      const domain = new URL(item.url).hostname.replace('www.', '');
      const favicon = `https://www.google.com/s2/favicons?domain=${domain}&sz=16`;
      
      return (
        <div className="h-6 flex items-center gap-1 px-1">
          <img src={favicon} className="w-3 h-3" alt="" />
          <a 
            href={item.url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-[11px] text-blue-600 hover:underline truncate"
          >
            {domain}
          </a>
        </div>
      );
    } catch {
      return <div className="h-6 flex items-center px-1 text-[10px] text-gray-400">Invalid URL</div>;
    }
  };
  
  const renderCreatorCell = (item: KnowledgeItem) => (
    <div className="h-6 flex items-center gap-1 px-1">
      <User className="w-3 h-3 text-gray-400" />
      <span className="text-[11px] truncate">{(item as any).creator || 'Unknown'}</span>
    </div>
  );
  
  const renderOrganizationCell = (item: KnowledgeItem) => (
    <div className="h-6 flex items-center gap-1 px-1">
      {item.company ? (
        <>
          <Building className="w-3 h-3 text-gray-400" />
          <span className="text-[11px] truncate">{item.company}</span>
        </>
      ) : (
        <span className="text-[10px] text-gray-400">Individual</span>
      )}
    </div>
  );
  
  const renderLinkedToolsCell = (item: KnowledgeItem) => {
    const tools = (item.linkedTools as string[]) || [];
    return (
      <div className="h-6 flex items-center gap-1 px-1">
        {tools.slice(0, 3).map((tool, i) => (
          <span 
            key={i}
            className="px-1.5 py-0 text-[9px] bg-green-100 text-green-700 rounded-full whitespace-nowrap"
          >
            {tool}
          </span>
        ))}
        {tools.length > 3 && (
          <span className="text-[10px] text-gray-500">+{tools.length - 3}</span>
        )}
      </div>
    );
  };
  
  const renderFunctionalityCell = (item: KnowledgeItem) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="h-6 flex items-center px-1 text-[11px] text-gray-600">
            <span className="truncate">
              {(item as any).functionality || <span className="text-gray-400">No functionality defined</span>}
            </span>
          </div>
        </TooltipTrigger>
        {(item as any).functionality && (
          <TooltipContent className="max-w-sm">
            <p>{(item as any).functionality}</p>
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
  
  const renderNotesCell = (item: KnowledgeItem) => {
    const hasNotes = item.notes && item.notes.length > 0;
    const isExpanded = expandedNotes.has(item.id);
    
    return (
      <div className="h-6 flex items-center gap-1 px-1">
        {hasNotes && <MessageSquare className="w-3 h-3 text-gray-400" />}
        <span 
          className="text-[11px] truncate cursor-pointer hover:text-blue-600"
          onClick={() => {
            if (hasNotes) {
              setExpandedNotes(prev => {
                const newSet = new Set(prev);
                if (newSet.has(item.id)) {
                  newSet.delete(item.id);
                } else {
                  newSet.add(item.id);
                }
                return newSet;
              });
            }
          }}
        >
          {hasNotes 
            ? item.notes?.substring(0, 50) + '...'
            : <span className="text-gray-400">Add note</span>
          }
        </span>
      </div>
    );
  };
  
  const renderRatingFavoriteCell = (item: KnowledgeItem) => (
    <div className="h-6 flex items-center justify-between px-1">
      <div className="flex">
        {[1,2,3,4,5].map(star => (
          <button 
            key={star}
            className={cn(
              "text-[12px]",
              star <= (item.rating || 0) ? "text-yellow-500" : "text-gray-300"
            )}
            onClick={(e) => {
              e.stopPropagation();
              onUpdateRating(item.id, star);
            }}
          >
            ★
          </button>
        ))}
      </div>
      <button 
        className={cn(
          "text-[14px] ml-2",
          item.favorite ? "text-red-500" : "text-gray-300"
        )}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(item.id, !item.favorite);
        }}
      >
        ♥
      </button>
    </div>
  );
  
  const renderAttachmentsCell = (item: KnowledgeItem) => {
    const attachmentCount = ((item as any).attachments as any[])?.length || 0;
    return (
      <div className="h-6 flex items-center gap-1 px-1">
        {attachmentCount > 0 && (
          <>
            <Paperclip className="w-3 h-3 text-gray-400" />
            <span className="text-[11px]">{attachmentCount} files</span>
          </>
        )}
      </div>
    );
  };
  
  const renderDateAddedCell = (item: KnowledgeItem) => {
    const formatDate = (dateString: string) => {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - date.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) return 'Today';
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays} days ago`;
      if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
      if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
      return date.toLocaleDateString();
    };
    
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="h-6 flex items-center px-1 text-[11px] text-gray-500">
              {item.dateAdded ? formatDate(item.dateAdded) : 'Unknown'}
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>{item.dateAdded ? new Date(item.dateAdded).toLocaleString() : 'Unknown date'}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };
  
  // Cell renderer mapping
  const cellRenderers: Record<string, (item: KnowledgeItem) => React.ReactNode> = {
    selector: renderSelectorCell,
    id: renderIdCell,
    name: renderNameCell,
    type: renderTypeCell,
    shortSummary: renderSummaryCell,
    tags: renderTagsCell,
    topicCategory: renderCategoryCell,
    parentNodes: renderParentNodesCell,
    relatedTopics: renderRelatedTopicsCell,
    sourceUrl: renderSourceUrlCell,
    creator: renderCreatorCell,
    organization: renderOrganizationCell,
    linkedTools: renderLinkedToolsCell,
    functionality: renderFunctionalityCell,
    notes: renderNotesCell,
    ratingFavorite: renderRatingFavoriteCell,
    attachments: renderAttachmentsCell,
    dateAdded: renderDateAddedCell
  };
  
  return (
    <div className="flex flex-col h-full bg-[#f5f7fa]" ref={containerRef}>
      {/* Header */}
      <div 
        className="grid items-center h-8 px-2 bg-white border-b border-[#ebecef] text-xs font-semibold sticky top-0 z-10"
        style={{ gridTemplateColumns }}
      >
        {COLUMN_CONFIGS.map((col, idx) => (
          <div key={col.id} className="relative h-full flex items-center">
            {col.id === 'selector' ? (
              <div className="flex items-center justify-center w-full">
                <Checkbox
                  checked={selectedItems.size === items.length && items.length > 0}
                  onCheckedChange={toggleSelectAll}
                  className="h-3 w-3"
                />
              </div>
            ) : (
              <>
                <span className={cn(
                  "truncate",
                  col.id === 'id' && "text-right w-full",
                  ['ratingFavorite', 'attachments'].includes(col.id) && "text-center w-full"
                )}>
                  {col.name}
                </span>
                {idx < COLUMN_CONFIGS.length - 1 && (
                  <div 
                    className="absolute right-0 top-0 h-full w-1 hover:bg-blue-500 cursor-col-resize z-20" 
                    onMouseDown={handleMouseDown(col.id)}
                  />
                )}
              </>
            )}
          </div>
        ))}
      </div>
      
      {/* Data rows */}
      <div className="flex-1 overflow-auto">
        {items.map((item) => (
          <div 
            key={item.id}
            className={cn(
              "grid items-center h-6 px-2 text-xs border-b border-[#ebecef] hover:bg-[#f5f7fa] cursor-pointer",
              hoveredRow === item.id && "bg-[#e4f1ff]",
              selectedItems.has(item.id) && "bg-[#d4e9ff]"
            )}
            style={{ gridTemplateColumns }}
            onMouseEnter={() => setHoveredRow(item.id)}
            onMouseLeave={() => setHoveredRow(null)}
            onClick={() => onEdit(item)}
          >
            {COLUMN_CONFIGS.map(col => (
              <div key={col.id} className="overflow-hidden">
                {cellRenderers[col.id](item)}
              </div>
            ))}
          </div>
        ))}
      </div>
      
      {/* Status bar */}
      <div className="h-6 px-4 flex items-center justify-between bg-white border-t border-[#ebecef] text-xs text-[#4b5563]">
        <span>
          {selectedItems.size > 0 
            ? `${selectedItems.size} selected of ${items.length} items`
            : `${items.length} items`
          }
        </span>
        <span>{selectedCategory || 'All Categories'}</span>
      </div>
    </div>
  );
}

export default React.memo(UltraDenseKnowledgeTableV2);