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
  const processedTools = useMemo(() => {
    let filtered = [...tools];

    // Sort tools
    filtered.sort((a, b) => {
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

    return filtered;
  }, [tools, sortBy]);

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

  const ToolCard = ({ tool }: { tool: AiTool }) => (
    <Card className="group hover:shadow-lg transition-all duration-200 border-gray-200 hover:border-indigo-300 bg-white">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <Avatar className="w-10 h-10 border">
            <AvatarImage src={getThumbnail(tool)} alt="" />
            <AvatarFallback className="bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-600 text-sm font-medium">
              {tool.title.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-indigo-600 transition-colors">
              {tool.title}
            </CardTitle>
            {tool.folder && (
              <div className="flex items-center gap-1 mt-1">
                <Folder className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-500">{tool.folder}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            {tool.favorite && <Heart className="w-4 h-4 text-red-500 fill-current" />}
            <Button
              variant="ghost"
              size="sm"
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 h-auto"
              onClick={() => window.open(tool.url, '_blank')}
            >
              <ExternalLink className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {tool.excerpt && (
          <p className="text-sm text-gray-600 line-clamp-3 mb-3">{tool.excerpt}</p>
        )}
        
        <div className="space-y-2">
          {tool.tags && tool.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tool.tags.slice(0, 3).map((tag, index) => (
                <Badge 
                  key={index} 
                  variant="secondary" 
                  className="text-xs bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                >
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
          
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatDate(tool.created)}
            </div>
            {tool.highlights && (
              <div className="flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Highlights</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const ToolListItem = ({ tool }: { tool: AiTool }) => (
    <Card className="group hover:shadow-md transition-all duration-200 border-gray-200 hover:border-indigo-300 bg-white">
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <Avatar className="w-12 h-12 border">
            <AvatarImage src={getThumbnail(tool)} alt="" />
            <AvatarFallback className="bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-600 font-medium">
              {tool.title.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                  {tool.title}
                </h3>
                {tool.excerpt && (
                  <p className="text-sm text-gray-600 line-clamp-2 mt-1">{tool.excerpt}</p>
                )}
              </div>
              
              <div className="flex items-center gap-2 ml-4">
                {tool.favorite && <Heart className="w-4 h-4 text-red-500 fill-current" />}
                <Button
                  variant="ghost"
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => window.open(tool.url, '_blank')}
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            <div className="flex items-center gap-4 mt-3">
              {tool.folder && (
                <div className="flex items-center gap-1">
                  <Folder className="w-3 h-3 text-gray-400" />
                  <span className="text-xs text-gray-500">{tool.folder}</span>
                </div>
              )}
              
              <div className="flex items-center gap-1">
                <Calendar className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-500">{formatDate(tool.created)}</span>
              </div>
              
              {tool.tags && tool.tags.length > 0 && (
                <div className="flex items-center gap-1">
                  <Tag className="w-3 h-3 text-gray-400" />
                  <div className="flex gap-1">
                    {tool.tags.slice(0, 2).map((tag, index) => (
                      <Badge 
                        key={index} 
                        variant="secondary" 
                        className="text-xs bg-indigo-50 text-indigo-600"
                      >
                        {tag}
                      </Badge>
                    ))}
                    {tool.tags.length > 2 && (
                      <Badge variant="outline" className="text-xs">
                        +{tool.tags.length - 2}
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 rounded"></div>
            ))}
          </div>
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
                  onChange={(e) => setSearchQuery(e.target.value)}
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
              
              <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created">Latest</SelectItem>
                  <SelectItem value="title">Title</SelectItem>
                  <SelectItem value="folder">Folder</SelectItem>
                </SelectContent>
              </Select>
              
              <div className="flex border rounded">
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

      {/* Tools Display */}
      <div className="space-y-4">
        {processedTools.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No tools found</h3>
              <p className="text-gray-600">
                Try adjusting your search or filter criteria.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {processedTools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {processedTools.map((tool) => (
                  <ToolListItem key={tool.id} tool={tool} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}