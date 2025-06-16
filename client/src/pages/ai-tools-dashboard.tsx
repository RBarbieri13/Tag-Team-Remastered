import { useState, useMemo, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AgGridReact } from "ag-grid-react";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";
import { ColDef, GridApi } from "ag-grid-community";
import { 
  Search, 
  ExternalLink, 
  Heart, 
  Calendar, 
  Folder, 
  Tag, 
  Filter,
  TrendingUp,
  Sparkles
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface AiTool {
  id: number;
  originalId: string;
  title: string;
  note?: string;
  excerpt?: string;
  url: string;
  folder?: string;
  tags?: string[];
  created?: string;
  cover?: string;
  highlights?: string;
  favorite: boolean;
  dateImported: string;
}

interface AiToolsStats {
  total: number;
  folders: string[];
  tags: string[];
}

export default function AiToolsDashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const gridRef = useRef<AgGridReact>(null);
  const [gridApi, setGridApi] = useState<GridApi | null>(null);

  // Fetch AI tools data
  const { data: tools = [], isLoading } = useQuery<AiTool[]>({
    queryKey: ["/api/ai-tools", selectedFolder, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedFolder !== "all") params.append("folder", selectedFolder);
      if (searchQuery) params.append("search", searchQuery);
      
      const response = await fetch(`/api/ai-tools?${params}`);
      if (!response.ok) throw new Error("Failed to fetch AI tools");
      return response.json();
    },
  });

  // Fetch stats
  const { data: stats } = useQuery<AiToolsStats>({
    queryKey: ["/api/ai-tools/stats"],
    queryFn: async () => {
      const response = await fetch("/api/ai-tools/stats");
      if (!response.ok) throw new Error("Failed to fetch stats");
      return response.json();
    },
  });

  const onGridReady = useCallback((params: any) => {
    setGridApi(params.api);
  }, []);

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Unknown";
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch {
      return "Unknown";
    }
  };

  const getThumbnail = (tool: AiTool) => {
    if (tool.cover) return tool.cover;
    
    // Generate favicon URL from domain
    try {
      const domain = new URL(tool.url).hostname;
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=16`;
    } catch {
      return null;
    }
  };

  // AG Grid column definitions
  const columnDefs: ColDef[] = [
    {
      headerName: "",
      field: "favorite",
      width: 40,
      cellRenderer: (params: any) => {
        return params.value ? 
          `<div class="flex justify-center"><svg class="w-4 h-4 text-red-500 fill-current" viewBox="0 0 20 20"><path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/></svg></div>` : 
          "";
      },
      sortable: true,
      filter: true
    },
    {
      headerName: "",
      field: "cover",
      width: 40,
      cellRenderer: (params: any) => {
        const thumbnail = getThumbnail(params.data);
        return thumbnail ? 
          `<img src="${thumbnail}" alt="" class="w-4 h-4 rounded" style="width: 16px; height: 16px;" />` : 
          `<div class="w-4 h-4 bg-gray-200 rounded"></div>`;
      }
    },
    {
      headerName: "Title",
      field: "title",
      flex: 2,
      minWidth: 200,
      cellRenderer: (params: any) => {
        return `
          <div class="flex items-center gap-2 h-full">
            <a href="${params.data.url}" target="_blank" class="text-blue-600 hover:text-blue-800 font-medium line-clamp-1" title="${params.value}">
              ${params.value}
            </a>
          </div>
        `;
      },
      sortable: true,
      filter: true
    },
    {
      headerName: "Excerpt",
      field: "excerpt",
      flex: 2,
      minWidth: 200,
      cellRenderer: (params: any) => {
        return params.value ? 
          `<div class="text-gray-600 text-sm line-clamp-2" title="${params.value}">${params.value}</div>` : 
          `<span class="text-gray-400">No description</span>`;
      },
      sortable: true,
      filter: true
    },
    {
      headerName: "Folder",
      field: "folder",
      width: 120,
      cellRenderer: (params: any) => {
        return params.value ? 
          `<div class="flex items-center gap-1">
            <svg class="w-3 h-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/>
            </svg>
            <span class="text-sm">${params.value}</span>
          </div>` : 
          `<span class="text-gray-400">Unsorted</span>`;
      },
      sortable: true,
      filter: true
    },
    {
      headerName: "Tags",
      field: "tags",
      flex: 1,
      minWidth: 150,
      cellRenderer: (params: any) => {
        if (!params.value || params.value.length === 0) {
          return `<span class="text-gray-400">No tags</span>`;
        }
        
        const tags = params.value.slice(0, 3);
        const remaining = params.value.length - 3;
        
        let html = '<div class="flex flex-wrap gap-1">';
        tags.forEach((tag: string) => {
          html += `<span class="inline-block px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700 rounded">${tag}</span>`;
        });
        
        if (remaining > 0) {
          html += `<span class="inline-block px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded">+${remaining}</span>`;
        }
        
        html += '</div>';
        return html;
      },
      sortable: true,
      filter: true
    },
    {
      headerName: "Created",
      field: "created",
      width: 120,
      cellRenderer: (params: any) => {
        const date = formatDate(params.value);
        return `<div class="flex items-center gap-1 text-sm text-gray-600">
          <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/>
          </svg>
          ${date}
        </div>`;
      },
      sortable: true,
      filter: true,
      sort: 'desc'
    },
    {
      headerName: "Actions",
      field: "actions",
      width: 80,
      cellRenderer: (params: any) => {
        return `
          <div class="flex items-center justify-center gap-1">
            <button 
              onclick="window.open('${params.data.url}', '_blank')" 
              class="p-1 text-gray-400 hover:text-blue-600 transition-colors"
              title="Open link"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
              </svg>
            </button>
          </div>
        `;
      },
      sortable: false,
      filter: false
    }
  ];

  // Grid default column properties
  const defaultColDef = {
    resizable: true,
    sortable: true,
    filter: true,
  };

  // Apply search filter
  const onSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <TrendingUp className="w-8 h-8 text-indigo-600" />
            AI Tools Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Comprehensive collection of {stats?.total || 0} AI tools and resources
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-100 rounded">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                  <p className="text-sm text-gray-600">Total Tools</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-purple-100 rounded">
                  <Folder className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.folders.length}</p>
                  <p className="text-sm text-gray-600">Categories</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-teal-100 rounded">
                  <Tag className="w-5 h-5 text-teal-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.tags.length}</p>
                  <p className="text-sm text-gray-600">Unique Tags</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search AI tools..."
                  value={searchQuery}
                  onChange={onSearchChange}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex gap-2">
              <Select value={selectedFolder} onValueChange={setSelectedFolder}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All Folders" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Folders</SelectItem>
                  {stats?.folders.map((folder) => (
                    <SelectItem key={folder} value={folder}>
                      {folder}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AG Grid Table */}
      <Card>
        <CardContent className="p-0">
          <div className="ag-theme-alpine" style={{ height: '600px', width: '100%' }}>
            <AgGridReact
              ref={gridRef}
              rowData={tools}
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              onGridReady={onGridReady}
              theme="legacy"
              rowHeight={28}
              headerHeight={32}
              animateRows={true}
              enableCellTextSelection={true}
              rowSelection={{
                mode: 'multiRow',
                enableClickSelection: false
              }}
              pagination={true}
              paginationPageSize={100}
              domLayout="normal"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}