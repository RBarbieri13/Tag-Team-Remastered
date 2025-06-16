import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AgGridReact } from 'ag-grid-react';
import { ColDef, GridApi, GridReadyEvent, CellClickedEvent } from 'ag-grid-community';
import { 
  Search, 
  RefreshCw, 
  TrendingUp, 
  ExternalLink, 
  Github, 
  Users, 
  DollarSign,
  Calendar,
  Activity,
  Target,
  Zap,
  Filter,
  Download,
  Star,
  ArrowUpIcon,
  ArrowDownIcon,
  Eye,
  BarChart3,
  Settings
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

interface TrendingTool {
  id: number;
  name: string;
  description: string;
  category: string;
  website: string;
  githubUrl?: string;
  trendingScore: number;
  growthRate: number;
  monthlyVisits: number;
  githubStars?: number;
  sentiment: number;
  funding?: string;
  teamSize?: number;
  useCases: string[];
  lastUpdated: string;
  metrics: {
    trafficGrowth: number;
    socialMentions: number;
    githubActivity: number;
    reviewScore: number;
  };
}

interface DashboardStats {
  totalTools: number;
  avgTrendingScore: number;
  avgGrowthRate: number;
  lastUpdated: string;
}

// Custom cell renderers for AG Grid
const TrendingScoreCellRenderer = (params: any) => {
  const score = params.value;
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'bg-red-100 text-red-800 border-red-200';
    if (score >= 80) return 'bg-orange-100 text-orange-800 border-orange-200';
    if (score >= 70) return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-gray-100 text-gray-800 border-gray-200';
  };
  
  return (
    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getScoreColor(score)}`}>
      <TrendingUp className="h-3 w-3 mr-1" />
      {score}
    </div>
  );
};

const GrowthRateCellRenderer = (params: any) => {
  const rate = params.value;
  const isPositive = rate > 0;
  
  return (
    <div className={`flex items-center gap-1 font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
      {isPositive ? <ArrowUpIcon className="h-3 w-3" /> : <ArrowDownIcon className="h-3 w-3" />}
      <span>{rate > 0 ? '+' : ''}{rate.toFixed(1)}%</span>
    </div>
  );
};

