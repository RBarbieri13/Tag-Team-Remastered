import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { IconSidebar } from "@/components/icon-sidebar";
import { UltraDenseKnowledgeTableV2 } from "@/components/ultra-dense-knowledge-table-v2";
import { RelationshipPopup } from "@/components/relationship-popup";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import type { KnowledgeItem } from "@shared/schema";

export default function DevExpressKnowledgeBase() {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedPath, setSelectedPath] = useState<string[]>([]);
  const [selectedItemForRelationships, setSelectedItemForRelationships] = useState<KnowledgeItem | null>(null);
  const [panelSizes, setPanelSizes] = useState<number[]>([]);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Load saved panel sizes
  useEffect(() => {
    const savedSizes = localStorage.getItem('panel-sizes');
    if (savedSizes) {
      setPanelSizes(JSON.parse(savedSizes));
    }
  }, []);

  // Fetch knowledge items
  const { data: knowledgeItems = [], isLoading } = useQuery<KnowledgeItem[]>({
    queryKey: ["/api/knowledge-items"],
  });
  
  // Build knowledge tree structure from items
  const knowledgeTreeData = useMemo(() => {
    const tree: Record<string, any> = {};
    
    knowledgeItems.forEach(item => {
      const category = item.category || 'Uncategorized';
      const subCategory = item.subCategory;
      
      if (!tree[category]) {
        tree[category] = { count: 0, items: [], subcategories: {} };
      }
      
      tree[category].count++;
      tree[category].items.push(item);
      
      if (subCategory) {
        if (!tree[category].subcategories[subCategory]) {
          tree[category].subcategories[subCategory] = { count: 0, items: [] };
        }
        tree[category].subcategories[subCategory].count++;
        tree[category].subcategories[subCategory].items.push(item);
      }
    });
    
    return tree;
  }, [knowledgeItems]);
  
  // Filter items based on selected category
  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return knowledgeItems;
    
    // Check if it's a main category
    if (knowledgeTreeData[selectedCategory]) {
      return knowledgeTreeData[selectedCategory].items;
    }
    
    // Check if it's a subcategory
    for (const [mainCat, data] of Object.entries(knowledgeTreeData)) {
      if (data.subcategories && data.subcategories[selectedCategory]) {
        return data.subcategories[selectedCategory].items;
      }
    }
    
    return [];
  }, [knowledgeItems, selectedCategory, knowledgeTreeData]);

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ id, favorite }: { id: number; favorite: boolean }) => {
      const response = await apiRequest('PATCH', `/api/knowledge-items/${id}`, { favorite });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      toast({
        title: "Success",
        description: "Favorite status updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update favorite status",
        variant: "destructive",
      });
    },
  });

  // Delete item mutation
  const deleteItemMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/knowledge-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
      toast({
        title: "Success",
        description: "Item deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete item",
        variant: "destructive",
      });
    },
  });

  const handleToggleFavorite = (id: number, favorite: boolean) => {
    toggleFavoriteMutation.mutate({ id, favorite });
  };

  const handleEditItem = (item: KnowledgeItem) => {
    // TODO: Implement edit functionality
    console.log("Edit item:", item);
    toast({
      title: "Edit",
      description: `Editing ${item.name}`,
    });
  };

  const handleDeleteItem = (id: number) => {
    if (confirm("Are you sure you want to delete this item?")) {
      deleteItemMutation.mutate(id);
    }
  };

  const handleViewRelations = (item: KnowledgeItem) => {
    setSelectedItemForRelationships(item);
  };
  
  const handleCategorySelect = (category: string, path: string[]) => {
    setSelectedCategory(category);
    setSelectedPath(path);
  };
  
  const handlePanelResize = (sizes: number[]) => {
    setPanelSizes(sizes);
    localStorage.setItem('panel-sizes', JSON.stringify(sizes));
  };
  
  // Update rating mutation
  const updateRatingMutation = useMutation({
    mutationFn: async ({ id, rating }: { id: number; rating: number }) => {
      const response = await apiRequest('PATCH', `/api/knowledge-items/${id}`, { rating });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      toast({
        title: "Success",
        description: "Rating updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update rating",
        variant: "destructive",
      });
    },
  });
  
  // Update notes mutation
  const updateNotesMutation = useMutation({
    mutationFn: async ({ id, notes }: { id: number; notes: string }) => {
      const response = await apiRequest('PATCH', `/api/knowledge-items/${id}`, { notes });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      toast({
        title: "Success",
        description: "Notes updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update notes",
        variant: "destructive",
      });
    },
  });
  
  const handleUpdateRating = (id: number, rating: number) => {
    updateRatingMutation.mutate({ id, rating });
  };
  
  const handleUpdateNotes = (id: number, notes: string) => {
    updateNotesMutation.mutate({ id, notes });
  };

  return (
    <div className="h-screen flex">
      <IconSidebar 
        onCategorySelect={handleCategorySelect}
        selectedCategory={selectedCategory}
        knowledgeTreeData={knowledgeTreeData}
      />
      
      <ResizablePanelGroup 
        direction="horizontal" 
        className="flex-1"
        onLayout={handlePanelResize}
      >
        <ResizablePanel defaultSize={100} minSize={50}>
          <UltraDenseKnowledgeTableV2
            items={filteredItems}
            onToggleFavorite={handleToggleFavorite}
            onEdit={handleEditItem}
            onDelete={handleDeleteItem}
            onViewRelations={handleViewRelations}
            onUpdateRating={handleUpdateRating}
            onUpdateNotes={handleUpdateNotes}
            selectedCategory={selectedCategory}
          />
        </ResizablePanel>
      </ResizablePanelGroup>
      
      {selectedItemForRelationships && (
        <RelationshipPopup
          item={selectedItemForRelationships}
          onClose={() => setSelectedItemForRelationships(null)}
          relatedItems={knowledgeItems}
        />
      )}
    </div>
  );
}