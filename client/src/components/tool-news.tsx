import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Search, 
  Filter, 
  RefreshCw, 
  Calendar, 
  TrendingUp, 
  ExternalLink,
  Star,
  ChevronDown,
  AlertCircle,
  CheckCircle,
  Clock,
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface NewsSource {
  id: number;
  name: string;
  url: string;
  status: 'active' | 'blocked' | 'private' | 'error';
  lastUpdate: string;
  articlesCount: number;
  description: string;
  type: 'rss' | 'website' | 'newsletter' | 'api';
  isSubscriptionOnly: boolean;
}

interface NewsArticle {
  id: number;
  title: string;
  summary: string;
  fullSummary?: string;
  url: string;
  publishedAt: string;
  scrapedAt: string;
  impactScore: number;
  sentiment: 'positive' | 'negative' | 'neutral';
  source: NewsSource;
  category?: {
    id: number;
    name: string;
    color: string;
  };
  tags: Array<{
    id: number;
    name: string;
  }>;
  readingTime?: number;
}

interface NewsFilters {
  query: string;
  sourceId?: number;
  categoryId?: number;
  startDate?: string;
  endDate?: string;
  minImpactScore?: number;
  sentiment?: 'positive' | 'negative' | 'neutral';
}

export function ToolNews() {
  const [filters, setFilters] = useState<NewsFilters>({
    query: '',
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Last 7 days
    endDate: new Date().toISOString().split('T')[0],
  });
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [sortBy, setSortBy] = useState<'publishedAt' | 'impactScore' | 'scrapedAt'>('publishedAt');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch news sources
  const { data: sources = [] } = useQuery<NewsSource[]>({
    queryKey: ['/api/news/sources'],
  });

  // Fetch news articles
  const { data: articles = [], isLoading, error } = useQuery<NewsArticle[]>({
    queryKey: ['/api/news/articles', filters, sortBy],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.query) params.append('query', filters.query);
      if (filters.sourceId) params.append('sourceId', filters.sourceId.toString());
      if (filters.categoryId) params.append('categoryId', filters.categoryId.toString());
      if (filters.startDate) params.append('startDate', filters.startDate + 'T00:00:00Z');
      if (filters.endDate) params.append('endDate', filters.endDate + 'T23:59:59Z');
      if (filters.minImpactScore) params.append('minImpactScore', filters.minImpactScore.toString());
      if (filters.sentiment) params.append('sentiment', filters.sentiment);
      params.append('sortBy', sortBy);
      params.append('limit', '50');

      const response = await fetch(`/api/news/articles?${params}`);
      if (!response.ok) throw new Error('Failed to fetch news articles');
      return response.json();
    },
  });

  // Manual refresh mutation
  const refreshMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/news/refresh');
      return response.json();
    },
    onSuccess: (data) => {
      setIsRefreshing(false);
      queryClient.invalidateQueries({ queryKey: ['/api/news/articles'] });
      queryClient.invalidateQueries({ queryKey: ['/api/news/sources'] });
      toast({
        title: "News Refreshed",
        description: `Updated ${data.articlesProcessed} articles from ${data.sourcesProcessed} sources`,
      });
    },
    onError: () => {
      setIsRefreshing(false);
      toast({
        title: "Refresh Failed",
        description: "Failed to refresh news sources",
        variant: "destructive",
      });
    },
  });

  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshMutation.mutate();
  };

  const getSourceStatusIcon = (status: NewsSource['status']) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'blocked':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'private':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getImpactScoreColor = (score: number) => {
    if (score >= 8) return 'text-red-600 bg-red-50 border-red-200';
    if (score >= 6) return 'text-orange-600 bg-orange-50 border-orange-200';
    if (score >= 4) return 'text-blue-600 bg-blue-50 border-blue-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'negative':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Tool News</h1>
            <p className="text-gray-600">AI industry updates from premium sources and newsletters</p>
          </div>
          <Button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search headlines, summaries, or tags..."
                value={filters.query}
                onChange={(e) => setFilters(prev => ({ ...prev, query: e.target.value }))}
                className="pl-10"
              />
            </div>
          </div>
          
          <Select
            value={filters.sourceId?.toString() || 'all'}
            onValueChange={(value) => setFilters(prev => ({ 
              ...prev, 
              sourceId: value === 'all' ? undefined : parseInt(value)
            }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Sources" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              {sources.map(source => (
                <SelectItem key={source.id} value={source.id.toString()}>
                  {source.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Input
            type="date"
            value={filters.startDate || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
            className="text-sm"
          />

          <Input
            type="date"
            value={filters.endDate || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
            className="text-sm"
          />

          <Select
            value={sortBy}
            onValueChange={(value: any) => setSortBy(value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="publishedAt">Latest</SelectItem>
              <SelectItem value="impactScore">Impact Score</SelectItem>
              <SelectItem value="scrapedAt">Recently Added</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sources Sidebar */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-semibold text-gray-900 mb-2">News Sources</h2>
            <p className="text-sm text-gray-600">{sources.length} sources configured</p>
          </div>
          
          <ScrollArea className="flex-1">
            <div className="p-4 space-y-3">
              {sources.map(source => (
                <Card key={source.id} className="p-3 hover:shadow-md transition-shadow cursor-pointer">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {getSourceStatusIcon(source.status)}
                        <h3 className="font-medium text-sm text-gray-900 truncate">
                          {source.name}
                        </h3>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{source.description}</p>
                      
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1">
                          <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
                            {source.type}
                          </Badge>
                          {source.isSubscriptionOnly && (
                            <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                              Premium
                            </Badge>
                          )}
                        </div>
                        <span className="text-gray-500">
                          {source.articlesCount} articles
                        </span>
                      </div>
                      
                      {source.lastUpdate && (
                        <p className="text-xs text-gray-500 mt-1">
                          Updated {formatTimeAgo(source.lastUpdate)}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Articles List */}
        <div className="flex-1 flex flex-col">
          <div className="p-4 bg-white border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">
                Latest AI News ({articles.length} articles)
              </h2>
            </div>
          </div>

          {isLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
                <p className="text-gray-600">Loading latest news...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
                <p className="text-red-600">Failed to load news articles</p>
              </div>
            </div>
          ) : (
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                {articles.map(article => (
                  <Card key={article.id} className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className={`text-xs px-2 py-1 ${getImpactScoreColor(article.impactScore)}`}>
                              <Zap className="h-3 w-3 mr-1" />
                              {article.impactScore}/10
                            </Badge>
                            
                            <Badge className={`text-xs px-2 py-1 ${getSentimentColor(article.sentiment)}`}>
                              {article.sentiment}
                            </Badge>
                            
                            {article.category && (
                              <Badge 
                                variant="outline" 
                                className="text-xs px-2 py-1"
                                style={{ borderColor: article.category.color, color: article.category.color }}
                              >
                                {article.category.name}
                              </Badge>
                            )}
                          </div>

                          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                            {article.title}
                          </h3>
                          
                          <p className="text-gray-600 text-sm mb-3 line-clamp-3">
                            {article.summary}
                          </p>

                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <div className="flex items-center gap-4">
                              <span className="flex items-center gap-1">
                                {getSourceStatusIcon(article.source.status)}
                                {article.source.name}
                              </span>
                              <span>{formatTimeAgo(article.publishedAt)}</span>
                              {article.readingTime && (
                                <span>{article.readingTime} min read</span>
                              )}
                            </div>
                            
                            <a
                              href={article.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 text-blue-600 hover:text-blue-800"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <ExternalLink className="h-3 w-3" />
                              Read more
                            </a>
                          </div>

                          {article.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {article.tags.slice(0, 4).map(tag => (
                                <Badge key={tag.id} variant="secondary" className="text-xs px-1.5 py-0.5">
                                  {tag.name}
                                </Badge>
                              ))}
                              {article.tags.length > 4 && (
                                <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
                                  +{article.tags.length - 4} more
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {articles.length === 0 && (
                  <div className="text-center py-12">
                    <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No articles found</h3>
                    <p className="text-gray-600">Try adjusting your filters or refresh the news sources.</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
        </div>
      </div>
    </div>
  );
}