const CategoryCellRenderer = (params: any) => {
  const category = params.value;
  const getCategoryColor = (cat: string) => {
    const colors: Record<string, string> = {
      'AI Workflow Automation': 'bg-purple-100 text-purple-800',
      'Code Editor/Developer Tools': 'bg-blue-100 text-blue-800',
      'Custom AI Agent Builder': 'bg-green-100 text-green-800',
      'Voice AI Platform': 'bg-yellow-100 text-yellow-800',
      'AI Agents/Automation': 'bg-red-100 text-red-800',
      'AI Workflow Builder': 'bg-cyan-100 text-cyan-800',
      'Enterprise Automation': 'bg-lime-100 text-lime-800'
    };
    return colors[cat] || 'bg-gray-100 text-gray-800';
  };
  
  return (
    <div className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${getCategoryColor(category)}`}>
      {category}
    </div>
  );
};

const NameCellRenderer = (params: any) => {
  const tool = params.data;
  
  return (
    <div className="flex items-center gap-2">
      <div>
        <div className="font-medium text-gray-900 hover:text-blue-600 cursor-pointer">
          {tool.name}
        </div>
        <div className="text-xs text-gray-500 truncate max-w-xs">
          {tool.description}
        </div>
      </div>
    </div>
  );
};

const MetricsCellRenderer = (params: any) => {
  const tool = params.data;
  
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num?.toString() || '0';
  };
  
  return (
    <div className="space-y-1 text-xs">
      <div className="flex items-center gap-1">
        <Users className="h-3 w-3 text-blue-500" />
        <span className="font-medium">{formatNumber(tool.monthlyVisits)}</span>
        <span className="text-gray-500">visits</span>
      </div>
      {tool.githubStars && (
        <div className="flex items-center gap-1">
          <Github className="h-3 w-3 text-gray-600" />
          <span className="font-medium">{formatNumber(tool.githubStars)}</span>
          <span className="text-gray-500">stars</span>
        </div>
      )}
      <div className="flex items-center gap-1">
        <Activity className="h-3 w-3 text-purple-500" />
        <span className="font-medium">{tool.metrics.socialMentions}</span>
        <span className="text-gray-500">mentions</span>
      </div>
    </div>
  );
};

const FundingCellRenderer = (params: any) => {
  const tool = params.data;
  
  return (
    <div className="space-y-1 text-xs">
      {tool.funding && (
        <div className="flex items-center gap-1 text-green-600 font-medium">
          <DollarSign className="h-3 w-3" />
          <span>{tool.funding}</span>
        </div>
      )}
      {tool.teamSize && (
        <div className="flex items-center gap-1 text-gray-600">
          <Users className="h-3 w-3" />
          <span>{tool.teamSize} team</span>
        </div>
      )}
      {!tool.funding && !tool.teamSize && (
        <span className="text-gray-400">-</span>
      )}
    </div>
  );
};

const SentimentCellRenderer = (params: any) => {
  const sentiment = params.value;
  const getSentimentColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  return (
    <div className={`flex items-center gap-1 font-medium ${getSentimentColor(sentiment)}`}>
      <Star className="h-3 w-3" />
      {sentiment}%
    </div>
  );
};

const ActionsCellRenderer = (params: any) => {
  const tool = params.data;
  
  return (
    <div className="flex items-center gap-1">
      <Button
        size="sm"
        variant="ghost"
        className="h-7 w-7 p-0"
        onClick={(e) => {
          e.stopPropagation();
          window.open(tool.website, '_blank');
        }}
        title="Visit Website"
      >
        <ExternalLink className="h-3 w-3" />
      </Button>
      {tool.githubUrl && (
        <Button
          size="sm"
          variant="ghost"
          className="h-7 w-7 p-0"
          onClick={(e) => {
            e.stopPropagation();
            window.open(tool.githubUrl, '_blank');
          }}
          title="View GitHub"
        >
          <Github className="h-3 w-3" />
        </Button>
      )}
      <Button
        size="sm"
        variant="ghost"
        className="h-7 w-7 p-0"
        title="View Details"
      >
        <Eye className="h-3 w-3" />
      </Button>
    </div>
  );
};

const LastUpdatedCellRenderer = (params: any) => {
  const date = new Date(params.value);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return (
    <div className="text-xs text-gray-500">
      <div>{date.toLocaleDateString()}</div>
      <div className="text-gray-400">
        {diffDays === 1 ? '1 day ago' : `${diffDays} days ago`}
      </div>
    </div>
  );
};

export function TrendingDashboard() {
  const [gridApi, setGridApi] = useState<GridApi | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch trending tools data
  const { data: tools = [], isLoading: toolsLoading, refetch: refetchTools } = useQuery({
    queryKey: ['/api/trending/tools', selectedCategory, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        category: selectedCategory,
        search: searchQuery
      });
      
      const response = await fetch(`/api/trending/tools?${params}`);
      if (!response.ok) throw new Error('Failed to fetch trending tools');
      return response.json();
    }
  });

  // Fetch dashboard statistics
  const { data: stats } = useQuery({
    queryKey: ['/api/trending/stats'],
    queryFn: async () => {
      const response = await fetch('/api/trending/stats');
      if (!response.ok) throw new Error('Failed to fetch stats');
      return response.json();
    }
  });

  // Refresh data mutation
  const refreshMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/trending/refresh', { method: 'POST' });
      if (!response.ok) throw new Error('Failed to refresh data');
      return response.json();
    },
    onSuccess: (data) => {
      setIsRefreshing(false);
      queryClient.invalidateQueries({ queryKey: ['/api/trending/tools'] });
      queryClient.invalidateQueries({ queryKey: ['/api/trending/stats'] });
      toast({
        title: "Data Refreshed",
        description: `Updated ${data.toolsProcessed} tools with latest metrics`,
      });
    },
    onError: () => {
      setIsRefreshing(false);
      toast({
        title: "Refresh Failed",
        description: "Failed to refresh trending data",
        variant: "destructive",
      });
    },
  });

  // Column definitions for AG Grid
  const columnDefs: ColDef[] = useMemo(() => [
    {
      headerName: '',
      field: 'id',
      width: 50,
      checkboxSelection: true,
      headerCheckboxSelection: true,
      pinned: 'left'
    },
    {
      headerName: 'Tool Name',
      field: 'name',
      width: 280,
      cellRenderer: NameCellRenderer,
      pinned: 'left',
      filter: true,
      sortable: true
    },
    {
      headerName: 'Trending Score',
      field: 'trendingScore',
      width: 130,
      cellRenderer: TrendingScoreCellRenderer,
      sortable: true,
      sort: 'desc'
    },
    {
      headerName: 'Growth Rate',
      field: 'growthRate',
      width: 120,
      cellRenderer: GrowthRateCellRenderer,
      sortable: true
    },
    {
      headerName: 'Category',
      field: 'category',
      width: 180,
      cellRenderer: CategoryCellRenderer,
      filter: true
    },
    {
      headerName: 'Metrics',
      field: 'metrics',
      width: 150,
      cellRenderer: MetricsCellRenderer
    },
    {
      headerName: 'Sentiment',
      field: 'sentiment',
      width: 100,
      cellRenderer: SentimentCellRenderer,
      sortable: true
    },
    {
      headerName: 'Funding & Team',
      field: 'funding',
      width: 140,
      cellRenderer: FundingCellRenderer
    },
    {
      headerName: 'Last Updated',
      field: 'lastUpdated',
      width: 120,
      cellRenderer: LastUpdatedCellRenderer,
      sortable: true
    },
    {
      headerName: 'Actions',
      field: 'actions',
      width: 120,
      cellRenderer: ActionsCellRenderer,
      pinned: 'right',
      sortable: false,
      filter: false
    }
  ], []);

  const defaultColDef = useMemo(() => ({
    resizable: true,
    sortable: true,
    filter: true,
    floatingFilter: false,
    suppressMovable: false
  }), []);

  const onGridReady = useCallback((params: GridReadyEvent) => {
    setGridApi(params.api);
  }, []);

  const onSelectionChanged = useCallback(() => {
    if (gridApi) {
      const selectedNodes = gridApi.getSelectedNodes();
      setSelectedRows(selectedNodes.map(node => node.data.id));
    }
  }, [gridApi]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshMutation.mutate();
  };

  const handleQuickFilter = (value: string) => {
    if (gridApi) {
      gridApi.setGridOption('quickFilterText', value);
    }
    setSearchQuery(value);
  };

  const handleCategoryFilter = (category: string) => {
    setSelectedCategory(category);
  };

  const handleExport = () => {
    if (gridApi) {
      gridApi.exportDataAsCsv({
        fileName: `ai-tools-trending-${new Date().toISOString().split('T')[0]}.csv`
      });
    }
  };

  const categories = [
    'All Categories',
    'AI Workflow Automation',
    'Code Editor/Developer Tools',
    'Custom AI Agent Builder',
    'Voice AI Platform',
    'AI Agents/Automation',
    'AI Workflow Builder',
    'Enterprise Automation'
  ];

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header with stats */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <BarChart3 className="h-6 w-6 text-teal-600" />
              AI Tools Trending Dashboard
            </h1>
            <p className="text-gray-600 mt-1">
              Real-time analysis of the most trending AI tools with authentic data sources
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleRefresh}
              disabled={isRefreshing || refreshMutation.isPending}
              variant="outline"
              size="sm"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh Data
            </Button>
            <Button
              onClick={handleExport}
              variant="outline"
              size="sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-100 rounded-lg">
              <Target className="h-5 w-5 text-teal-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats?.totalTools || 0}</div>
              <div className="text-sm text-gray-500">Total Tools</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Activity className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats?.avgTrendingScore || 0}</div>
              <div className="text-sm text-gray-500">Avg Trending Score</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Zap className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">+{stats?.avgGrowthRate || 0}%</div>
              <div className="text-sm text-gray-500">Avg Growth Rate</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Calendar className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <div className="text-lg font-bold text-gray-900">{stats?.lastUpdated || 'Today'}</div>
              <div className="text-sm text-gray-500">Last Updated</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and search */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search AI tools by name, description, or use case..."
              value={searchQuery}
              onChange={(e) => handleQuickFilter(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={selectedCategory}
            onValueChange={handleCategoryFilter}
          >
            <SelectTrigger className="w-64">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category, index) => (
                <SelectItem key={index} value={index === 0 ? 'all' : category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            Advanced Filters
          </Button>
          {selectedRows.length > 0 && (
            <Badge variant="secondary">
              {selectedRows.length} selected
            </Badge>
          )}
        </div>
      </div>

      {/* AG Grid Table */}
      <div className="flex-1 bg-white">
        <div className="ag-theme-alpine h-full w-full">
          <AgGridReact
            rowData={tools}
            columnDefs={columnDefs}
            defaultColDef={defaultColDef}
            context={{ 
              'data-replit-metadata': null,
              'data-component-name': null 
            }}
            onGridReady={onGridReady}
            onSelectionChanged={onSelectionChanged}
            rowSelection="multiple"
            suppressRowClickSelection={true}
            rowMultiSelectWithClick={false}
            animateRows={true}
            enableCellTextSelection={true}
            pagination={true}
            paginationPageSize={50}
            suppressPaginationPanel={false}
            domLayout="normal"
            headerHeight={40}
            rowHeight={60}
            getRowId={(params) => params.data.id.toString()}
            loading={toolsLoading}
            suppressLoadingOverlay={!toolsLoading}
            quickFilterText={searchQuery}
            overlayNoRowsTemplate={
              '<div class="text-center py-8"><div class="text-gray-500">No trending AI tools found</div><div class="text-sm text-gray-400 mt-1">Try adjusting your search or filters</div></div>'
            }
          />
        </div>
      </div>
    </div>
  );
}