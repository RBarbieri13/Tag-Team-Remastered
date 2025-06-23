import { useState, useCallback, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Star, FolderIcon } from "lucide-react";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { DenseKnowledgeTable } from "@/components/dense-knowledge-table";
import { IntegratedTreeKnowledgeBase } from "@/components/integrated-tree-knowledge-base";
import { AddKnowledgeModal } from "@/components/add-knowledge-modal";
import { EnhancedAddItemModal } from "@/components/enhanced-add-item-modal";
import { SimpleEnhancedSearch } from "@/components/simple-enhanced-search";
import { SimpleBulkToolbar } from "@/components/simple-bulk-toolbar";
import { useNotificationContext } from "@/components/notification-provider";
import type { KnowledgeItem } from "@shared/schema";

interface Stats {
  total: number;
  active: number;
  pending: number;
  favorites: number;
}

interface Category {
  name: string;
  count: number;
}

export default function KnowledgeBase() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [isEnhancedModal, setIsEnhancedModal] = useState(true);
  const [viewMode, setViewMode] = useState<'hierarchy' | 'table'>('hierarchy');
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { addNotification } = useNotificationContext();

  // Fetch knowledge items
  const { data: knowledgeItems = [], isLoading: isLoadingItems } = useQuery({
    queryKey: ["/api/knowledge-items"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/knowledge-items");
      return response.json();
    },
  });

  // Fetch stats
  const { data: stats } = useQuery({
    queryKey: ["/api/knowledge-items/stats"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/knowledge-items/stats");
      return response.json();
    },
  });

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ["/api/categories"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/categories");
      return response.json();
    },
  });

  // Add knowledge item mutation
  const addKnowledgeItemMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/knowledge-items", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      setIsAddModalOpen(false);
      addNotification({
        type: 'success',
        title: 'Knowledge Item Added',
        description: 'The knowledge item has been successfully added to your collection.'
      });
    },
    onError: (error: any) => {
      addNotification({
        type: 'error',
        title: 'Failed to Add Item',
        description: error.message || "An error occurred while adding the knowledge item"
      });
    },
  });

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ id, favorite }: { id: number; favorite: boolean }) => {
      const response = await apiRequest("PATCH", `/api/knowledge-items/${id}`, { favorite });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
    },
  });

  // Delete knowledge item mutation
  const deleteKnowledgeItemMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/knowledge-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      addNotification({
        type: 'success',
        title: 'Item Deleted',
        description: 'Knowledge item has been deleted successfully.'
      });
    },
    onError: (error: any) => {
      addNotification({
        type: 'error',
        title: 'Delete Failed',
        description: error.message || "Failed to delete knowledge item"
      });
    },
  });

  // Update field mutation
  const updateFieldMutation = useMutation({
    mutationFn: async ({ id, field, value }: { id: number; field: string; value: any }) => {
      const response = await apiRequest('PATCH', `/api/knowledge-items/${id}`, { [field]: value });
      return response.json();
    },
    onSuccess: (_, { field }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      addNotification({
        type: 'success',
        title: 'Field Updated',
        description: `${field} updated successfully`
      });
    },
    onError: (error: any, { field }) => {
      addNotification({
        type: 'error',
        title: 'Update Failed',
        description: error.message || `Failed to update ${field}`
      });
    },
  });

  // Fix categories mutation
  const fixCategoriesMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/knowledge-items/fix-categories");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      addNotification({
        type: 'success',
        title: 'Categories Updated',
        description: `Successfully categorized ${data.updated} items`
      });
    },
    onError: (error: any) => {
      addNotification({
        type: 'error',
        title: 'Categorization Failed',
        description: error.message || 'Failed to fix categories'
      });
    }
  });

  // Reorganize hierarchy mutation
  const reorganizeHierarchyMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/knowledge-items/reorganize-hierarchy");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      addNotification({
        type: 'success',
        title: 'Hierarchy Reorganized',
        description: `Successfully reorganized ${data.updated} items using industry patterns`
      });
    },
    onError: (error: any) => {
      addNotification({
        type: 'error',
        title: 'Reorganization Failed',
        description: error.message || 'Failed to reorganize hierarchy'
      });
    }
  });

  // Filter knowledge items
  const filteredItems = knowledgeItems.filter((item) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        item.name?.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.category?.toLowerCase().includes(query) ||
        item.company?.toLowerCase().includes(query) ||
        item.tags?.some(tag => tag.toLowerCase().includes(query)) ||
        item.url.toLowerCase().includes(query);
      
      if (!matchesSearch) return false;
    }

    // Category filter
    if (selectedCategory && selectedCategory !== "" && selectedCategory !== "all" && item.category !== selectedCategory) {
      return false;
    }

    // Status filter
    if (selectedStatus && selectedStatus !== "" && selectedStatus !== "all" && item.status !== selectedStatus) {
      return false;
    }

    // Favorites filter
    if (showFavoritesOnly && !item.favorite) {
      return false;
    }

    return true;
  });

  const handleAddKnowledgeItem = async (data: any) => {
    await addKnowledgeItemMutation.mutateAsync(data);
  };

  const handleToggleFavorite = (id: number, favorite: boolean) => {
    toggleFavoriteMutation.mutate({ id, favorite });
  };

  const handleEditItem = (item: KnowledgeItem) => {
    console.log("Edit item:", item);
  };

  const handleDeleteItem = (id: number) => {
    if (confirm("Are you sure you want to delete this knowledge item?")) {
      deleteKnowledgeItemMutation.mutate(id);
    }
  };

  const handleUpdateField = (id: number, field: string, value: any) => {
    updateFieldMutation.mutate({ id, field, value });
  };

  const handleSemanticSearch = async (query: string) => {
    try {
      const response = await apiRequest('POST', '/api/knowledge-items/semantic-search', { query, limit: 20 });
      const results = await response.json();
      addNotification({
        type: 'success',
        title: 'Semantic Search',
        description: `Found ${results.length} similar items`
      });
    } catch (error: any) {
      addNotification({
        type: 'error',
        title: 'Search Failed',
        description: error.message || 'Failed to perform semantic search'
      });
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Page Header */}
      <div className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Knowledge Base</h1>
            <p className="text-sm text-gray-600 mt-1">
              {stats?.total || 0} items • {filteredItems.length} filtered
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* View Mode Toggle */}
            <div className="flex rounded-lg border border-gray-200 bg-gray-50 p-1">
              <Button
                variant={viewMode === 'hierarchy' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('hierarchy')}
                className="h-8 px-3 text-sm"
              >
                Tree View
              </Button>
              <Button
                variant={viewMode === 'table' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('table')}
                className="h-8 px-3 text-sm"
              >
                Grid View
              </Button>
            </div>
            
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Knowledge Item
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="px-6 py-4">
        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          <SimpleEnhancedSearch
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSemanticSearch={handleSemanticSearch}
          />
          
          {/* Filter Controls */}
          <div className="flex flex-wrap gap-4">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.name} value={category.name}>
                    {category.name} ({category.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Archived">Archived</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant={showFavoritesOnly ? "default" : "outline"}
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className="flex items-center gap-2"
            >
              <Star className={`h-4 w-4 ${showFavoritesOnly ? 'fill-current' : ''}`} />
              Favorites Only
            </Button>
          </div>

          {/* Bulk Operations Toolbar */}
          <SimpleBulkToolbar
            selectedItems={selectedItems}
            totalItems={filteredItems.length}
            onClearSelection={() => setSelectedItems([])}
          />
        </div>

        {/* Knowledge Display - Hierarchical or Table View */}
        {viewMode === 'hierarchy' ? (
          <IntegratedTreeKnowledgeBase
            items={filteredItems}
            onToggleFavorite={handleToggleFavorite}
            onEdit={handleEditItem}
            onDelete={handleDeleteItem}
            isLoading={isLoadingItems}
          />
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
            <DenseKnowledgeTable
              items={filteredItems}
              onToggleFavorite={handleToggleFavorite}
              onEdit={handleEditItem}
              onDelete={handleDeleteItem}
              onUpdateField={handleUpdateField}
              isLoading={isLoadingItems}
              selectedItems={selectedItems}
              onSelectionChange={setSelectedItems}
            />
          </div>
        )}
      </div>

      {/* Floating Action Buttons for AI Categorization */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-50">
        <Button
          onClick={() => reorganizeHierarchyMutation.mutate()}
          disabled={reorganizeHierarchyMutation.isPending}
          className="h-14 w-14 rounded-full shadow-lg bg-green-600 hover:bg-green-700 text-white"
          title="Reorganize with Industry Hierarchy"
        >
          {reorganizeHierarchyMutation.isPending ? (
            <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
          ) : (
            <FolderIcon className="h-6 w-6" />
          )}
        </Button>
        
        <Button
          onClick={() => fixCategoriesMutation.mutate()}
          disabled={fixCategoriesMutation.isPending}
          className="h-14 w-14 rounded-full shadow-lg bg-purple-600 hover:bg-purple-700 text-white"
          title="Fix Categories with AI"
        >
          {fixCategoriesMutation.isPending ? (
            <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
          ) : (
            <SparklesIcon className="h-6 w-6" />
          )}
        </Button>
      </div>

      {/* Enhanced Add Knowledge Modal */}
      {isEnhancedModal ? (
        <EnhancedAddItemModal
          open={isAddModalOpen}
          onOpenChange={setIsAddModalOpen}
          onSubmit={handleAddKnowledgeItem}
          isLoading={addKnowledgeItemMutation.isPending}
          categories={categories.map(c => c.name)}
        />
      ) : (
        <AddKnowledgeModal
          open={isAddModalOpen}
          onOpenChange={setIsAddModalOpen}
          onSubmit={handleAddKnowledgeItem}
          isLoading={addKnowledgeItemMutation.isPending}
        />
      )}
    </div>
  );
}