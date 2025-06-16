import { useCallback, useEffect, useState } from 'react';
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  useNodesState,
  useEdgesState,
  Connection,
  NodeTypes,
  Background,
  Controls,
  MiniMap,
  Panel,
  ReactFlowProvider,
  Position
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ZoomIn, ZoomOut, Maximize2, Download, RefreshCw } from 'lucide-react';

interface OutlineNode {
  id: string;
  title: string;
  description: string;
  level: number;
  children: OutlineNode[];
}

interface OutlineTree {
  root: OutlineNode;
  metadata: {
    totalNodes: number;
    maxDepth: number;
    generatedAt: string;
    sourceType: string;
    processingTime?: number;
  };
}

interface InteractiveMindMapProps {
  outlineTree: OutlineTree;
  className?: string;
}

// Custom node component for mind map nodes
function MindMapNode({ data }: { data: any }) {
  const getLevelColor = (level: number) => {
    const colors = [
      'bg-purple-100 border-purple-300 text-purple-800', // Root
      'bg-blue-100 border-blue-300 text-blue-800',       // Level 1
      'bg-green-100 border-green-300 text-green-800',    // Level 2
      'bg-orange-100 border-orange-300 text-orange-800', // Level 3
      'bg-pink-100 border-pink-300 text-pink-800'        // Level 4+
    ];
    return colors[Math.min(level, colors.length - 1)];
  };

  const nodeSize = data.level === 0 ? 'large' : data.level === 1 ? 'medium' : 'small';
  
  return (
    <div 
      className={`
        rounded-lg border-2 p-3 shadow-lg transition-all duration-200 hover:shadow-xl
        ${getLevelColor(data.level)}
        ${nodeSize === 'large' ? 'min-w-48 max-w-64' : 
          nodeSize === 'medium' ? 'min-w-40 max-w-52' : 'min-w-32 max-w-44'}
      `}
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className={`font-semibold leading-tight ${
          nodeSize === 'large' ? 'text-lg' : 
          nodeSize === 'medium' ? 'text-base' : 'text-sm'
        }`}>
          {data.label}
        </h3>
        <Badge variant="outline" className="text-xs">
          L{data.level}
        </Badge>
      </div>
      
      {data.description && (
        <p className={`text-xs text-gray-600 leading-relaxed ${
          nodeSize === 'large' ? 'line-clamp-3' : 'line-clamp-2'
        }`}>
          {data.description}
        </p>
      )}
      
      {data.children > 0 && (
        <div className="mt-2 flex items-center gap-1">
          <div className="h-1.5 w-1.5 bg-current rounded-full opacity-50"></div>
          <span className="text-xs opacity-75">{data.children} subtopics</span>
        </div>
      )}
    </div>
  );
}

const nodeTypes: NodeTypes = {
  mindMapNode: MindMapNode,
};

