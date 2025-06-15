import React, { useCallback, useMemo, useState } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  Handle,
  Position,
  NodeProps,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChevronDown, ChevronRight, Brain, List, Map, Lightbulb } from 'lucide-react';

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

interface KnowledgeMapViewerProps {
  knowledgeMap: KnowledgeMap;
  onNodeSelect?: (nodeId: string) => void;
  className?: string;
}

// Custom node component for the mind map
const CustomNode: React.FC<NodeProps> = ({ data, selected }) => {
  const { label, description, level } = data;
  
  const getNodeColor = (level: number) => {
    const colors = [
      'bg-blue-100 border-blue-300 text-blue-900',
      'bg-green-100 border-green-300 text-green-900',
      'bg-purple-100 border-purple-300 text-purple-900',
      'bg-orange-100 border-orange-300 text-orange-900',
      'bg-pink-100 border-pink-300 text-pink-900',
    ];
    return colors[level % colors.length];
  };

  const getNodeSize = (level: number) => {
    if (level === 0) return 'text-sm font-bold min-w-[200px]';
    if (level === 1) return 'text-xs font-medium min-w-[160px]';
    return 'text-xs min-w-[120px]';
  };

  return (
    <div className={`
      rounded-lg border-2 p-3 shadow-md transition-all duration-200
      ${getNodeColor(level)}
      ${selected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
      ${getNodeSize(level)}
      max-w-[250px]
    `}>
      <Handle type="target" position={Position.Top} className="opacity-0" />
      
      <div className="text-center">
        <div className="font-medium mb-1 break-words">
          {label}
        </div>
        {description && (
          <div className="text-xs opacity-75 break-words">
            {description.length > 60 ? `${description.substring(0, 60)}...` : description}
          </div>
        )}
      </div>
      
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
    </div>
  );
};

// Outline view component
const OutlineView: React.FC<{ nodes: KnowledgeMapNode[]; onNodeSelect?: (nodeId: string) => void }> = ({ 
  nodes, 
  onNodeSelect 
}) => {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['root']));
  
  const toggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };
  
  const renderNode = (node: KnowledgeMapNode, depth: number = 0) => {
    const hasChildren = node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);
    const childNodes = nodes.filter(n => node.children.includes(n.id));
    
    return (
      <div key={node.id} className="mb-2">
        <div 
          className="flex items-start gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
          style={{ marginLeft: `${depth * 20}px` }}
          onClick={() => onNodeSelect?.(node.id)}
        >
          {hasChildren && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleNode(node.id);
              }}
              className="flex-shrink-0 mt-0.5"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
            </button>
          )}
          {!hasChildren && <div className="w-4" />}
          
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm text-gray-900 break-words">
              {node.label}
            </div>
            {node.description && (
              <div className="text-xs text-gray-600 mt-1 break-words">
                {node.description}
              </div>
            )}
          </div>
          
          <Badge variant="secondary" className="text-xs flex-shrink-0">
            L{node.level}
          </Badge>
        </div>
        
        {hasChildren && isExpanded && (
          <div className="ml-4">
            {childNodes.map(childNode => renderNode(childNode, depth + 1))}
          </div>
        )}
      </div>
    );
  };
  
  const rootNodes = nodes.filter(node => node.level === 0);
  
  return (
    <ScrollArea className="h-full">
      <div className="p-4">
        {rootNodes.map(node => renderNode(node))}
      </div>
    </ScrollArea>
  );
};

