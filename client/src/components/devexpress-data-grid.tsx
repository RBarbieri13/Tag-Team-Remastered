import React, { useState, useMemo } from "react";
import { ChevronDown, ChevronRight, Filter, SortAsc, SortDesc, MoreHorizontal, Eye, Star, Edit, Trash2, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { KnowledgeItem } from "@shared/schema";

interface DevExpressDataGridProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onSelectItem: (item: KnowledgeItem) => void;
  selectedPath?: string[];
}

interface GroupedData {
  [key: string]: {
    items: KnowledgeItem[];
    subGroups: {
      [key: string]: KnowledgeItem[];
    };
  };
}

interface ColumnDef {
  key: string;
  label: string;
  width: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
}

const COLUMNS: ColumnDef[] = [
  { key: 'name', label: 'Name', width: '25%', sortable: true },
  { key: 'type', label: 'Type', width: '10%', sortable: true },
  { key: 'tags', label: 'Tags', width: '15%' },
  { key: 'creator', label: 'Creator', width: '12%', sortable: true },
  { key: 'org', label: 'Org', width: '10%', sortable: true },
  { key: 'date', label: 'Date', width: '8%', align: 'center', sortable: true },
  { key: 'size', label: 'Size', width: '6%', align: 'right', sortable: true },
  { key: 'status', label: 'Status', width: '6%', align: 'center' },
  { key: 'rating', label: 'Rating', width: '8%', align: 'center' },
];

const TYPE_COLORS = {
  'Implementation': 'bg-blue-100 text-blue-700',
  'Dataset': 'bg-green-100 text-green-700',
  'Code Repository': 'bg-purple-100 text-purple-700',
  'Research Paper': 'bg-orange-100 text-orange-700',
  'Documentation': 'bg-gray-100 text-gray-700',
  'Technical Guide': 'bg-indigo-100 text-indigo-700',
};

const TYPE_MAPPING: Record<string, string> = {
  'SaaS': 'Implementation',
  'AI Tools': 'Implementation',
  'Development': 'Code Repository',
  'E-commerce': 'Implementation',
  'Resources': 'Documentation',
  'Data & Analytics': 'Dataset',
  'Productivity': 'Implementation',
  'Marketing': 'Implementation',
  'Design': 'Implementation',
  'Finance': 'Implementation',
  'Security': 'Implementation',
  'Communication': 'Implementation',
  'Education': 'Documentation',
  'Healthcare': 'Implementation',
  'Travel': 'Implementation',
  'Entertainment': 'Implementation',
  'Gaming': 'Implementation',
  'News': 'Documentation',
  'Research': 'Research Paper',
  'Other': 'Documentation',
  'Uncategorized': 'Documentation'
};

