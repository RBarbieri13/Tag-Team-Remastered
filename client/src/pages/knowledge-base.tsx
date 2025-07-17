import { useState, useCallback, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Star } from "lucide-react";
import { SparklesIcon, ChartBarIcon, BookOpenIcon, CubeIcon, BoltIcon, RocketLaunchIcon } from "@heroicons/react/24/outline";
import { PlusIcon, MagnifyingGlassIcon } from "@heroicons/react/24/solid";
import { DndContext, DragEndEvent, DragOverEvent } from '@dnd-kit/core';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { EnhancedSidebar } from "@/components/enhanced-sidebar";
import { EnhancedKnowledgeGrid } from "@/components/enhanced-knowledge-grid";
import { MobileKnowledgeTable } from "@/components/mobile-knowledge-table";
import { DenseKnowledgeTable } from "@/components/dense-knowledge-table";
import { HierarchicalKnowledgeTable } from "@/components/hierarchical-knowledge-table";
import { RelationshipPopup } from "@/components/relationship-popup";
import { AdvancedToolbar } from "@/components/advanced-toolbar";
import { AnalyticsDashboard } from "@/components/analytics-dashboard";
import { TopNavigation } from "@/components/top-navigation";
import { AddKnowledgeModal } from "@/components/add-knowledge-modal";
import { EnhancedAddItemModal } from "@/components/enhanced-add-item-modal";
import { SimpleEnhancedSearch } from "@/components/simple-enhanced-search";
import { SimpleBulkToolbar } from "@/components/simple-bulk-toolbar";
import { useNotificationContext } from "@/components/notification-provider";
import { MLRecommendations } from "@/components/ml-recommendations";
import { ToolNews } from "@/components/tool-news";
import { KnowledgeMapViewer } from "@/components/knowledge-map-viewer";
import { KnowledgeGraphView } from "@/components/knowledge-graph-view";

