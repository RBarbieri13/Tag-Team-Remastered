import React, { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Share, ZoomIn, ZoomOut, RotateCcw, Maximize2 } from 'lucide-react';

// Helper function to fetch graph data
const fetchGraphData = async () => {
  const res = await fetch('/api/graph-data');
  if (!res.ok) throw new Error('Network response was not ok');
  return res.json();
};

// Helper function to fetch graph stats
const fetchGraphStats = async () => {
  const res = await fetch('/api/graph-stats');
  if (!res.ok) throw new Error('Network response was not ok');
  return res.json();
};

export const KnowledgeGraphView = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [layoutType, setLayoutType] = useState<string>('cose');

  // Fetch the graph data using TanStack Query
  const { data: graphData, isLoading, error } = useQuery({
    queryKey: ['knowledgeGraph'],
    queryFn: fetchGraphData,
    refetchInterval: 10000, // Refetch every 10 seconds
  });

  // Fetch graph statistics
  const { data: stats } = useQuery({
    queryKey: ['graphStats'],
    queryFn: fetchGraphStats,
    refetchInterval: 10000,
  });

  useEffect(() => {
    // Only run if we have a container and data
    if (containerRef.current && graphData?.elements) {
      // Clear existing cytoscape instance
      if (cyRef.current) {
        cyRef.current.destroy();
      }

      const cy = cytoscape({
        container: containerRef.current,
        elements: graphData.elements,
        layout: { 
          name: layoutType,
          animate: true,
          animationDuration: 500,
          spacingFactor: 1.5,
          padding: 30,
        },
        style: [
          // Node styles
          { 
            selector: 'node', 
            style: { 
              'label': 'data(label)', 
              'font-size': '12px',
              'text-valign': 'center',
              'text-halign': 'center',
              'background-color': '#e2e8f0',
              'border-color': '#94a3b8',
              'border-width': 2,
              'width': 60,
              'height': 60,
              'font-weight': 'bold',
              'color': '#334155'
            } 
          },
          // Knowledge Item nodes
          { 
            selector: 'node[type="KnowledgeItem"]', 
            style: { 
              'background-color': '#3b82f6', 
              'border-color': '#1d4ed8',
              'color': '#ffffff',
              'shape': 'round-rectangle',
              'width': 80,
              'height': 40,
            } 
          },
          // Company nodes
          { 
            selector: 'node[type="Company"]', 
            style: { 
              'background-color': '#10b981', 
              'border-color': '#047857',
              'color': '#ffffff',
              'shape': 'round-rectangle',
              'width': 70,
              'height': 35,
            } 
          },
          // Category nodes
          { 
            selector: 'node[type="Category"]', 
            style: { 
              'background-color': '#f59e0b', 
              'border-color': '#d97706',
              'color': '#ffffff',
              'shape': 'diamond',
              'width': 60,
              'height': 60,
            } 
          },
          // Tag nodes
          { 
            selector: 'node[type="Tag"]', 
            style: { 
              'background-color': '#8b5cf6', 
              'border-color': '#7c3aed',
              'color': '#ffffff',
              'shape': 'ellipse',
              'width': 50,
              'height': 30,
            } 
          },
          // Edge styles
          { 
            selector: 'edge', 
            style: { 
              'width': 2, 
              'line-color': '#64748b', 
              'curve-style': 'bezier',
              'target-arrow-shape': 'triangle',
              'target-arrow-color': '#64748b',
              'arrow-scale': 1.2,
            } 
          },
          // Specific relationship styles
          { 
            selector: 'edge[label="CREATED_BY"]', 
            style: { 
              'line-color': '#10b981', 
              'target-arrow-color': '#10b981',
              'line-style': 'dashed' 
            } 
          },
          { 
            selector: 'edge[label="IS_A"]', 
            style: { 
              'line-color': '#f59e0b', 
              'target-arrow-color': '#f59e0b',
            } 
          },
          { 
            selector: 'edge[label="HAS_TAG"]', 
            style: { 
              'line-color': '#8b5cf6', 
              'target-arrow-color': '#8b5cf6',
              'line-style': 'dotted' 
            } 
          },
          { 
            selector: 'edge[label="SIMILAR_TO"]', 
            style: { 
              'line-color': '#ef4444', 
              'target-arrow-color': '#ef4444',
              'line-style': 'solid',
              'width': 3,
            } 
          },
          // Hover effects
          { 
            selector: 'node:selected', 
            style: { 
              'border-width': 4,
              'border-color': '#1d4ed8',
              'background-color': '#dbeafe',
            } 
          },
        ],
        minZoom: 0.1,
        maxZoom: 3,
        wheelSensitivity: 0.1,
      });

      // Add click handlers
      cy.on('tap', 'node', (event) => {
        const node = event.target;
        const nodeData = node.data();
        setSelectedNode(nodeData);
        console.log(`Selected node: ${nodeData.label}`, nodeData);
      });

      // Add hover effects
      cy.on('mouseover', 'node', (event) => {
        const node = event.target;
        node.style('cursor', 'pointer');
      });

      cy.on('tap', (event) => {
        // If clicking on background, deselect
        if (event.target === cy) {
          setSelectedNode(null);
        }
      });

      cyRef.current = cy;
    }
  }, [graphData, layoutType]); // Re-run effect when data or layout changes

  const changeLayout = (newLayout: string) => {
    setLayoutType(newLayout);
    if (cyRef.current) {
      cyRef.current.layout({ 
        name: newLayout, 
        animate: true,
        animationDuration: 500,
        spacingFactor: 1.5,
        padding: 30,
      }).run();
    }
  };

  const resetView = () => {
    if (cyRef.current) {
      cyRef.current.fit();
      cyRef.current.center();
    }
  };

  const zoomIn = () => {
    if (cyRef.current) {
      cyRef.current.zoom(cyRef.current.zoom() * 1.2);
    }
  };

  const zoomOut = () => {
    if (cyRef.current) {
      cyRef.current.zoom(cyRef.current.zoom() * 0.8);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <div className="text-lg font-semibold">Loading Knowledge Web...</div>
          <div className="text-sm text-gray-500">Building graph visualization</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Card className="w-96">
          <CardHeader>
            <CardTitle className="text-red-600">Graph Error</CardTitle>
            <CardDescription>
              Unable to load the knowledge graph. This may be because the graph database is not available.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Error: {(error as Error).message}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex">
      {/* Main Graph Container */}
      <div className="flex-1 relative">
        {/* Controls */}
        <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
          <Card className="p-3">
            <div className="flex flex-wrap gap-2">
              <Button 
                size="sm" 
                variant={layoutType === 'cose' ? 'default' : 'outline'}
                onClick={() => changeLayout('cose')}
              >
                Force Layout
              </Button>
              <Button 
                size="sm" 
                variant={layoutType === 'breadthfirst' ? 'default' : 'outline'}
                onClick={() => changeLayout('breadthfirst')}
              >
                Hierarchy
              </Button>
              <Button 
                size="sm" 
                variant={layoutType === 'circle' ? 'default' : 'outline'}
                onClick={() => changeLayout('circle')}
              >
                Circle
              </Button>
              <Button 
                size="sm" 
                variant={layoutType === 'grid' ? 'default' : 'outline'}
                onClick={() => changeLayout('grid')}
              >
                Grid
              </Button>
            </div>
          </Card>

          <Card className="p-3">
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={zoomIn}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={zoomOut}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={resetView}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        </div>

        {/* Stats Panel */}
        {stats && (
          <div className="absolute top-4 right-4 z-10">
            <Card className="p-3 w-64">
              <CardHeader className="p-0 pb-2">
                <CardTitle className="text-sm">Graph Statistics</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span>Total Nodes:</span>
                    <Badge variant="secondary">{stats.totalNodes}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Relationships:</span>
                    <Badge variant="secondary">{stats.totalRelationships}</Badge>
                  </div>
                  {Object.entries(stats.nodeTypes || {}).map(([type, count]) => (
                    <div key={type} className="flex justify-between">
                      <span>{type}s:</span>
                      <Badge variant="outline">{count as number}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Graph Canvas */}
        <div 
          ref={containerRef} 
          className="w-full h-full bg-gradient-to-br from-slate-50 to-slate-100"
        />
      </div>

      {/* Side Panel for Selected Node */}
      {selectedNode && (
        <div className="w-80 bg-white border-l border-gray-200 p-4 overflow-y-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{selectedNode.label}</CardTitle>
              <CardDescription>
                <Badge variant="outline">{selectedNode.type}</Badge>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                {selectedNode.description && (
                  <div>
                    <span className="font-semibold">Description:</span>
                    <p className="mt-1 text-gray-600">{selectedNode.description}</p>
                  </div>
                )}
                {selectedNode.url && (
                  <div>
                    <span className="font-semibold">URL:</span>
                    <a 
                      href={selectedNode.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="block mt-1 text-blue-600 hover:underline break-all"
                    >
                      {selectedNode.url}
                    </a>
                  </div>
                )}
                {selectedNode.pgId && (
                  <div>
                    <span className="font-semibold">Knowledge Item ID:</span>
                    <p className="mt-1">{selectedNode.pgId}</p>
                  </div>
                )}
                
                <div className="pt-2">
                  <span className="font-semibold">Node Properties:</span>
                  <div className="mt-1 space-y-1">
                    {Object.entries(selectedNode)
                      .filter(([key]) => !['id', 'label', 'type'].includes(key))
                      .map(([key, value]) => (
                        <div key={key} className="text-xs">
                          <span className="text-gray-500">{key}:</span>
                          <span className="ml-2">{String(value)}</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};