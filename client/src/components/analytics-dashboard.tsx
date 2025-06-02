import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from "recharts";
import { 
  TrendingUp, 
  Users, 
  Database, 
  Star,
  Calendar,
  Tag,
  Eye,
  Activity,
  Target,
  Zap
} from "lucide-react";
import type { KnowledgeItem } from "@shared/schema";

interface AnalyticsDashboardProps {
  items: KnowledgeItem[];
}

interface Category {
  name: string;
  count: number;
}

interface Stats {
  total: number;
  active: number;
  pending: number;
  favorites: number;
}

const COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', 
  '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'
];

export function AnalyticsDashboard({ items }: AnalyticsDashboardProps) {
  const [timeRange, setTimeRange] = useState("30d");

  // Fetch categories and stats
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: stats } = useQuery<Stats>({
    queryKey: ["/api/knowledge-items/stats"],
  });

  // Calculate analytics data
  const analyticsData = useMemo(() => {
    if (!items.length) return null;

    // Category distribution
    const categoryDistribution = categories.map((cat, index) => ({
      name: cat.name,
      value: cat.count,
      color: COLORS[index % COLORS.length]
    }));

    // Activity over time (last 30 days)
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const dailyActivity = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));
      
      const itemsAdded = items.filter(item => {
        if (!item.dateAdded) return false;
        const itemDate = new Date(item.dateAdded);
        return itemDate >= dayStart && itemDate <= dayEnd;
      }).length;

      dailyActivity.push({
        date: dayStart.toISOString().split('T')[0],
        items: itemsAdded,
        label: dayStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      });
    }

    // Top tags analysis
    const tagCounts = new Map<string, number>();
    items.forEach(item => {
      if (item.tags) {
        item.tags.forEach(tag => {
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
        });
      }
    });

    const topTags = Array.from(tagCounts.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([tag, count]) => ({ tag, count }));

    // Growth metrics
    const totalItems = items.length;
    const favoriteItems = items.filter(item => item.favorite).length;
    const recentItems = items.filter(item => {
      if (!item.dateAdded) return false;
      const itemDate = new Date(item.dateAdded);
      return itemDate >= thirtyDaysAgo;
    }).length;

    // Status distribution
    const statusCounts = items.reduce((acc, item) => {
      const status = item.status || 'Active';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
      percentage: ((count / totalItems) * 100).toFixed(1)
    }));

    return {
      categoryDistribution,
      dailyActivity,
      topTags,
      statusDistribution,
      metrics: {
        totalItems,
        favoriteItems,
        recentItems,
        favoriteRate: ((favoriteItems / totalItems) * 100).toFixed(1),
        recentGrowth: recentItems
      }
    };
  }, [items, categories]);

  if (!analyticsData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Database className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No data available for analytics</p>
        </div>
      </div>
    );
  }

  const { categoryDistribution, dailyActivity, topTags, statusDistribution, metrics } = analyticsData;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h2>
          <p className="text-gray-600">Insights into your knowledge base performance and growth</p>
        </div>
        
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
            <SelectItem value="1y">Last year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Total Items</p>
                <p className="text-3xl font-bold text-blue-900">{metrics.totalItems}</p>
              </div>
              <Database className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-yellow-200 bg-gradient-to-br from-yellow-50 to-yellow-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-yellow-600">Favorites</p>
                <p className="text-3xl font-bold text-yellow-900">{metrics.favoriteItems}</p>
                <p className="text-xs text-yellow-700">{metrics.favoriteRate}% of total</p>
              </div>
              <Star className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200 bg-gradient-to-br from-green-50 to-green-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Recent Growth</p>
                <p className="text-3xl font-bold text-green-900">{metrics.recentGrowth}</p>
                <p className="text-xs text-green-700">Last 30 days</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-purple-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">Categories</p>
                <p className="text-3xl font-bold text-purple-900">{categories.length}</p>
                <p className="text-xs text-purple-700">Active categories</p>
              </div>
              <Target className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-blue-600" />
              Category Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {categoryDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Activity Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-green-600" />
              Daily Activity (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyActivity}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="label" 
                    fontSize={12}
                    interval="preserveStartEnd"
                  />
                  <YAxis fontSize={12} />
                  <Tooltip 
                    labelFormatter={(label) => `Date: ${label}`}
                    formatter={(value) => [value, 'Items Added']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="items" 
                    stroke="#10B981" 
                    fill="#10B981" 
                    fillOpacity={0.3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Tags */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-purple-600" />
              Most Used Tags
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topTags} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" fontSize={12} />
                  <YAxis 
                    dataKey="tag" 
                    type="category" 
                    fontSize={12}
                    width={80}
                  />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8B5CF6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-orange-600" />
              Status Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {statusDistribution.map((status, index) => (
                <div key={status.status} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="font-medium text-gray-700">{status.status}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="font-bold">
                      {status.count}
                    </Badge>
                    <span className="text-sm text-gray-500">{status.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Insights */}
      <Card className="border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-600" />
            Key Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">Most Active Category</h4>
              <p className="text-sm text-blue-700">
                {categoryDistribution[0]?.name || 'N/A'} leads with {categoryDistribution[0]?.value || 0} items
              </p>
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h4 className="font-semibold text-green-900 mb-2">Growth Rate</h4>
              <p className="text-sm text-green-700">
                {metrics.recentGrowth} new items added in the last 30 days
              </p>
            </div>
            
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <h4 className="font-semibold text-purple-900 mb-2">Popular Tag</h4>
              <p className="text-sm text-purple-700">
                "{topTags[0]?.tag || 'N/A'}" appears in {topTags[0]?.count || 0} items
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}