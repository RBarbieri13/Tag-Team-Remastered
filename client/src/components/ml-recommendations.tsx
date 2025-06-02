import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Brain, Tags, TrendingUp, Star, ExternalLink, Lightbulb } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface ContentRecommendation {
  id: number;
  title: string;
  url: string;
  category: string;
  similarityScore: number;
  reason: string;
  tags: string[];
  confidence: number;
}

interface SmartTagSuggestion {
  tag: string;
  confidence: number;
  reason: string;
  category: string;
}

interface MLRecommendationsProps {
  selectedItemId?: number;
  showPersonalized?: boolean;
}

export function MLRecommendations({ selectedItemId, showPersonalized = false }: MLRecommendationsProps) {
  const [expandedRecommendation, setExpandedRecommendation] = useState<number | null>(null);
  const queryClient = useQueryClient();

  // Content recommendations based on selected item
  const { data: itemRecommendations, isLoading: recommendationsLoading } = useQuery({
    queryKey: ['/api/knowledge-items', selectedItemId, 'recommendations'],
    enabled: !!selectedItemId && !showPersonalized,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Personalized recommendations
  const { data: personalizedRecommendations, isLoading: personalizedLoading } = useQuery({
    queryKey: ['/api/recommendations/personalized'],
    enabled: showPersonalized,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Smart tag suggestions for selected item
  const tagSuggestionMutation = useMutation({
    mutationFn: async (itemId: number) => {
      const response = await apiRequest('POST', `/api/knowledge-items/${itemId}/generate-tags`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
    },
  });

  const recommendations = (showPersonalized ? personalizedRecommendations : itemRecommendations) as ContentRecommendation[] | undefined;
  const isLoading = showPersonalized ? personalizedLoading : recommendationsLoading;

  const handleGenerateTags = () => {
    if (selectedItemId) {
      tagSuggestionMutation.mutate(selectedItemId);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
    if (confidence >= 0.6) return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
    return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
  };

  const getSimilarityScoreColor = (score: number) => {
    if (score >= 0.8) return "text-green-600 dark:text-green-400";
    if (score >= 0.6) return "text-yellow-600 dark:text-yellow-400";
    return "text-gray-600 dark:text-gray-400";
  };

  if (!selectedItemId && !showPersonalized) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            ML Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Select an item from the knowledge base to see AI-powered content recommendations and smart tag suggestions.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Content Recommendations */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {showPersonalized ? (
              <>
                <TrendingUp className="h-5 w-5" />
                Personalized Recommendations
              </>
            ) : (
              <>
                <Brain className="h-5 w-5" />
                Similar Content
              </>
            )}
          </CardTitle>
          {showPersonalized && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Based on your interests and activity patterns
            </p>
          )}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : Array.isArray(recommendations) && recommendations.length > 0 ? (
            <div className="space-y-3">
              {recommendations.slice(0, 5).map((rec: ContentRecommendation) => (
                <div
                  key={rec.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-sm truncate">{rec.title}</h4>
                        <Badge variant="outline" className="text-xs">
                          {rec.category}
                        </Badge>
                      </div>
                      
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                        {rec.reason}
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-medium ${getSimilarityScoreColor(rec.similarityScore)}`}>
                            {Math.round(rec.similarityScore * 100)}% match
                          </span>
                          <Badge className={`text-xs ${getConfidenceColor(rec.confidence)}`}>
                            {Math.round(rec.confidence * 100)}% confidence
                          </Badge>
                        </div>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => window.open(rec.url, '_blank')}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </div>
                      
                      {rec.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {rec.tags.slice(0, 3).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                          {rec.tags.length > 3 && (
                            <Badge variant="secondary" className="text-xs">
                              +{rec.tags.length - 3} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              No recommendations available yet. Add more content to improve suggestions.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Smart Tag Generation */}
      {selectedItemId && !showPersonalized && (
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tags className="h-5 w-5" />
              Smart Tag Generation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Generate AI-powered tags to improve content discoverability and organization.
              </p>
              
              <Button
                onClick={handleGenerateTags}
                disabled={tagSuggestionMutation.isPending}
                className="w-full"
                variant="outline"
              >
                <Lightbulb className="h-4 w-4 mr-2" />
                {tagSuggestionMutation.isPending ? "Generating Tags..." : "Generate Smart Tags"}
              </Button>
              
              {tagSuggestionMutation.data?.tags && (
                <div className="space-y-2">
                  <Separator />
                  <h4 className="text-sm font-medium">Generated Tags:</h4>
                  <div className="space-y-2">
                    {tagSuggestionMutation.data.tags.map((tagSuggestion: SmartTagSuggestion, index: number) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded"
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="default" className="text-xs">
                            {tagSuggestion.tag}
                          </Badge>
                          <span className="text-xs text-gray-600 dark:text-gray-400">
                            {tagSuggestion.category}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Badge className={`text-xs ${getConfidenceColor(tagSuggestion.confidence)}`}>
                            {Math.round(tagSuggestion.confidence * 100)}%
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {tagSuggestionMutation.data.updated && (
                    <p className="text-xs text-green-600 dark:text-green-400">
                      ✓ Tags applied successfully
                    </p>
                  )}
                </div>
              )}
              
              {tagSuggestionMutation.error && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  Failed to generate tags. Please try again.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}