import { useWebSocket, type WebSocketMessage } from "@/hooks/use-websocket";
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
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [visibleColumns, setVisibleColumns] = useState<string[]>([
    'name', 'category', 'url', 'tags', 'rating', 'dateAdded', 'status'
  ]);
  const [activeFilters, setActiveFilters] = useState<any[]>([]);
  const [currentView, setCurrentView] = useState<'grid' | 'hierarchical' | 'tool-news' | 'ml-recommendations' | 'knowledge-graph'>('hierarchical');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [semanticSearchMode, setSemanticSearchMode] = useState(false);
  const [isEnhancedModal, setIsEnhancedModal] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const [isMobile, setIsMobile] = useState(false);
  const [selectedItemForRecommendations, setSelectedItemForRecommendations] = useState<number | null>(null);
  const [selectedItemForRelationships, setSelectedItemForRelationships] = useState<KnowledgeItem | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { addNotification } = useNotificationContext();

  // Fetch knowledge items
  const { data: knowledgeItems = [], isLoading: isLoadingItems } = useQuery<KnowledgeItem[]>({
    queryKey: ["/api/knowledge-items"],
  });

  // Detect mobile devices
  useEffect(() => {
    const checkMobile = () => {
      const isMobileDevice = window.innerWidth <= 768 || /iPad|iPhone|iPod|Android/i.test(navigator.userAgent);
      setIsMobile(isMobileDevice);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch stats
  const { data: stats } = useQuery<Stats>({
    queryKey: ["/api/knowledge-items/stats"],
  });

  // Fetch categories
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // WebSocket for real-time updates
  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case "knowledge-item-added":
        queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
        queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items/stats"] });
        queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
        toast({
          title: "Knowledge item added",
          description: `"${message.data.name}" has been added to your knowledge base.`,
        });
        break;
      case "knowledge-item-updated":
        queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
        queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items/stats"] });
        break;
      case "knowledge-item-deleted":
        queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
        queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items/stats"] });
        queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
        break;
    }
  }, [queryClient, toast]);

  const { isConnected } = useWebSocket(handleWebSocketMessage);

  // Add knowledge item mutation
  const addKnowledgeItemMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/knowledge-items", {
        url: data.url,
        name: data.name || undefined,
        category: data.category || undefined,
        subCategory: data.subCategory || undefined,
        description: data.description || undefined,
        company: data.company || undefined,
        tags: Array.isArray(data.tags) ? data.tags : (data.tags ? data.tags.split(",").map((tag: string) => tag.trim()).filter(Boolean) : undefined),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      setIsAddModalOpen(false);
      addNotification({
        type: 'success',
        title: 'Item Added Successfully',
        description: 'Knowledge item is being processed and will appear shortly.'
      });
    },
    onError: (error: any) => {
      addNotification({
        type: 'error',
        title: 'Failed to Add Item',
        description: error.message || "Failed to add knowledge item"
      });
    },
  });

  // Update knowledge item mutation
  const updateKnowledgeItemMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: any }) => {
      const response = await apiRequest("PATCH", `/api/knowledge-items/${id}`, updates);
      return response.json();
    },
    onSuccess: (data, { updates }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
      if (updates.category) {
        queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      }
      addNotification({
        type: 'success',
        title: 'Item Updated',
        description: 'Knowledge item has been updated successfully.'
      });
    },
    onError: (error: any) => {
      addNotification({
        type: 'error',
        title: 'Update Failed',
        description: error.message || "Failed to update knowledge item"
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
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items/stats"] });
    },
    onError: (error: any) => {
      addNotification({
        type: 'error',
        title: 'Favorite Update Failed',
        description: error.message || "Failed to update favorite status"
      });
    },
  });

  // Fix categories mutation
  const fixCategoriesMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/knowledge-items/categorize-unsorted");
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
        description: error.message || "Failed to fix categories"
      });
    },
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

    // Category filter - handle nested categories and special filters
    if (selectedCategory) {
      if (selectedCategory === "favorites") {
        if (!item.favorite) return false;
      } else if (selectedCategory.includes("/")) {
        // Handle subcategory filtering (e.g., "Programming/Frontend")
        const [mainCategory, subCategory] = selectedCategory.split("/");
        if (item.category !== mainCategory || item.subCategory !== subCategory) {
          return false;
        }
      } else if (selectedCategory !== "" && item.category !== selectedCategory) {
        return false;
      }
    }

    // Status filter
    if (selectedStatus && item.status !== selectedStatus) {
      return false;
    }

    // Favorites filter
    if (showFavoritesOnly && !item.favorite) {
      return false;
    }

    return true;
  });

  // Handle search with debouncing
  const handleSearch = (value: string) => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    const timeout = setTimeout(() => {
      setSearchQuery(value);
    }, 300);
    
    setSearchTimeout(timeout);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

  const handleAddKnowledgeItem = async (data: any) => {
    await addKnowledgeItemMutation.mutateAsync(data);
  };

  const handleToggleFavorite = (id: number, favorite: boolean) => {
    toggleFavoriteMutation.mutate({ id, favorite });
  };

  const handleEditItem = (item: KnowledgeItem) => {
    // TODO: Implement edit functionality
    console.log("Edit item:", item);
  };

  const handleDeleteItem = (id: number) => {
    if (confirm("Are you sure you want to delete this knowledge item?")) {
      deleteKnowledgeItemMutation.mutate(id);
    }
  };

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
    }
  });

  // Delete knowledge item mutation (recreated)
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



  // Enhanced handlers for new functionality
  const handleBulkAction = async (action: string, items: number[]) => {
    try {
      switch (action) {
        case 'favorite':
          // Bulk favorite logic
          for (const id of items) {
            await toggleFavoriteMutation.mutateAsync({ id, favorite: true });
          }
          toast({ title: "Success", description: `${items.length} items added to favorites` });
          break;
        case 'delete':
          if (confirm(`Delete ${items.length} selected items?`)) {
            for (const id of items) {
              await deleteKnowledgeItemMutation.mutateAsync(id);
            }
            toast({ title: "Success", description: `${items.length} items deleted` });
          }
          break;
        case 'clear':
          setSelectedItems([]);
          break;
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to perform bulk action", variant: "destructive" });
    }
  };

  const handleExport = (format: string) => {
    toast({ title: "Export Started", description: `Exporting data as ${format.toUpperCase()}...` });
    // Export logic will be handled by the grid component
  };

  const handleColumnToggle = (column: string) => {
    setVisibleColumns(prev => 
      prev.includes(column) 
        ? prev.filter(c => c !== column)
        : [...prev, column]
    );
  };

  const handleQuickSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleSelectItemForRelationships = (item: KnowledgeItem) => {
    setSelectedItemForRelationships(item);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Top Navigation */}
      <TopNavigation
        currentView={currentView}
        onViewChange={setCurrentView}
        onAddNew={() => setIsAddModalOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        totalItems={stats?.total || 0}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden bg-gray-100">
        <EnhancedSidebar
          items={knowledgeItems || []}
          onCategoryFilter={setSelectedCategory}
          selectedCategory={selectedCategory}
          onQuickSearch={handleQuickSearch}
          onAddNew={() => setIsAddModalOpen(true)}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          width={sidebarWidth}
          onWidthChange={setSidebarWidth}
        />

        <main className="flex-1 flex flex-col overflow-hidden bg-white rounded-xl shadow-lg m-4 border border-gray-200">
          
          {/* Enhanced Search and Filters */}
          <div className="p-4 border-b border-gray-200 space-y-4">
            <SimpleEnhancedSearch
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSemanticSearch={handleSemanticSearch}
            />
            
            {/* Bulk Operations Toolbar */}
            <SimpleBulkToolbar
              selectedItems={selectedItems}
              totalItems={filteredItems.length}
              onClearSelection={() => setSelectedItems([])}
            />
          </div>

          {/* Knowledge Display */}
          <div className="flex-1 overflow-hidden p-4">
          {currentView === 'tool-news' ? (
            <div className="h-full">
              <ToolNews />
            </div>

          ) : currentView === 'ml-recommendations' ? (
            <div className="h-full flex gap-4">
              <div className="flex-1">
                <h2 className="text-lg font-semibold mb-4">AI-Powered Content Recommendations</h2>
                <MLRecommendations 
                  selectedItemId={selectedItemForRecommendations || undefined} 
                  showPersonalized={!selectedItemForRecommendations}
                />
              </div>
              <div className="w-80">
                <h3 className="text-md font-medium mb-3">Select Item for Analysis</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {filteredItems.slice(0, 20).map((item) => (
                    <div
                      key={item.id}
                      className={`p-2 border rounded cursor-pointer transition-colors ${
                        selectedItemForRecommendations === item.id
                          ? 'bg-blue-50 border-blue-300 dark:bg-blue-900 dark:border-blue-600'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800 border-gray-200 dark:border-gray-700'
                      }`}
                      onClick={() => setSelectedItemForRecommendations(item.id)}
                    >
                      <div className="text-sm font-medium truncate">{item.name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{item.category}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : currentView === 'knowledge-graph' ? (
            <div className="h-full">
              <KnowledgeGraphView />
            </div>
          ) : currentView === 'hierarchical' ? (
            <HierarchicalKnowledgeTable
              items={filteredItems}
              onToggleFavorite={handleToggleFavorite}
              onEdit={handleEditItem}
              onDelete={handleDeleteItem}
              onSelectItem={handleSelectItemForRelationships}
              isLoading={isLoadingItems}
            />
          ) : isMobile ? (
            <MobileKnowledgeTable
              items={filteredItems}
              onToggleFavorite={handleToggleFavorite}
              onEdit={handleEditItem}
              onDelete={handleDeleteItem}
              isLoading={isLoadingItems}
            />
          ) : (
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
          )}
          </div>
        </main>
      </div>

      {/* Floating Action Button for AI Categorization */}
      <Button
        onClick={() => fixCategoriesMutation.mutate()}
        disabled={fixCategoriesMutation.isPending}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg bg-purple-600 hover:bg-purple-700 text-white z-50"
        title="Fix Categories with AI"
      >
        {fixCategoriesMutation.isPending ? (
          <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
        ) : (
          <SparklesIcon className="h-6 w-6" />
        )}
      </Button>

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

      {/* Relationship Popup */}
      <RelationshipPopup
        item={selectedItemForRelationships}
        onClose={() => setSelectedItemForRelationships(null)}
        relatedItems={knowledgeItems || []}
      />
    </div>
  );
}
