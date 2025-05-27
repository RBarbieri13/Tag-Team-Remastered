import { useState, useCallback, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import ForceGraph2D from "react-force-graph-2d";
import { ShareIcon, AdjustmentsHorizontalIcon, InformationCircleIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { EyeIcon, LinkIcon, CpuChipIcon } from "@heroicons/react/24/solid";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";

interface GraphNode {
  id: string;
  label: string;
  category: string;
  url: string;
  description?: string;
  company?: string;
  tags: string[];
  status: string;
  size: number;
  color: string;
  x?: number;
  y?: number;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  weight: number;
  type: 'semantic' | 'category' | 'tag';
  label?: string;
}

interface KnowledgeWebData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  stats: {
    totalNodes: number;
    totalEdges: number;
    categories: string[];
    clusters: number;
  };
}

export default function KnowledgeWeb() {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [edgeTypeFilter, setEdgeTypeFilter] = useState("all");
  const graphRef = useRef<any>();

  // Fetch knowledge web data
  const { data: webData, isLoading, error } = useQuery({
    queryKey: ['/api/knowledge-web/data'],
    queryFn: () => apiRequest('/api/knowledge-web/data'),
  });

  // Filter data based on search and filters
  const filteredData = useCallback(() => {
    if (!webData) return { nodes: [], edges: [] };

    let filteredNodes = webData.nodes;
    let filteredEdges = webData.edges;

    // Filter by search term
    if (searchTerm) {
      filteredNodes = filteredNodes.filter((node: GraphNode) =>
        node.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        node.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (node.company && node.company.toLowerCase().includes(searchTerm.toLowerCase())) ||
        node.tags.some((tag: string) => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Filter by category
    if (categoryFilter !== "all") {
      filteredNodes = filteredNodes.filter((node: GraphNode) => node.category === categoryFilter);
    }

    // Filter edges by type
    if (edgeTypeFilter !== "all") {
      filteredEdges = filteredEdges.filter((edge: GraphEdge) => edge.type === edgeTypeFilter);
    }

    // Only include edges where both nodes are present
    const nodeIds = new Set(filteredNodes.map((node: GraphNode) => node.id));
    filteredEdges = filteredEdges.filter((edge: GraphEdge) => 
      nodeIds.has(edge.source) && nodeIds.has(edge.target)
    );

    return { nodes: filteredNodes, edges: filteredEdges };
  }, [webData, searchTerm, categoryFilter, edgeTypeFilter]);

  const graphData = filteredData();

  // Handle node click
  const handleNodeClick = useCallback((node: GraphNode) => {
    setSelectedNode(node);
    // Center the graph on the clicked node
    if (graphRef.current) {
      graphRef.current.centerAt(node.x, node.y, 1000);
      graphRef.current.zoom(2, 1000);
    }
  }, []);

  // Handle node hover
  const handleNodeHover = useCallback((node: GraphNode | null) => {
    setHoveredNode(node);
  }, []);

  // Custom node rendering
  const nodeCanvasObject = useCallback((node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
    const label = node.label;
    const fontSize = Math.max(12, node.size / 4);
    ctx.font = `${fontSize}px Arial`;
    
    // Draw node circle
    ctx.fillStyle = node.color;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.size, 0, 2 * Math.PI, false);
    ctx.fill();
    
    // Draw border for selected/hovered nodes
    if (selectedNode?.id === node.id || hoveredNode?.id === node.id) {
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    
    // Draw label
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1f2937';
    ctx.fillText(label, node.x, node.y + node.size + fontSize + 5);
  }, [selectedNode, hoveredNode]);

  // Custom edge rendering
  const linkCanvasObject = useCallback((edge: any, ctx: CanvasRenderingContext2D) => {
    const start = edge.source;
    const end = edge.target;
    
    // Set edge style based on type
    const edgeStyles = {
      semantic: { color: '#6366f1', width: 2, dash: [] },
      category: { color: '#10b981', width: 1.5, dash: [5, 5] },
      tag: { color: '#f59e0b', width: 1, dash: [3, 3] }
    };
    
    const style = edgeStyles[edge.type as keyof typeof edgeStyles] || edgeStyles.semantic;
    
    ctx.strokeStyle = style.color;
    ctx.lineWidth = style.width * (edge.weight || 0.5);
    ctx.setLineDash(style.dash);
    
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.setLineDash([]); // Reset dash
  }, []);

  if (isLoading) {
    return (
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Generating knowledge web...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !webData) {
    return (
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <Card className="text-center py-12">
          <CardContent>
            <ShareIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Knowledge Web Available</h3>
            <p className="text-gray-600 mb-4">
              Add some knowledge items to your database to generate the knowledge web visualization.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg shadow-lg">
            <ShareIcon className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Knowledge Web</h1>
        </div>
        <p className="text-gray-600 text-lg">
          Explore the interconnected relationships between your knowledge items through 
          semantic similarity, shared categories, and common tags.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="shadow-md">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <CpuChipIcon className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Total Nodes</p>
                <p className="text-2xl font-bold text-gray-900">{webData.stats.totalNodes}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <LinkIcon className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Connections</p>
                <p className="text-2xl font-bold text-gray-900">{webData.stats.totalEdges}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <EyeIcon className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Categories</p>
                <p className="text-2xl font-bold text-gray-900">{webData.stats.categories.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <ShareIcon className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Clusters</p>
                <p className="text-2xl font-bold text-gray-900">{webData.stats.clusters}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <Card className="mb-6 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AdjustmentsHorizontalIcon className="w-5 h-5" />
            Visualization Controls
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="w-4 h-4 text-gray-400" />
              </div>
              <Input
                placeholder="Search nodes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 shadow-sm"
              />
            </div>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="shadow-sm">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {webData.stats.categories.map((category: string) => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={edgeTypeFilter} onValueChange={setEdgeTypeFilter}>
              <SelectTrigger className="shadow-sm">
                <SelectValue placeholder="Filter connections" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Connections</SelectItem>
                <SelectItem value="semantic">Semantic Similarity</SelectItem>
                <SelectItem value="category">Same Category</SelectItem>
                <SelectItem value="tag">Shared Tags</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Main Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Graph Visualization */}
        <Card className="lg:col-span-3 shadow-lg border-0">
          <CardContent className="p-0">
            <div className="h-[600px] bg-gray-50 rounded-lg overflow-hidden">
              <ForceGraph2D
                ref={graphRef}
                graphData={graphData}
                nodeCanvasObject={nodeCanvasObject}
                linkCanvasObject={linkCanvasObject}
                onNodeClick={handleNodeClick}
                onNodeHover={handleNodeHover}
                nodeRelSize={1}
                linkDirectionalParticles={2}
                linkDirectionalParticleSpeed={0.005}
                linkDirectionalParticleWidth={2}
                cooldownTicks={100}
                onEngineStop={() => {
                  if (graphRef.current) {
                    graphRef.current.zoomToFit(400);
                  }
                }}
                backgroundColor="#f9fafb"
                width={800}
                height={600}
              />
            </div>
          </CardContent>
        </Card>

        {/* Node Details Panel */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <InformationCircleIcon className="w-5 h-5" />
              Node Details
            </CardTitle>
            <CardDescription>
              Click on a node to view details
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedNode ? (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-lg text-gray-900 mb-2">
                    {selectedNode.label}
                  </h3>
                  <Badge variant="secondary" className="mb-3">
                    {selectedNode.category}
                  </Badge>
                </div>

                {selectedNode.description && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Description</p>
                    <p className="text-sm text-gray-800">{selectedNode.description}</p>
                  </div>
                )}

                {selectedNode.company && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Company</p>
                    <p className="text-sm text-gray-800">{selectedNode.company}</p>
                  </div>
                )}

                <div>
                  <p className="text-sm font-medium text-gray-600 mb-2">Tags</p>
                  <div className="flex flex-wrap gap-1">
                    {selectedNode.tags.slice(0, 6).map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">URL</p>
                  <a 
                    href={selectedNode.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-indigo-600 hover:text-indigo-800 break-all"
                  >
                    {selectedNode.url}
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    Status: {selectedNode.status}
                  </Badge>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <ShareIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">
                  Click on any node in the graph to view its details and connections.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Legend */}
      <Card className="mt-6 shadow-md">
        <CardHeader>
          <CardTitle className="text-sm">Connection Types</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-indigo-600"></div>
              <span>Semantic Similarity</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-green-600 border-dashed border-green-600" style={{borderTopStyle: 'dashed'}}></div>
              <span>Same Category</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-yellow-600" style={{borderTopStyle: 'dotted'}}></div>
              <span>Shared Tags</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}