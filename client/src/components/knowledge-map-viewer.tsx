import React, { useState, useCallback, useMemo } from 'react';
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  MiniMap,
  ReactFlowProvider,
  Position,
  MarkerType
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Eye, 
  List, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Maximize2,
  Download,
  Share2
} from 'lucide-react';

interface KnowledgeMapNode {
  id: string;
  label: string;
  description: string;
  level: number;
  parentId?: string;
  children: string[];
  position?: { x: number; y: number };
}

interface KnowledgeMapEdge {
  id: string;
  source: string;
  target: string;
  type: 'hierarchy' | 'relation';
}

interface KnowledgeMap {
  nodes: KnowledgeMapNode[];
  edges: KnowledgeMapEdge[];
  metadata: {
    title: string;
    summary: string;
    totalNodes: number;
    maxDepth: number;
    contentType: string;
    source: string;
  };
}

interface OutlineNode {
  id: string;
  title: string;
  description: string;
  level: number;
  children: OutlineNode[];
}

interface KnowledgeMapViewerProps {
  knowledgeMap: KnowledgeMap;
  onNodeSelect?: (nodeId: string) => void;
  className?: string;
}

// Custom node component for mind map
const CustomMindMapNode = ({ data }: { data: any }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  return (
    <div className={`px-4 py-2 shadow-md rounded-lg border-2 bg-white min-w-[180px] max-w-[280px] ${
      data.level === 0 ? 'border-blue-500 bg-blue-50' :
      data.level === 1 ? 'border-green-500 bg-green-50' :
      data.level === 2 ? 'border-yellow-500 bg-yellow-50' :
      'border-gray-300 bg-gray-50'
    }`}>
      <div className="font-semibold text-sm text-gray-900 mb-1">
        {data.label}
      </div>
      
      {data.level > 0 && (
        <Badge variant="outline" className="text-xs mb-2">
          Level {data.level}
        </Badge>
      )}
      
      <div className="text-xs text-gray-600 leading-relaxed">
        {isExpanded ? data.description : `${data.description.substring(0, 60)}...`}
      </div>
      
      {data.description.length > 60 && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-xs text-blue-600 hover:text-blue-800 mt-1"
        >
          {isExpanded ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  );
};

const nodeTypes = {
  mindMapNode: CustomMindMapNode,
};

export function KnowledgeMapViewer({ knowledgeMap, onNodeSelect, className }: KnowledgeMapViewerProps) {
  const [activeView, setActiveView] = useState<'mindmap' | 'outline'>('mindmap');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Convert knowledge map nodes to ReactFlow nodes
  const reactFlowNodes: Node[] = useMemo(() => {
    return knowledgeMap.nodes.map(node => ({
      id: node.id,
      type: 'mindMapNode',
      position: node.position || { x: 0, y: 0 },
      data: {
        label: node.label,
        description: node.description,
        level: node.level,
        parentId: node.parentId,
        children: node.children
      },
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
    }));
  }, [knowledgeMap.nodes]);

  // Convert knowledge map edges to ReactFlow edges
  const reactFlowEdges: Edge[] = useMemo(() => {
    return knowledgeMap.edges.map(edge => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'smoothstep',
      animated: true,
      style: { 
        stroke: edge.type === 'hierarchy' ? '#94a3b8' : '#3b82f6',
        strokeWidth: 2
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: edge.type === 'hierarchy' ? '#94a3b8' : '#3b82f6',
      },
    }));
  }, [knowledgeMap.edges]);

  const [nodes, setNodes, onNodesChange] = useNodesState(reactFlowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(reactFlowEdges);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
    onNodeSelect?.(node.id);
  }, [onNodeSelect]);

  // Convert knowledge map to outline structure
  const convertToOutline = useCallback((): OutlineNode[] => {
    const nodeMap = new Map(knowledgeMap.nodes.map(node => [node.id, node]));
    const outline: OutlineNode[] = [];

    const buildOutlineNode = (nodeId: string): OutlineNode => {
      const node = nodeMap.get(nodeId)!;
      return {
        id: node.id,
        title: node.label,
        description: node.description,
        level: node.level,
        children: node.children.map(childId => buildOutlineNode(childId))
      };
    };

    // Find root nodes (level 0 or nodes without parents)
    const rootNodes = knowledgeMap.nodes.filter(node => node.level === 0 || !node.parentId);
    rootNodes.forEach(node => {
      outline.push(buildOutlineNode(node.id));
    });

    return outline;
  }, [knowledgeMap]);

  const OutlineView = ({ nodes }: { nodes: OutlineNode[] }) => {
    const renderOutlineNode = (node: OutlineNode, depth = 0) => (
      <div key={node.id} className={`ml-${depth * 4} mb-2`}>
        <div 
          className={`p-3 rounded-lg border cursor-pointer transition-colors ${
            selectedNodeId === node.id ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:bg-gray-50'
          }`}
          onClick={() => setSelectedNodeId(node.id)}
        >
          <div className="font-semibold text-sm text-gray-900 mb-1">
            {node.title}
          </div>
          <div className="text-xs text-gray-600">
            {node.description}
          </div>
          <Badge variant="outline" className="text-xs mt-2">
            Level {node.level}
          </Badge>
        </div>
        {node.children.length > 0 && (
          <div className="mt-2">
            {node.children.map(child => renderOutlineNode(child, depth + 1))}
          </div>
        )}
      </div>
    );

    return (
      <ScrollArea className="h-full">
        <div className="p-4">
          {nodes.map(node => renderOutlineNode(node))}
        </div>
      </ScrollArea>
    );
  };

  return (
    <div className={`h-full flex flex-col ${className}`}>
      {/* Header */}
      <div className="p-4 border-b bg-white">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {knowledgeMap.metadata.title}
            </h2>
            <p className="text-sm text-gray-600">
              {knowledgeMap.metadata.summary}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {knowledgeMap.metadata.contentType.toUpperCase()}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {knowledgeMap.metadata.totalNodes} nodes
            </Badge>
          </div>
        </div>

        {/* View Toggle */}
        <Tabs value={activeView} onValueChange={(value) => setActiveView(value as 'mindmap' | 'outline')}>
          <div className="flex items-center justify-between">
            <TabsList className="grid w-[400px] grid-cols-2">
              <TabsTrigger value="mindmap" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Mind Map View
              </TabsTrigger>
              <TabsTrigger value="outline" className="flex items-center gap-2">
                <List className="h-4 w-4" />
                Outline View
              </TabsTrigger>
            </TabsList>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              <Button variant="outline" size="sm">
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
        </Tabs>
      </div>

      {/* Main Content */}
      <div className="flex-1">
        {activeView === 'mindmap' ? (
          <ReactFlowProvider>
            <div className="h-full w-full">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onNodeClick={onNodeClick}
                nodeTypes={nodeTypes}
                fitView
                attributionPosition="bottom-left"
                className="bg-gray-50"
              >
                <Controls className="!bottom-4 !left-4" />
                <MiniMap 
                  className="!bottom-4 !right-4"
                  nodeColor={(node) => {
                    switch (node.data.level) {
                      case 0: return '#3b82f6';
                      case 1: return '#10b981';
                      case 2: return '#f59e0b';
                      default: return '#6b7280';
                    }
                  }}
                />
                <Background variant="dots" gap={12} size={1} />
              </ReactFlow>
            </div>
          </ReactFlowProvider>
        ) : (
          <OutlineView nodes={convertToOutline()} />
        )}
      </div>

      {/* Selected Node Details */}
      {selectedNodeId && (
        <div className="border-t bg-white p-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Node Details</CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const selectedNode = knowledgeMap.nodes.find(n => n.id === selectedNodeId);
                return selectedNode ? (
                  <div>
                    <div className="font-medium text-sm mb-2">{selectedNode.label}</div>
                    <div className="text-xs text-gray-600 mb-2">{selectedNode.description}</div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        Level {selectedNode.level}
                      </Badge>
                      {selectedNode.children.length > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          {selectedNode.children.length} children
                        </Badge>
                      )}
                    </div>
                  </div>
                ) : null;
              })()}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}