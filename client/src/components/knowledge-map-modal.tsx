import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Map, Brain, Sparkles } from 'lucide-react';
import { KnowledgeMapViewer } from './knowledge-map-viewer';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { KnowledgeItem } from '@shared/schema';

interface KnowledgeMapModalProps {
  item: KnowledgeItem;
  children?: React.ReactNode;
}

interface KnowledgeMap {
  nodes: Array<{
    id: string;
    label: string;
    description: string;
    level: number;
    parentId?: string;
    children: string[];
    position?: { x: number; y: number };
  }>;
  edges: Array<{
    id: string;
    source: string;
    target: string;
    type: 'hierarchy' | 'relation';
  }>;
  metadata: {
    title: string;
    summary: string;
    totalNodes: number;
    maxDepth: number;
    contentType: string;
    source: string;
  };
}

export function KnowledgeMapModal({ item, children }: KnowledgeMapModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Generate knowledge map mutation
  const generateMapMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/knowledge-items/${item.id}/generate-map`, {
        method: 'POST'
      });
      if (!response.ok) {
        throw new Error('Failed to generate knowledge map');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Knowledge Map Generated",
        description: "Your interactive knowledge map is ready to explore."
      });
      queryClient.invalidateQueries({ queryKey: [`/api/knowledge-items/${item.id}/map`] });
    },
    onError: (error: any) => {
      toast({
        title: "Generation Failed",
        description: error?.message || "Failed to generate knowledge map. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Fetch existing knowledge map
  const { data: knowledgeMap, isLoading, error } = useQuery<KnowledgeMap>({
    queryKey: [`/api/knowledge-items/${item.id}/map`],
    queryFn: async () => {
      try {
        const response = await fetch(`/api/knowledge-items/${item.id}/generate-map`, {
          method: 'POST'
        });
        if (!response.ok) {
          throw new Error('Failed to fetch knowledge map');
        }
        return response.json();
      } catch (error) {
        // If map doesn't exist, return null to show generate button
        return null;
      }
    },
    enabled: isOpen,
    retry: false
  });

  const handleGenerateMap = () => {
    generateMapMutation.mutate();
  };

  const isGenerating = generateMapMutation.isPending;
  const hasMap = knowledgeMap && knowledgeMap.nodes && knowledgeMap.nodes.length > 0;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Knowledge Map
          </Button>
        )}
      </DialogTrigger>
      
      <DialogContent className="max-w-[95vw] max-h-[95vh] w-full h-full p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Map className="h-5 w-5 text-blue-600" />
            Knowledge Map: {item.name}
          </DialogTitle>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="secondary" className="text-xs">
              {item.category}
            </Badge>
            {item.subCategory && (
              <Badge variant="outline" className="text-xs">
                {item.subCategory}
              </Badge>
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 p-6 pt-0">
          {isLoading && (
            <div className="flex items-center justify-center h-[60vh]">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
                <h3 className="text-lg font-medium mb-2">Loading Knowledge Map</h3>
                <p className="text-sm text-gray-600">
                  Fetching your interactive knowledge visualization...
                </p>
              </div>
            </div>
          )}

          {!isLoading && !hasMap && !isGenerating && (
            <div className="flex items-center justify-center h-[60vh]">
              <div className="text-center max-w-md">
                <Sparkles className="h-12 w-12 mx-auto mb-4 text-blue-600" />
                <h3 className="text-lg font-medium mb-4">Generate AI Knowledge Map</h3>
                <p className="text-sm text-gray-600 mb-6">
                  Create an interactive mind map that analyzes and visualizes the key concepts, 
                  relationships, and insights from this content using advanced AI.
                </p>
                <Button 
                  onClick={handleGenerateMap}
                  className="flex items-center gap-2"
                  size="lg"
                >
                  <Brain className="h-4 w-4" />
                  Generate Knowledge Map
                </Button>
                <p className="text-xs text-gray-500 mt-3">
                  This may take 30-60 seconds to analyze the content
                </p>
              </div>
            </div>
          )}

          {isGenerating && (
            <div className="flex items-center justify-center h-[60vh]">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
                <h3 className="text-lg font-medium mb-2">Generating Knowledge Map</h3>
                <p className="text-sm text-gray-600 mb-4">
                  AI is analyzing the content and creating your interactive mind map...
                </p>
                <div className="text-xs text-gray-500">
                  <div className="mb-1">🧠 Parsing content structure</div>
                  <div className="mb-1">🔍 Extracting key concepts</div>
                  <div className="mb-1">🗺️ Building knowledge relationships</div>
                  <div>✨ Creating interactive visualization</div>
                </div>
              </div>
            </div>
          )}

          {hasMap && !isGenerating && (
            <div className="h-[75vh] border rounded-lg bg-gray-50">
              <KnowledgeMapViewer 
                knowledgeMap={knowledgeMap}
                onNodeSelect={(nodeId) => {
                  console.log('Selected node:', nodeId);
                }}
                className="h-full"
              />
            </div>
          )}

          {error && !isGenerating && (
            <div className="flex items-center justify-center h-[60vh]">
              <div className="text-center">
                <div className="text-red-500 mb-4">⚠️</div>
                <h3 className="text-lg font-medium mb-2">Unable to Load Map</h3>
                <p className="text-sm text-gray-600 mb-4">
                  There was an issue loading the knowledge map for this item.
                </p>
                <Button 
                  onClick={handleGenerateMap}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Brain className="h-4 w-4" />
                  Try Generating Again
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}