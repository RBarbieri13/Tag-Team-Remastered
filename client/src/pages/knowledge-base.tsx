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
import { IntelligentSidebar } from "@/components/intelligent-sidebar";
import { EnhancedKnowledgeGrid } from "@/components/enhanced-knowledge-grid";
import { AdvancedToolbar } from "@/components/advanced-toolbar";
import { AnalyticsDashboard } from "@/components/analytics-dashboard";
import { AddKnowledgeModal } from "@/components/add-knowledge-modal";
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
  const [currentView, setCurrentView] = useState<'grid' | 'analytics'>('grid');
  const [sidebarWidth, setSidebarWidth] = useState(320);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch knowledge items
  const { data: knowledgeItems = [], isLoading: isLoadingItems } = useQuery<KnowledgeItem[]>({
    queryKey: ["/api/knowledge-items"],
  });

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
        tags: data.tags ? data.tags.split(",").map((tag: string) => tag.trim()).filter(Boolean) : undefined,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({
        title: "Success",
        description: "Knowledge item is being processed and will appear shortly.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add knowledge item",
        variant: "destructive",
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
      toast({
        title: "Success",
        description: "Knowledge item deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete knowledge item",
        variant: "destructive",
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

  return (
    <div className="min-h-screen flex bg-slate-50">
      <IntelligentSidebar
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

      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Knowledge Base</h2>
              <p className="text-sm text-slate-600 mt-1">
                Manage and explore your interconnected knowledge network
                {!isConnected && (
                  <span className="text-yellow-600 ml-2">(Disconnected)</span>
                )}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              {/* Search Bar */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className="w-5 h-5 text-slate-400" />
                </div>
                <Input
                  type="text"
                  placeholder="Search knowledge base..."
                  className="pl-12 w-80 shadow-md border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-200"
                  onChange={(e) => handleSearch(e.target.value)}
                />
              </div>

              {/* Add Knowledge Item Button */}
              <Button 
                onClick={() => setIsAddModalOpen(true)}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 text-white font-semibold px-6 py-2.5"
              >
                <PlusIcon className="w-5 h-5 mr-2" />
                Add Item
              </Button>
            </div>
          </div>

          {/* Filters & Stats */}
          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center space-x-4">
              {/* Status Filter */}
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Error">Error</SelectItem>
                  <SelectItem value="Deprecated">Deprecated</SelectItem>
                </SelectContent>
              </Select>

              {/* Category Filter */}
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.name} value={category.name}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Favorites Toggle */}
              <Button
                variant={showFavoritesOnly ? "default" : "outline"}
                onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                className="flex items-center space-x-2"
              >
                <Star className={`w-4 h-4 ${showFavoritesOnly ? "fill-current" : ""}`} />
                <span>Favorites Only</span>
              </Button>
            </div>

            {/* Total Items Count Only */}
            {stats && (
              <div className="flex items-center">
                <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-md border border-slate-200">
                  <BookOpenIcon className="w-5 h-5 text-indigo-500" />
                  <span className="text-sm text-slate-600">Total Items: <strong className="text-slate-900">{stats.total}</strong></span>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Advanced Toolbar */}
        <AdvancedToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedItems={selectedItems}
          totalItems={filteredItems.length}
          onBulkAction={handleBulkAction}
          onExport={handleExport}
          onAddNew={() => setIsAddModalOpen(true)}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          availableColumns={['name', 'category', 'subCategory', 'description', 'url', 'company', 'tags', 'rating', 'dateAdded', 'status']}
          visibleColumns={visibleColumns}
          onColumnToggle={handleColumnToggle}
          filters={activeFilters}
          onFilterChange={setActiveFilters}
        />

        {/* Enhanced Knowledge Grid */}
        <div className="flex-1 overflow-hidden">
          <EnhancedKnowledgeGrid
            items={filteredItems}
            onToggleFavorite={handleToggleFavorite}
            onEdit={handleEditItem}
            onDelete={handleDeleteItem}
            onBulkAction={handleBulkAction}
            onExport={handleExport}
            selectedItems={selectedItems}
            onSelectionChange={setSelectedItems}
            isLoading={isLoadingItems}
            enableGrouping={true}
            enableFiltering={true}
            enableColumnReordering={true}
          />
        </div>
      </main>

      {/* Add Knowledge Modal */}
      <AddKnowledgeModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSubmit={handleAddKnowledgeItem}
        isLoading={addKnowledgeItemMutation.isPending}
      />
    </div>
  );
}
