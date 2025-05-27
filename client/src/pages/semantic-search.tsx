import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Zap, TrendingUp, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import type { KnowledgeItem } from "@shared/schema";

interface SemanticSearchResult extends KnowledgeItem {
  similarityScore: number;
}

export default function SemanticSearch() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SemanticSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Get vector database status
  const { data: vectorStatus } = useQuery({
    queryKey: ['/api/vector-status'],
    queryFn: () => apiRequest('/api/vector-status'),
  });

  const handleSemanticSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    setHasSearched(true);
    
    try {
      const results = await apiRequest('/api/knowledge-items/semantic-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery, limit: 20 })
      });
      
      setSearchResults(results);
    } catch (error) {
      console.error('Error performing semantic search:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "AI Tools": return "bg-purple-100 text-purple-700";
      case "Programming": return "bg-blue-100 text-blue-700";
      case "Articles": return "bg-green-100 text-green-700";
      case "News": return "bg-yellow-100 text-yellow-700";
      case "Research": return "bg-red-100 text-red-700";
      case "Documentation": return "bg-indigo-100 text-indigo-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const formatSimilarityScore = (score: number) => {
    return `${(score * 100).toFixed(1)}%`;
  };

  const suggestedQueries = [
    "AI tools for content creation",
    "JavaScript frameworks and libraries", 
    "Machine learning tutorials",
    "Web development best practices",
    "Data visualization tools"
  ];

  return (
    <div className="container mx-auto px-6 py-8 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-indigo-100 rounded-lg">
            <Zap className="w-6 h-6 text-indigo-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Semantic Search</h1>
        </div>
        <p className="text-gray-600 text-lg">
          Find knowledge items based on meaning and context, not just keywords. 
          Discover related content through AI-powered semantic understanding.
        </p>
      </div>

      {/* Vector Database Status */}
      {vectorStatus && (
        <Card className="mb-6 border-green-200 bg-green-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm text-green-700 font-medium">
                Vector search active - {vectorStatus.itemCount} items indexed ({vectorStatus.type})
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search Interface */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Semantic Search
          </CardTitle>
          <CardDescription>
            Enter a natural language query to find semantically related knowledge items
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                placeholder="e.g., 'AI tools for creative writing' or 'React performance optimization'"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSemanticSearch()}
                className="text-lg py-3"
              />
            </div>
            <Button 
              onClick={handleSemanticSearch}
              disabled={!searchQuery.trim() || isSearching}
              size="lg"
              className="px-8"
            >
              {isSearching ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Searching...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Search
                </div>
              )}
            </Button>
          </div>

          {/* Suggested Queries */}
          <div className="mt-4">
            <p className="text-sm text-gray-600 mb-2">Try these example queries:</p>
            <div className="flex flex-wrap gap-2">
              {suggestedQueries.map((query, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchQuery(query)}
                  className="text-xs"
                >
                  {query}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      {hasSearched && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              Search Results
              {searchResults.length > 0 && (
                <span className="ml-2 text-gray-500 font-normal">
                  ({searchResults.length} items found)
                </span>
              )}
            </h2>
            {searchResults.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <TrendingUp className="w-4 h-4" />
                Sorted by relevance
              </div>
            )}
          </div>

          {searchResults.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No results found</h3>
                <p className="text-gray-600 mb-4">
                  Try adjusting your search query or adding more knowledge items to your database.
                </p>
                <Button variant="outline" onClick={() => setSearchQuery("")}>
                  Clear search
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {searchResults.map((item) => (
                <Card key={item.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {item.name || "Untitled"}
                          </h3>
                          <Badge 
                            variant="secondary" 
                            className={`text-xs ${getCategoryColor(item.category || '')}`}
                          >
                            {item.category}
                          </Badge>
                          <div className="flex items-center gap-1 text-sm text-green-600 bg-green-50 px-2 py-1 rounded">
                            <TrendingUp className="w-3 h-3" />
                            {formatSimilarityScore(item.similarityScore)}
                          </div>
                        </div>
                        
                        <a 
                          href={item.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 text-sm mb-2 block hover:underline"
                        >
                          {item.url}
                        </a>
                        
                        {item.description && (
                          <p className="text-gray-700 mb-3 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                        
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          {item.company && (
                            <span>Company: {item.company}</span>
                          )}
                          {item.subCategory && (
                            <span>Sub-category: {item.subCategory}</span>
                          )}
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {format(new Date(item.dateAdded), "MMM dd, yyyy")}
                          </div>
                        </div>
                        
                        {item.tags && item.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {item.tags.map((tag, tagIndex) => (
                              <Badge key={tagIndex} variant="outline" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}