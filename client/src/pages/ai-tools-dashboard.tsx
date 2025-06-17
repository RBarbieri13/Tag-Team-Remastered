import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Search, 
  ExternalLink, 
  Heart, 
  Calendar, 
  Folder, 
  Tag, 
  Filter,
  Grid3X3,
  List,
  Star,
  TrendingUp,
  Sparkles,
  Zap,
  Bot,
  Cpu,
  Database,
  Image,
  FileText,
  Video,
  Music,
  Code,
  BarChart3,
  Globe,
  MessageSquare,
  PenTool,
  Layers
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

// Category icons mapping
const categoryIcons: Record<string, any> = {
  "AI Writing": PenTool,
  "Image Generation": Image,
  "Video Creation": Video,
  "Code Assistant": Code,
  "Data Analysis": BarChart3,
  "Chatbots": MessageSquare,
  "Audio": Music,
  "Productivity": Zap,
  "Design": Layers,
  "Research": Database,
  "Web Tools": Globe,
  "default": Bot
};

export default function AiToolsDashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"created" | "title" | "folder">("created");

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

  // Filter and sort tools
  const filteredAndSortedTools = useMemo(() => {
    let filtered = tools;
    
    if (searchQuery) {
      filtered = tools.filter(tool => 
        tool.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.excerpt?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.folder?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }
    
    if (selectedFolder !== "all") {
      filtered = filtered.filter(tool => tool.folder === selectedFolder);
    }
    
    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "title":
          return a.title.localeCompare(b.title);
        case "folder":
          return (a.folder || "").localeCompare(b.folder || "");
        case "created":
        default:
          return new Date(b.created || b.dateImported).getTime() - new Date(a.created || a.dateImported).getTime();
      }
    });
  }, [tools, searchQuery, selectedFolder, sortBy]);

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
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
    } catch {
      return null;
    }
  };

  const getCategoryIcon = (folder?: string) => {
    if (!folder) return categoryIcons.default;
    
    // Find matching category or return default
    const matchedCategory = Object.keys(categoryIcons).find(category => 
      folder.toLowerCase().includes(category.toLowerCase())
    );
    
    return categoryIcons[matchedCategory || "default"];
  };

  // Group tools by folder for category navigation
  const toolsByCategory = useMemo(() => {
    const grouped = tools.reduce((acc, tool) => {
      const category = tool.folder || "Uncategorized";
      if (!acc[category]) acc[category] = [];
      acc[category].push(tool);
      return acc;
    }, {} as Record<string, AiTool[]>);
    
    return Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b));
  }, [tools]);

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-48 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Top Navigation Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <TrendingUp className="w-8 h-8 text-indigo-600" />
            AI Tools Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Comprehensive collection of {stats?.total || 0} AI tools and resources
          </p>
        </div>
        
        {/* Top Navigation Categories */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedFolder === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedFolder("all")}
            className="flex items-center gap-1"
          >
            <Grid3X3 className="w-4 h-4" />
            All ({stats?.total || 0})
          </Button>
          
          {stats?.folders.slice(0, 6).map((folder) => {
            const IconComponent = getCategoryIcon(folder);
            const count = tools.filter(tool => tool.folder === folder).length;
            
            return (
              <Button
                key={folder}
                variant={selectedFolder === folder ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedFolder(folder)}
                className="flex items-center gap-1"
              >
                <IconComponent className="w-4 h-4" />
                {folder} ({count})
              </Button>
            );
          })}
          
          {stats && stats.folders.length > 6 && (
            <Select value={selectedFolder} onValueChange={setSelectedFolder}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="More..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {stats.folders.slice(6).map((folder) => {
                  const count = tools.filter(tool => tool.folder === folder).length;
                  return (
                    <SelectItem key={folder} value={folder}>
                      {folder} ({count})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Stats Cards Row */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-100 rounded">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{stats.total}</p>
                  <p className="text-xs text-gray-600">Total Tools</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-purple-100 rounded">
                  <Folder className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{stats.folders.length}</p>
                  <p className="text-xs text-gray-600">Categories</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-teal-100 rounded">
                  <Tag className="w-4 h-4 text-teal-600" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{stats.tags.length}</p>
                  <p className="text-xs text-gray-600">Unique Tags</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-green-100 rounded">
                  <Star className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{tools.filter(t => t.favorite).length}</p>
                  <p className="text-xs text-gray-600">Favorites</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search and Filter Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search AI tools..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex gap-2">
              <Select value={sortBy} onValueChange={(value: "created" | "title" | "folder") => setSortBy(value)}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created">Latest</SelectItem>
                  <SelectItem value="title">Title A-Z</SelectItem>
                  <SelectItem value="folder">Category</SelectItem>
                </SelectContent>
              </Select>

              <div className="flex border rounded-md">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className="rounded-r-none"
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className="rounded-l-none"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tools Grid/List */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredAndSortedTools.map((tool) => {
            const thumbnail = getThumbnail(tool);
            const IconComponent = getCategoryIcon(tool.folder);
            
            return (
              <Card key={tool.id} className="group hover:shadow-lg transition-all duration-200 border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {/* Header with thumbnail and favorite */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {thumbnail ? (
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={thumbnail} alt={tool.title} />
                            <AvatarFallback>
                              <IconComponent className="w-4 h-4" />
                            </AvatarFallback>
                          </Avatar>
                        ) : (
                          <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                            <IconComponent className="w-4 h-4 text-gray-600" />
                          </div>
                        )}
                      </div>
                      
                      {tool.favorite && (
                        <Heart className="w-4 h-4 text-red-500 fill-current" />
                      )}
                    </div>

                    {/* Title and description */}
                    <div>
                      <h3 className="font-semibold text-gray-900 line-clamp-2 mb-1">
                        {tool.title}
                      </h3>
                      
                      {tool.excerpt && (
                        <p className="text-sm text-gray-600 line-clamp-3">
                          {tool.excerpt}
                        </p>
                      )}
                    </div>

                    {/* Folder/Category */}
                    {tool.folder && (
                      <div className="flex items-center gap-1">
                        <Folder className="w-3 h-3 text-gray-400" />
                        <span className="text-xs text-gray-500">{tool.folder}</span>
                      </div>
                    )}

                    {/* Tags */}
                    {tool.tags && tool.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {tool.tags.slice(0, 3).map((tag, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {tool.tags.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{tool.tags.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Footer with date and action */}
                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Calendar className="w-3 h-3" />
                        {formatDate(tool.created || tool.dateImported)}
                      </div>
                      
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => window.open(tool.url, '_blank')}
                        className="h-7 px-2"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y">
              {filteredAndSortedTools.map((tool) => {
                const thumbnail = getThumbnail(tool);
                const IconComponent = getCategoryIcon(tool.folder);
                
                return (
                  <div key={tool.id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-4">
                      {/* Thumbnail */}
                      <div className="flex-shrink-0">
                        {thumbnail ? (
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={thumbnail} alt={tool.title} />
                            <AvatarFallback>
                              <IconComponent className="w-5 h-5" />
                            </AvatarFallback>
                          </Avatar>
                        ) : (
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            <IconComponent className="w-5 h-5 text-gray-600" />
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 truncate">
                              {tool.title}
                            </h3>
                            
                            {tool.excerpt && (
                              <p className="text-sm text-gray-600 line-clamp-2 mt-1">
                                {tool.excerpt}
                              </p>
                            )}
                            
                            <div className="flex items-center gap-4 mt-2">
                              {tool.folder && (
                                <div className="flex items-center gap-1">
                                  <Folder className="w-3 h-3 text-gray-400" />
                                  <span className="text-xs text-gray-500">{tool.folder}</span>
                                </div>
                              )}
                              
                              <div className="flex items-center gap-1 text-xs text-gray-500">
                                <Calendar className="w-3 h-3" />
                                {formatDate(tool.created || tool.dateImported)}
                              </div>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 ml-4">
                            {tool.favorite && (
                              <Heart className="w-4 h-4 text-red-500 fill-current" />
                            )}
                            
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => window.open(tool.url, '_blank')}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>

                        {/* Tags */}
                        {tool.tags && tool.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {tool.tags.slice(0, 5).map((tag, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                            {tool.tags.length > 5 && (
                              <Badge variant="outline" className="text-xs">
                                +{tool.tags.length - 5}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {filteredAndSortedTools.length === 0 && !isLoading && (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No tools found</h3>
            <p className="text-gray-600">
              Try adjusting your search terms or filters to find what you're looking for.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}