export const KnowledgeMapViewer: React.FC<KnowledgeMapViewerProps> = ({ 
  knowledgeMap, 
  onNodeSelect,
  className = ""
}) => {
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  // Convert knowledge map nodes to ReactFlow nodes
  const flowNodes = useMemo(() => {
    return knowledgeMap.nodes.map((node): Node => ({
      id: node.id,
      type: 'custom',
      position: node.position || { x: 0, y: 0 },
      data: {
        label: node.label,
        description: node.description,
        level: node.level,
      },
    }));
  }, [knowledgeMap.nodes]);

  // Convert knowledge map edges to ReactFlow edges
  const flowEdges = useMemo(() => {
    return knowledgeMap.edges.map((edge): Edge => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'smoothstep',
      animated: edge.type === 'relation',
      style: {
        stroke: edge.type === 'hierarchy' ? '#94a3b8' : '#3b82f6',
        strokeWidth: edge.type === 'hierarchy' ? 2 : 1,
      },
    }));
  }, [knowledgeMap.edges]);

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    setSelectedNode(node.id);
    onNodeSelect?.(node.id);
  }, [onNodeSelect]);

  const nodeTypes = useMemo(() => ({ custom: CustomNode }), []);

  const selectedNodeData = knowledgeMap.nodes.find(n => n.id === selectedNode);

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="flex-shrink-0 p-4 border-b bg-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Brain className="h-5 w-5 text-blue-600" />
              {knowledgeMap.metadata.title}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {knowledgeMap.metadata.summary}
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <div className="flex items-center gap-1">
              <Map className="h-4 w-4" />
              {knowledgeMap.metadata.totalNodes} nodes
            </div>
            <div className="flex items-center gap-1">
              <Lightbulb className="h-4 w-4" />
              {knowledgeMap.metadata.maxDepth} levels
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex">
        {/* Main visualization area */}
        <div className="flex-1">
          <Tabs defaultValue="mindmap" className="h-full flex flex-col">
            <TabsList className="flex-shrink-0 mx-4 mt-2">
              <TabsTrigger value="mindmap" className="flex items-center gap-2">
                <Map className="h-4 w-4" />
                Mind Map
              </TabsTrigger>
              <TabsTrigger value="outline" className="flex items-center gap-2">
                <List className="h-4 w-4" />
                Outline
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="mindmap" className="flex-1 mt-0">
              <div className="h-full">
                <ReactFlow
                  nodes={nodes}
                  edges={edges}
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChange}
                  onConnect={onConnect}
                  onNodeClick={onNodeClick}
                  nodeTypes={nodeTypes}
                  fitView
                  fitViewOptions={{ padding: 50 }}
                >
                  <Controls className="bg-white border border-gray-200" />
                  <MiniMap 
                    className="bg-white border border-gray-200" 
                    nodeColor="#3b82f6"
                  />
                  <Background gap={12} size={1} color="#e5e7eb" />
                </ReactFlow>
              </div>
            </TabsContent>
            
            <TabsContent value="outline" className="flex-1 mt-0">
              <OutlineView 
                nodes={knowledgeMap.nodes} 
                onNodeSelect={(nodeId) => {
                  setSelectedNode(nodeId);
                  onNodeSelect?.(nodeId);
                }}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* Side panel for selected node details */}
        {selectedNodeData && (
          <div className="w-80 border-l bg-gray-50 flex-shrink-0">
            <Card className="h-full rounded-none border-0">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Brain className="h-4 w-4 text-blue-600" />
                  Node Details
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-4">
                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-1">Title</div>
                    <div className="text-sm text-gray-900 break-words">
                      {selectedNodeData.label}
                    </div>
                  </div>
                  
                  {selectedNodeData.description && (
                    <div>
                      <div className="text-sm font-medium text-gray-700 mb-1">Description</div>
                      <div className="text-sm text-gray-600 break-words">
                        {selectedNodeData.description}
                      </div>
                    </div>
                  )}
                  
                  <Separator />
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="font-medium text-gray-700">Level</div>
                      <Badge variant="secondary" className="mt-1">
                        {selectedNodeData.level}
                      </Badge>
                    </div>
                    <div>
                      <div className="font-medium text-gray-700">Children</div>
                      <div className="text-gray-600 mt-1">
                        {selectedNodeData.children.length}
                      </div>
                    </div>
                  </div>
                  
                  {selectedNodeData.children.length > 0 && (
                    <div>
                      <div className="text-sm font-medium text-gray-700 mb-2">Child Nodes</div>
                      <div className="space-y-1">
                        {selectedNodeData.children.map(childId => {
                          const childNode = knowledgeMap.nodes.find(n => n.id === childId);
                          return childNode ? (
                            <Button
                              key={childId}
                              variant="ghost"
                              size="sm"
                              className="w-full justify-start text-left h-auto p-2"
                              onClick={() => {
                                setSelectedNode(childId);
                                onNodeSelect?.(childId);
                              }}
                            >
                              <div className="text-xs break-words">
                                {childNode.label}
                              </div>
                            </Button>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};