export function InteractiveMindMap({ outlineTree, className = '' }: InteractiveMindMapProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Convert outline tree to ReactFlow nodes and edges
  const convertOutlineToFlow = useCallback(() => {
    const flowNodes: Node[] = [];
    const flowEdges: Edge[] = [];
    let nodeIdCounter = 0;

    const processNode = (
      outlineNode: OutlineNode, 
      parentId: string | null = null,
      x: number = 0,
      y: number = 0,
      level: number = 0
    ) => {
      const nodeId = `node-${nodeIdCounter++}`;
      
      // Calculate node positioning using hierarchical layout
      const horizontalSpacing = 280;
      const verticalSpacing = 120;
      
      // Create ReactFlow node
      const flowNode: Node = {
        id: nodeId,
        type: 'mindMapNode',
        position: { x, y },
        data: {
          label: outlineNode.title,
          description: outlineNode.description,
          level: outlineNode.level,
          children: outlineNode.children.length,
          originalId: outlineNode.id
        },
        draggable: true,
        selectable: true,
      };

      flowNodes.push(flowNode);

      // Create edge to parent if exists
      if (parentId) {
        const edge: Edge = {
          id: `edge-${parentId}-${nodeId}`,
          source: parentId,
          target: nodeId,
          type: 'smoothstep',
          animated: false,
          style: {
            strokeWidth: level === 0 ? 3 : level === 1 ? 2 : 1,
            stroke: level === 0 ? '#8b5cf6' : level === 1 ? '#3b82f6' : '#6b7280',
          },
          sourceHandle: 'bottom',
          targetHandle: 'top',
        };
        flowEdges.push(edge);
      }

      // Process children with improved positioning
      if (outlineNode.children.length > 0) {
        const childrenCount = outlineNode.children.length;
        const startX = x - ((childrenCount - 1) * horizontalSpacing) / 2;
        
        outlineNode.children.forEach((child, index) => {
          const childX = startX + (index * horizontalSpacing);
          const childY = y + verticalSpacing;
          
          processNode(child, nodeId, childX, childY, level + 1);
        });
      }
    };

    // Start with root node at center
    processNode(outlineTree.root, null, 0, 0, 0);

    return { nodes: flowNodes, edges: flowEdges };
  }, [outlineTree]);

  // Initialize the flow when outline changes
  useEffect(() => {
    setIsLoading(true);
    
    setTimeout(() => {
      const { nodes: newNodes, edges: newEdges } = convertOutlineToFlow();
      setNodes(newNodes);
      setEdges(newEdges);
      setIsLoading(false);
    }, 100);
  }, [outlineTree, convertOutlineToFlow, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const fitView = useCallback(() => {
    // This will be handled by ReactFlow instance
  }, []);

  const downloadImage = () => {
    // Implementation for downloading the mind map as an image
    console.log('Download feature would be implemented here');
  };

  const regenerateLayout = () => {
    const { nodes: newNodes, edges: newEdges } = convertOutlineToFlow();
    setNodes(newNodes);
    setEdges(newEdges);
  };

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center h-96 ${className}`}>
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2 text-purple-600" />
          <p className="text-sm text-gray-600">Generating mind map visualization...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`h-96 w-full border rounded-lg overflow-hidden ${className}`}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{
          padding: 0.2,
          includeHiddenNodes: false,
        }}
        minZoom={0.1}
        maxZoom={2}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
      >
        <Background color="#f1f5f9" gap={20} />
        
        <Controls className="bg-white border border-gray-200 rounded-lg shadow-sm">
          <button 
            onClick={fitView}
            className="react-flow__controls-button"
            title="Fit to view"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </Controls>
        
        <MiniMap 
          className="bg-white border border-gray-200 rounded-lg"
          nodeColor={(node) => {
            const level = node.data?.level || 0;
            const colors = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
            return colors[Math.min(level, colors.length - 1)];
          }}
          maskColor="rgba(255, 255, 255, 0.8)"
          position="bottom-right"
        />
        
        <Panel position="top-right" className="space-x-2">
          <Button
            size="sm"
            variant="outline"
            onClick={regenerateLayout}
            className="bg-white"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            Regenerate
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={downloadImage}
            className="bg-white"
          >
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>
        </Panel>
        
        <Panel position="top-left">
          <Card className="w-64 bg-white/95 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                Mind Map Overview
                <Badge variant="secondary" className="text-xs">
                  {outlineTree.metadata.sourceType.toUpperCase()}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-gray-500">Nodes:</span>
                  <span className="font-semibold ml-1">{outlineTree.metadata.totalNodes}</span>
                </div>
                <div>
                  <span className="text-gray-500">Depth:</span>
                  <span className="font-semibold ml-1">{outlineTree.metadata.maxDepth}</span>
                </div>
              </div>
              {outlineTree.metadata.processingTime && (
                <div className="text-xs">
                  <span className="text-gray-500">Generated in:</span>
                  <span className="font-semibold ml-1">{outlineTree.metadata.processingTime}ms</span>
                </div>
              )}
            </CardContent>
          </Card>
        </Panel>
      </ReactFlow>
    </div>
  );
}

// Wrapper component with ReactFlowProvider
export function InteractiveMindMapWrapper(props: InteractiveMindMapProps) {
  return (
    <ReactFlowProvider>
      <InteractiveMindMap {...props} />
    </ReactFlowProvider>
  );
}