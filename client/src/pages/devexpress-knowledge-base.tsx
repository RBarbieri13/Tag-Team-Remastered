import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { DualSidebarLayout } from "@/components/dual-sidebar-layout";
import { DevExpressDataGrid } from "@/components/devexpress-data-grid";
import { ComprehensiveKnowledgeGrid } from "@/components/comprehensive-knowledge-grid";
import { RelationshipPopup } from "@/components/relationship-popup";
import type { KnowledgeItem } from "@shared/schema";

export default function DevExpressKnowledgeBase() {
  const [selectedSection, setSelectedSection] = useState('knowledge-base');
  const [selectedPath, setSelectedPath] = useState<string[]>([]);
  const [selectedItemForRelationships, setSelectedItemForRelationships] = useState<KnowledgeItem | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch knowledge items
  const { data: knowledgeItems = [], isLoading } = useQuery<KnowledgeItem[]>({
    queryKey: ["/api/knowledge-items"],
  });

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

  const handleSelectItem = (item: KnowledgeItem) => {
    setSelectedItemForRelationships(item);
  };

  const handleSectionChange = (section: string) => {
    setSelectedSection(section);
    console.log("Section changed to:", section);
  };

  const handleNodeSelect = (nodeId: string, nodePath: string[]) => {
    setSelectedPath(nodePath);
    console.log("Node selected:", nodeId, nodePath);
  };

  const handleAddNote = (id: number, note: string) => {
    // TODO: Implement add note functionality
    console.log("Add note to item:", id, note);
    toast({
      title: "Note Added",
      description: "Note functionality coming soon",
    });
  };

  const handleRateItem = (id: number, rating: number) => {
    // TODO: Implement rating functionality
    console.log("Rate item:", id, rating);
    toast({
      title: "Rating Updated",
      description: `Item rated ${rating} stars`,
    });
  };

  return (
    <DualSidebarLayout 
      onSectionChange={handleSectionChange}
      onNodeSelect={handleNodeSelect}
    >
      <ComprehensiveKnowledgeGrid
        items={knowledgeItems}
        onToggleFavorite={(id) => handleToggleFavorite(id, !knowledgeItems.find(i => i.id === id)?.favorite)}
        onEdit={handleEditItem}
        onDelete={handleDeleteItem}
        onSelectItem={handleSelectItem}
        onAddNote={handleAddNote}
        onRateItem={handleRateItem}
      />
      
      {selectedItemForRelationships && (
        <RelationshipPopup
          item={selectedItemForRelationships}
          onClose={() => setSelectedItemForRelationships(null)}
          relatedItems={knowledgeItems}
        />
      )}
    </DualSidebarLayout>
  );
}