import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  SparklesIcon, 
  TagIcon, 
  ChartBarIcon, 
  StarIcon,
  ArrowTopRightOnSquareIcon,
  BoltIcon 
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/queryClient';

interface ContentRecommendation {
  id: number;
  title: string;
  url: string;
  category: string;
  similarityScore: number;
  reason: string;
  tags: string[];
}

interface AutoTagSuggestion {
  tag: string;
  confidence: number;
  reason: string;
}

interface TrendingTag {
  tag: string;
  count: number;
  trend: 'up' | 'down' | 'stable';
}

export function MLRecommendations() {
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  // Fetch personalized recommendations
  const { data: recommendations = [], isLoading: isLoadingRecs } = useQuery<ContentRecommendation[]>({
    queryKey: ['/api/recommendations'],
    enabled: !selectedCategory
  });

  // Fetch category-specific recommendations
  const { data: categoryRecs = [] } = useQuery<ContentRecommendation[]>({
    queryKey: ['/api/recommendations/category', selectedCategory],
    enabled: !!selectedCategory
  });

  // Fetch trending tags
  const { data: trendingTags = [] } = useQuery<TrendingTag[]>({
    queryKey: ['/api/trending-tags'],
  });

  const displayRecommendations = selectedCategory ? categoryRecs : recommendations;

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-100 text-green-800 border-green-200';
    if (confidence >= 0.6) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    return 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <ChartBarIcon className="w-3 h-3 text-green-500" />;
      case 'down': return <ChartBarIcon className="w-3 h-3 text-red-500 rotate-180" />;
      default: return <div className="w-3 h-3 bg-gray-400 rounded-full" />;
    }
  };

  const renderStars = (score: number) => {
    const stars = Math.round(score * 5);
    return Array.from({ length: 5 }, (_, i) => (
      <StarIcon
        key={i}
        className={`w-3 h-3 ${i < stars ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
      />
    ));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg shadow-lg">
            <SparklesIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">AI Recommendations</h2>
            <p className="text-gray-600">Personalized content suggestions powered by machine learning</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Content Recommendations */}
        <div className="lg:col-span-2">
          <Card className="shadow-lg border-0 bg-white">
            <CardHeader className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-2 text-lg">
                <BoltIcon className="w-5 h-5" />
                Recommended for You
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {isLoadingRecs ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }, (_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              ) : displayRecommendations.length === 0 ? (
                <div className="text-center py-8">
                  <SparklesIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Add some knowledge items to get personalized recommendations!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {displayRecommendations.map((rec) => (
                    <div key={rec.id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-gray-900 line-clamp-1">{rec.title}</h3>
                            <a
                              href={rec.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-500 hover:text-indigo-700"
                            >
                              <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                            </a>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{rec.reason}</p>
                          <div className="flex items-center gap-4">
                            <Badge variant="outline" className="text-xs">
                              {rec.category}
                            </Badge>
                            <div className="flex items-center gap-1">
                              {renderStars(rec.similarityScore)}
                              <span className="text-xs text-gray-500 ml-1">
                                {Math.round(rec.similarityScore * 100)}% match
                              </span>
                            </div>
                          </div>
                          {rec.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {rec.tags.slice(0, 3).map((tag, index) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Trending Tags */}
        <div className="space-y-6">
          <Card className="shadow-lg border-0">
            <CardHeader className="bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-2 text-lg">
                <ChartBarIcon className="w-5 h-5" />
                Trending Tags
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {trendingTags.length === 0 ? (
                <div className="text-center py-4">
                  <TagIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">No trending tags yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {trendingTags.slice(0, 8).map((tag, index) => (
                    <div key={tag.tag} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-gradient-to-br from-green-400 to-teal-500 rounded text-white text-xs flex items-center justify-center font-bold">
                          {index + 1}
                        </div>
                        <span className="font-medium text-gray-900">{tag.tag}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">{tag.count}</span>
                        {getTrendIcon(tag.trend)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Auto-Tagging Feature Preview */}
          <Card className="shadow-lg border-0">
            <CardHeader className="bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-2 text-lg">
                <TagIcon className="w-5 h-5" />
                Smart Auto-Tagging
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center mx-auto mb-3">
                  <SparklesIcon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">AI-Powered Tagging</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Our ML engine automatically suggests relevant tags when you add new content.
                </p>
                <Badge className="bg-gradient-to-r from-orange-500 to-red-600 text-white">
                  Active on New Items
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}