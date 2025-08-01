import React, { useRef, useEffect, useState, useCallback } from 'react';
import { TabulatorFull as Tabulator } from 'tabulator-tables';
import 'tabulator-tables/dist/css/tabulator.min.css';
import { KnowledgeItem } from '@shared/schema';
import { Star, ExternalLink, Edit, Trash2, FileText, Video, Wrench, Code, Mic, BookOpen, Hash, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TabulatorKnowledgeGridProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onViewRelations: (item: KnowledgeItem) => void;
  onUpdateRating: (id: number, rating: number) => void;
  onUpdateNotes: (id: number, notes: string) => void;
  selectedCategory?: string;
}

// Type icons mapping for display
const TYPE_ICONS: Record<string, string> = {
  'Article': '📄',
  'Video': '🎥',
  'Tool': '🔧',
  'Code': '💻',
  'Podcast': '🎧',
  'Tutorial': '📚',
  'Website': '🌐',
  'Documentation': '📋',
  'Research': '🔬',
  'default': '📌'
};

export function TabulatorKnowledgeGrid({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  onViewRelations,
  onUpdateRating,
  onUpdateNotes,
  selectedCategory
}: TabulatorKnowledgeGridProps) {
  const tableRef = useRef<HTMLDivElement>(null);
  const tabulatorRef = useRef<Tabulator | null>(null);
  const [tableData, setTableData] = useState<any[]>([]);

  // Convert items to Tabulator-compatible format
  useEffect(() => {
    const formattedData = items.map(item => ({
      id: item.id,
      name: item.name || 'Untitled',
      type: item.type || 'Website',
      category: item.category || 'Uncategorized',
      subCategory: item.subCategory || '',
      tags: Array.isArray(item.tags) ? item.tags.join(', ') : (item.tags || ''),
      summary: item.summary || item.description || '',
      company: item.company || '',
      creator: item.creator || '',
      url: item.url,
      dateAdded: item.dateAdded ? new Date(item.dateAdded).toLocaleDateString() : '',
      rating: item.rating || 0,
      favorite: item.favorite || false,
      notes: item.notes || '',
      functionality: item.functionality || '',
      status: item.status || 'Active',
      linkedTools: Array.isArray(item.linkedTools) ? item.linkedTools.join(', ') : (item.linkedTools || ''),
      parentNodes: Array.isArray(item.parentNodes) ? item.parentNodes.join(' > ') : (item.parentNodes || ''),
      relatedTopics: Array.isArray(item.relatedTopics) ? item.relatedTopics.join(', ') : (item.relatedTopics || ''),
      attachments: Array.isArray(item.attachments) ? item.attachments.length : 0,
      rawItem: item // Keep reference to original item for callbacks
    }));
    setTableData(formattedData);
  }, [items]);

  // Initialize Tabulator
  useEffect(() => {
    if (tableRef.current && tableData.length > 0) {
      // Destroy existing table if it exists
      if (tabulatorRef.current) {
        tabulatorRef.current.destroy();
      }

      // Create new Tabulator instance with comprehensive configuration
      tabulatorRef.current = new Tabulator(tableRef.current, {
        data: tableData,
        height: 'calc(100vh - 200px)',
        layout: 'fitDataStretch',
        placeholder: 'No Data Available',
        
        // Virtual DOM for performance with large datasets
        virtualDom: true,
        virtualDomBuffer: 100,
        
        // Pagination
        pagination: true,
        paginationMode: 'local',
        paginationSize: 50,
        paginationSizeSelector: [25, 50, 100, 200, 500],
        paginationCounter: 'rows',
        
        // Row selection
        selectable: true,
        selectableCheck: () => true,
        selectableRangeMode: 'click',
        
        // Sorting and filtering
        headerFilterPlaceholder: 'Filter...',
        headerSort: true,
        sortOrderReverse: true,
        
        // Grouping
        groupBy: selectedCategory ? 'category' : undefined,
        groupStartOpen: true,
        groupHeader: (value: string, count: number) => `${value} <span style='color:#d00; margin-left:10px;'>(${count} items)</span>`,
        
        // Row height and styling
        rowHeight: 28,
        cssClass: 'knowledge-grid-table',
        
        // Data tree (hierarchical support)
        dataTree: false,
        dataTreeStartExpanded: true,
        
        // Export functionality
        downloadConfig: {
          columnGroups: false,
          rowGroups: false,
          columnCalcs: false
        },
        
        // Responsive design
        responsiveLayout: 'collapse',
        responsiveLayoutCollapseStartOpen: false,
        
        // Print functionality
        printAsHtml: true,
        printStyled: true,
        
        // Column definitions with full Tabulator features
        columns: [
          // Row selector
          {
            title: '',
            field: 'selector',
            formatter: 'rowSelection',
            titleFormatter: 'rowSelection',
            width: 40,
            hozAlign: 'center',
            headerSort: false,
            download: false,
            frozen: true
          },
          
          // ID column
          {
            title: 'ID',
            field: 'id',
            width: 60,
            sorter: 'number',
            headerFilter: 'number',
            headerFilterPlaceholder: 'ID...',
            frozen: true,
            hozAlign: 'center'
          },
          
          // Name column with custom formatter
          {
            title: 'Name',
            field: 'name',
            width: 250,
            sorter: 'string',
            headerFilter: 'input',
            headerFilterPlaceholder: 'Search names...',
            formatter: (cell: any) => {
              const value = cell.getValue();
              const data = cell.getRow().getData();
              const icon = TYPE_ICONS[data.type] || TYPE_ICONS.default;
              return `${icon} ${value}`;
            },
            frozen: true,
            cellClick: (e: any, cell: any) => {
              const data = cell.getRow().getData();
              if (data.url) {
                window.open(data.url, '_blank');
              }
            }
          },
          
          // Type column with icon
          {
            title: 'Type',
            field: 'type',
            width: 100,
            sorter: 'string',
            headerFilter: 'list',
            headerFilterParams: {
              values: ['Article', 'Video', 'Tool', 'Code', 'Podcast', 'Tutorial', 'Website', 'Documentation']
            },
            formatter: (cell: any) => {
              const value = cell.getValue();
              const icon = TYPE_ICONS[value] || TYPE_ICONS.default;
              return `${icon} ${value}`;
            }
          },
          
          // Category with grouping support
          {
            title: 'Category',
            field: 'category',
            width: 120,
            sorter: 'string',
            headerFilter: 'list',
            headerFilterParams: {
              values: ['AI Tools', 'SaaS', 'Development', 'E-commerce', 'Education', 'Marketing']
            }
          },
          
          // Sub-category
          {
            title: 'Sub-Category',
            field: 'subCategory',
            width: 120,
            sorter: 'string',
            headerFilter: 'input'
          },
          
          // Tags with advanced filtering
          {
            title: 'Tags',
            field: 'tags',
            width: 200,
            sorter: 'string',
            headerFilter: 'input',
            headerFilterPlaceholder: 'Filter tags...',
            formatter: (cell: any) => {
              const tags = cell.getValue();
              if (!tags) return '';
              return tags.split(', ').map((tag: string) => 
                `<span class="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full mr-1 mb-1">${tag.trim()}</span>`
              ).join('');
            }
          },
          
          // Summary with tooltip
          {
            title: 'Summary',
            field: 'summary',
            width: 300,
            sorter: 'string',
            headerFilter: 'input',
            formatter: 'textarea',
            tooltip: true
          },
          
          // Company/Organization
          {
            title: 'Company',
            field: 'company',
            width: 130,
            sorter: 'string',
            headerFilter: 'input'
          },
          
          // Creator/Author
          {
            title: 'Creator',
            field: 'creator',
            width: 130,
            sorter: 'string',
            headerFilter: 'input'
          },
          
          // Functionality
          {
            title: 'Functionality',
            field: 'functionality',
            width: 250,
            sorter: 'string',
            headerFilter: 'input',
            formatter: 'textarea',
            tooltip: true
          },
          
          // Rating with star display
          {
            title: 'Rating',
            field: 'rating',
            width: 120,
            sorter: 'number',
            headerFilter: 'number',
            hozAlign: 'center',
            formatter: (cell: any) => {
              const rating = cell.getValue() || 0;
              return '★'.repeat(rating) + '☆'.repeat(5 - rating);
            },
            cellClick: (e: any, cell: any) => {
              const currentRating = cell.getValue() || 0;
              const newRating = currentRating >= 5 ? 0 : currentRating + 1;
              const data = cell.getRow().getData();
              onUpdateRating(data.id, newRating);
              cell.setValue(newRating);
            }
          },
          
          // Favorite toggle
          {
            title: '♥',
            field: 'favorite',
            width: 50,
            hozAlign: 'center',
            formatter: (cell: any) => {
              return cell.getValue() ? '❤️' : '🤍';
            },
            cellClick: (e: any, cell: any) => {
              const current = cell.getValue();
              const data = cell.getRow().getData();
              onToggleFavorite(data.id, !current);
              cell.setValue(!current);
            }
          },
          
          // Hierarchy Path
          {
            title: 'Hierarchy',
            field: 'parentNodes',
            width: 200,
            sorter: 'string',
            headerFilter: 'input',
            formatter: 'textarea'
          },
          
          // Related Topics
          {
            title: 'Related Topics',
            field: 'relatedTopics',
            width: 180,
            sorter: 'string',
            headerFilter: 'input'
          },
          
          // Linked Tools
          {
            title: 'Linked Tools',
            field: 'linkedTools',
            width: 200,
            sorter: 'string',
            headerFilter: 'input'
          },
          
          // Notes (editable)
          {
            title: 'Notes',
            field: 'notes',
            width: 250,
            editor: 'textarea',
            formatter: 'textarea',
            cellEdited: (cell: any) => {
              const data = cell.getRow().getData();
              onUpdateNotes(data.id, cell.getValue());
            }
          },
          
          // Attachments count
          {
            title: 'Files',
            field: 'attachments',
            width: 80,
            sorter: 'number',
            hozAlign: 'center',
            formatter: (cell: any) => {
              const count = cell.getValue() || 0;
              return count > 0 ? `📎 ${count}` : '';
            }
          },
          
          // Date Added
          {
            title: 'Date Added',
            field: 'dateAdded',
            width: 120,
            sorter: 'date',
            headerFilter: 'input'
          },
          
          // Status
          {
            title: 'Status',
            field: 'status',
            width: 100,
            sorter: 'string',
            headerFilter: 'list',
            headerFilterParams: {
              values: ['Active', 'Archived', 'Pending', 'Deprecated']
            },
            formatter: (cell: any) => {
              const status = cell.getValue();
              const colors: Record<string, string> = {
                'Active': 'bg-green-100 text-green-800',
                'Archived': 'bg-gray-100 text-gray-800',
                'Pending': 'bg-yellow-100 text-yellow-800',
                'Deprecated': 'bg-red-100 text-red-800'
              };
              const colorClass = colors[status] || 'bg-gray-100 text-gray-800';
              return `<span class="px-2 py-1 rounded-full text-xs ${colorClass}">${status}</span>`;
            }
          },
          
          // Actions column
          {
            title: 'Actions',
            field: 'actions',
            width: 120,
            headerSort: false,
            download: false,
            formatter: () => {
              return `
                <div class="flex gap-1 justify-center">
                  <button class="action-btn edit-btn" title="Edit">✏️</button>
                  <button class="action-btn view-btn" title="View Relations">👁️</button>
                  <button class="action-btn delete-btn" title="Delete">🗑️</button>
                </div>
              `;
            },
            cellClick: (e: any, cell: any) => {
              const target = e.target as HTMLElement;
              const data = cell.getRow().getData();
              
              if (target.classList.contains('edit-btn')) {
                onEdit(data.rawItem);
              } else if (target.classList.contains('view-btn')) {
                onViewRelations(data.rawItem);
              } else if (target.classList.contains('delete-btn')) {
                if (confirm('Are you sure you want to delete this item?')) {
                  onDelete(data.id);
                }
              }
            }
          }
        ],
        
        // Event handlers
        rowSelectionChanged: (data: any, rows: any) => {
          console.log('Selected rows:', rows.length);
        },
        
        tableBuilt: () => {
          console.log('Tabulator table built successfully');
        }
      });
    }

    // Cleanup on unmount
    return () => {
      if (tabulatorRef.current) {
        tabulatorRef.current.destroy();
        tabulatorRef.current = null;
      }
    };
  }, [tableData, selectedCategory]);

  // Export functions
  const downloadCSV = useCallback(() => {
    tabulatorRef.current?.download('csv', 'knowledge-items.csv');
  }, []);

  const downloadJSON = useCallback(() => {
    tabulatorRef.current?.download('json', 'knowledge-items.json');
  }, []);

  const downloadPDF = useCallback(() => {
    tabulatorRef.current?.download('pdf', 'knowledge-items.pdf', {
      orientation: 'landscape',
      title: 'Knowledge Items Report'
    });
  }, []);

  const printTable = useCallback(() => {
    tabulatorRef.current?.print();
  }, []);

  return (
    <div className="w-full h-full flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-3 bg-gray-50 border-b">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">
            {items.length} items
            {selectedCategory && ` in ${selectedCategory}`}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={downloadCSV}
            className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            CSV
          </button>
          <button
            onClick={downloadJSON}
            className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
          >
            JSON
          </button>
          <button
            onClick={downloadPDF}
            className="px-3 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
          >
            PDF
          </button>
          <button
            onClick={printTable}
            className="px-3 py-1 text-xs bg-gray-500 text-white rounded hover:bg-gray-600"
          >
            Print
          </button>
        </div>
      </div>

      {/* Tabulator Table Container */}
      <div 
        ref={tableRef} 
        className="flex-1 w-full knowledge-grid-container"
      />

      {/* Inline CSS for styling */}
      <style dangerouslySetInnerHTML={{
        __html: `
          .knowledge-grid-container {
            height: calc(100% - 60px);
          }
          
          .knowledge-grid-table .tabulator-header {
            background: #f8fafc;
            border-bottom: 2px solid #e2e8f0;
          }
          
          .knowledge-grid-table .tabulator-row {
            border-bottom: 1px solid #f1f5f9;
          }
          
          .knowledge-grid-table .tabulator-row:hover {
            background-color: #f8fafc;
          }
          
          .knowledge-grid-table .tabulator-row.tabulator-selected {
            background-color: #dbeafe;
          }
          
          .action-btn {
            background: none;
            border: none;
            padding: 2px 4px;
            cursor: pointer;
            border-radius: 3px;
          }
          
          .action-btn:hover {
            background-color: #e5e7eb;
          }
          
          .tabulator-pagination {
            padding: 8px;
            background: #f9fafb;
          }
          
          .tabulator-header-filter input {
            font-size: 11px;
            padding: 2px 4px;
          }
        `
      }} />

    </div>
  );
}