import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
  Download
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface TrendingTool {
  id: number;
  name: string;
  description: string;
  category: string;
  website: string;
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

interface TrendingFilters {
  category: string;
  minTrendingScore: number;
  sortBy: 'trendingScore' | 'growthRate' | 'monthlyVisits' | 'name';
  sortOrder: 'asc' | 'desc';
}

export function TrendingDashboard() {
  const [filters, setFilters] = useState<TrendingFilters>({
    category: 'all',
    minTrendingScore: 0,
    sortBy: 'trendingScore',
    sortOrder: 'desc'
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch trending tools data
  const { data: tools = [], isLoading: toolsLoading } = useQuery({
    queryKey: ['/api/trending/tools', filters, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        category: filters.category,
        minTrendingScore: filters.minTrendingScore.toString(),
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        search: searchQuery
      });
      
      const response = await fetch(`/api/trending/tools?${params}`);
      if (!response.ok) throw new Error('Failed to fetch trending tools');
      return response.json() as TrendingTool[];
    }
  });

  // Fetch dashboard statistics
  const { data: stats } = useQuery({
    queryKey: ['/api/trending/stats'],
    queryFn: async () => {
      const response = await fetch('/api/trending/stats');
      if (!response.ok) throw new Error('Failed to fetch stats');
      return response.json() as DashboardStats;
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

  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshMutation.mutate();
  };

  const getTrendingScoreColor = (score: number) => {
    if (score >= 90) return 'text-red-600 bg-red-50 border-red-200';
    if (score >= 80) return 'text-orange-600 bg-orange-50 border-orange-200';
    if (score >= 70) return 'text-blue-600 bg-blue-50 border-blue-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const categories = [
    'All Categories',
    'AI Workflow Automation',
    'Code Editor/Developer Tools',
    'Custom AI Agent Builder',
    'Voice AI Platform',
    'AI Agents/Automation',
    'AI Workflow Builder',
    'Document Processing',
    'Customer Service',
    'Enterprise Automation'
  ];

  return (
    <div className="p-6 bg-teal-600 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <TrendingUp className="h-8 w-8" />
              AI Tools Trending Dashboard
            </h1>
            <p className="text-teal-100 mt-2">
              Discover the next breakthrough AI tools before they go mainstream
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={handleRefresh}
              disabled={isRefreshing}
              variant="outline"
              className="bg-white text-teal-600 border-white hover:bg-teal-50"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh Data
            </Button>
            <Button variant="outline" className="bg-white text-teal-600 border-white hover:bg-teal-50">
              <Download className="h-4 w-4 mr-2" />
              Export View
            </Button>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Tools</p>
                <p className="text-3xl font-bold text-teal-600">{stats?.totalTools || 12}</p>
              </div>
              <Target className="h-8 w-8 text-teal-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Trending Score</p>
                <p className="text-3xl font-bold text-teal-600">{stats?.avgTrendingScore || 85.8}</p>
              </div>
              <Activity className="h-8 w-8 text-teal-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Growth Rate</p>
                <p className="text-3xl font-bold text-teal-600">+{stats?.avgGrowthRate || 84.1}%</p>
              </div>
              <Zap className="h-8 w-8 text-teal-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Last Updated</p>
                <p className="text-lg font-semibold text-teal-600">{stats?.lastUpdated || 'Jun 3, 2024'}</p>
              </div>
              <Calendar className="h-8 w-8 text-teal-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="bg-white mb-8">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search AI tools..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select
              value={filters.category}
              onValueChange={(value) => setFilters(prev => ({ ...prev, category: value }))}
            >
              <SelectTrigger>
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

            <Select
              value={filters.sortBy}
              onValueChange={(value: any) => setFilters(prev => ({ ...prev, sortBy: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Trending Score" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="trendingScore">Trending Score</SelectItem>
                <SelectItem value="growthRate">Growth Rate</SelectItem>
                <SelectItem value="monthlyVisits">Monthly Visits</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              More Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {toolsLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="bg-white animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="h-20 bg-gray-200 rounded"></div>
              </CardContent>
            </Card>
          ))
        ) : (
          tools.map((tool) => (
            <Card key={tool.id} className="bg-white hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold text-gray-900 mb-1">
                      {tool.name}
                    </CardTitle>
                    <Badge variant="secondary" className="text-xs">
                      {tool.category}
                    </Badge>
                  </div>
                  <div className="text-right">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getTrendingScoreColor(tool.trendingScore)}`}>
                      {tool.trendingScore}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Trending Score</p>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-0">
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                  {tool.description}
                </p>

                <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                  <div>
                    <div className="flex items-center text-green-600 font-medium">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +{tool.growthRate.toFixed(1)}%
                    </div>
                    <p className="text-xs text-gray-500">Growth Rate</p>
                  </div>
                  
                  <div>
                    <div className="flex items-center text-blue-600 font-medium">
                      <Users className="h-3 w-3 mr-1" />
                      {formatNumber(tool.monthlyVisits)}
                    </div>
                    <p className="text-xs text-gray-500">Monthly Visits</p>
                  </div>

                  {tool.githubStars && (
                    <div>
                      <div className="flex items-center text-gray-700 font-medium">
                        <Github className="h-3 w-3 mr-1" />
                        {formatNumber(tool.githubStars)}
                      </div>
                      <p className="text-xs text-gray-500">GitHub Stars</p>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center text-purple-600 font-medium">
                      {tool.sentiment}%
                    </div>
                    <p className="text-xs text-gray-500">Sentiment</p>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-xs text-gray-500 mb-2">Use Cases:</p>
                  <div className="flex flex-wrap gap-1">
                    {tool.useCases.slice(0, 3).map((useCase, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {useCase}
                      </Badge>
                    ))}
                  </div>
                </div>

                {tool.funding && (
                  <div className="mb-4">
                    <div className="flex items-center text-sm font-medium text-green-600">
                      <DollarSign className="h-3 w-3 mr-1" />
                      {tool.funding}
                    </div>
                    <p className="text-xs text-gray-500">Recent Funding</p>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => window.open(tool.website, '_blank')}
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Visit Website
                  </Button>
                  <p className="text-xs text-gray-500">
                    Updated: {new Date(tool.lastUpdated).toLocaleDateString()}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {tools.length === 0 && !toolsLoading && (
        <Card className="bg-white">
          <CardContent className="p-12 text-center">
            <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No trending tools found</h3>
            <p className="text-gray-500">
              Try adjusting your filters or refresh the data to see the latest trending AI tools.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}