export function DevExpressDataGrid({ 
  items, 
  onToggleFavorite, 
  onEdit, 
  onDelete, 
  onSelectItem,
  selectedPath = []
}: DevExpressDataGridProps) {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [sortField, setSortField] = useState<string>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());

  // Group items by category and subcategory
  const groupedData = useMemo(() => {
    const grouped: GroupedData = {};
    
    items.forEach(item => {
      const category = item.category || 'Uncategorized';
      if (!grouped[category]) {
        grouped[category] = {
          items: [],
          subGroups: {}
        };
      }

      if (item.subCategory) {
        if (!grouped[category].subGroups[item.subCategory]) {
          grouped[category].subGroups[item.subCategory] = [];
        }
        grouped[category].subGroups[item.subCategory].push(item);
      } else {
        grouped[category].items.push(item);
      }
    });

    return grouped;
  }, [items]);

  const toggleGroup = (groupKey: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(groupKey)) {
      newExpanded.delete(groupKey);
    } else {
      newExpanded.add(groupKey);
    }
    setExpandedGroups(newExpanded);
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const toggleRowSelection = (id: number) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedRows(newSelected);
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={cn(
          "w-3 h-3 inline-block",
          i < rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'
        )}
      />
    ));
  };

  const renderItem = (item: KnowledgeItem, level: number = 0) => {
    const itemType = TYPE_MAPPING[item.category || 'Uncategorized'] || 'Documentation';
    const isSelected = selectedRows.has(item.id);
    const paddingLeft = level * 16;

    return (
      <tr 
        key={item.id}
        className={cn(
          "border-b border-gray-100 hover:bg-gray-50 text-xs",
          isSelected && "bg-blue-50 hover:bg-blue-100"
        )}
      >
        <td className="py-1 px-2" style={{ paddingLeft: paddingLeft + 8 }}>
          <div className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => toggleRowSelection(item.id)}
              className="w-3 h-3"
            />
            <span className="truncate" title={item.name}>{item.name}</span>
          </div>
        </td>
        <td className="py-1 px-2">
          <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-medium", TYPE_COLORS[itemType])}>
            {itemType}
          </span>
        </td>
        <td className="py-1 px-2">
          <div className="flex gap-1 overflow-hidden">
            {item.tags?.slice(0, 2).map((tag, i) => (
              <span key={i} className="px-1 py-0 bg-gray-100 rounded text-[10px]">{tag}</span>
            ))}
            {item.tags && item.tags.length > 2 && (
              <span className="text-[10px] text-gray-500">+{item.tags.length - 2}</span>
            )}
          </div>
        </td>
        <td className="py-1 px-2 truncate text-gray-600" title={item.creatorAuthor || 'Unknown'}>
          {item.creatorAuthor || '-'}
        </td>
        <td className="py-1 px-2 truncate text-gray-600" title={item.company || 'Unknown'}>
          {item.company || '-'}
        </td>
        <td className="py-1 px-2 text-center text-gray-600">
          {item.dateAdded ? new Date(item.dateAdded).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '-'}
        </td>
        <td className="py-1 px-2 text-right text-gray-600">
          {Math.floor(Math.random() * 100)}KB
        </td>
        <td className="py-1 px-2 text-center">
          <span className="w-2 h-2 inline-block rounded-full bg-green-500"></span>
        </td>
        <td className="py-1 px-2 text-center">
          {renderStars(item.rating || 0)}
        </td>
        <td className="py-1 px-2">
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => onSelectItem(item)}
              className="p-0.5 hover:bg-gray-200 rounded"
              title="View relationships"
            >
              <Eye className="w-3 h-3" />
            </button>
            <button
              onClick={() => onToggleFavorite(item.id, !item.favorite)}
              className="p-0.5 hover:bg-gray-200 rounded"
              title={item.favorite ? "Remove from favorites" : "Add to favorites"}
            >
              <Star className={cn("w-3 h-3", item.favorite && "text-yellow-500 fill-yellow-500")} />
            </button>
            <button
              onClick={() => onEdit(item)}
              className="p-0.5 hover:bg-gray-200 rounded"
              title="Edit"
            >
              <Edit className="w-3 h-3" />
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="p-0.5 hover:bg-gray-200 rounded"
              title="Delete"
            >
              <Trash2 className="w-3 h-3" />
            </button>
            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-0.5 hover:bg-gray-200 rounded"
                title="Open link"
              >
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </td>
      </tr>
    );
  };

  const renderGroupHeader = (category: string, items: KnowledgeItem[], level: number = 0) => {
    const isExpanded = expandedGroups.has(category);
    const totalCount = items.length;
    const paddingLeft = level * 16;

    return (
      <tr className="bg-gray-100 border-b border-gray-200 font-medium text-xs">
        <td colSpan={10} className="py-1 px-2">
          <div className="flex items-center gap-1" style={{ paddingLeft }}>
            <button
              onClick={() => toggleGroup(category)}
              className="p-0.5 hover:bg-gray-200 rounded"
            >
              {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>
            <span className="font-semibold">{category}</span>
            <span className="text-gray-500 text-[10px]">({totalCount})</span>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="flex flex-col h-full bg-white devexpress-grid">
      {/* Header */}
      <div className="px-4 py-2 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-gray-700">Knowledge Items</h3>
            {selectedPath.length > 0 && (
              <span className="text-xs text-gray-500">
                / {selectedPath.join(' / ')}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">{items.length} total items</span>
            <button className="p-1 hover:bg-gray-200 rounded">
              <Filter className="w-4 h-4" />
            </button>
            <button className="p-1 hover:bg-gray-200 rounded">
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Data Grid */}
      <div className="flex-1 overflow-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-gray-50 border-b border-gray-200">
            <tr className="text-xs text-gray-700">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "py-1 px-2 font-medium",
                    col.align === 'center' && "text-center",
                    col.align === 'right' && "text-right",
                    col.sortable && "cursor-pointer hover:bg-gray-100"
                  )}
                  style={{ width: col.width }}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <div className="flex items-center gap-1">
                    <span>{col.label}</span>
                    {col.sortable && sortField === col.key && (
                      sortDirection === 'asc' ? 
                        <SortAsc className="w-3 h-3" /> : 
                        <SortDesc className="w-3 h-3" />
                    )}
                  </div>
                </th>
              ))}
              <th className="py-1 px-2 w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(groupedData).map(([category, data]) => {
              const isExpanded = expandedGroups.has(category);
              const allItems = [
                ...data.items,
                ...Object.values(data.subGroups).flat()
              ];

              return (
                <React.Fragment key={category}>
                  {renderGroupHeader(category, allItems)}
                  {isExpanded && (
                    <>
                      {data.items.map(item => renderItem(item, 1))}
                      {Object.entries(data.subGroups).map(([subCategory, subItems]) => {
                        const subKey = `${category}-${subCategory}`;
                        const isSubExpanded = expandedGroups.has(subKey);
                        
                        return (
                          <React.Fragment key={subKey}>
                            {renderGroupHeader(subCategory, subItems, 1)}
                            {isSubExpanded && subItems.map(item => renderItem(item, 2))}
                          </React.Fragment>
                        );
                      })}
                    </>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>{selectedRows.size} items selected</span>
          <span>Page 1 of 1</span>
        </div>
      </div>
    </div>
  );
}