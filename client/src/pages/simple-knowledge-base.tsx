import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Filter, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { KnowledgeDataGrid } from "@/components/knowledge-data-grid";
import { apiRequest } from "@/lib/queryClient";
import type { KnowledgeItem } from "@shared/schema";

interface Stats {
  total: number;
  active: number;
  pending: number;
  favorites: number;
}

export default function SimpleKnowledgeBase() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const queryClient = useQueryClient();

  // Fetch knowledge items
  const { data: items = [], isLoading: isLoadingItems } = useQuery({
    queryKey: ['/api/knowledge-items'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/knowledge-items');
      return response.json();
    },
  });

  // Fetch stats
  const { data: stats } = useQuery<Stats>({
    queryKey: ['/api/knowledge-items/stats'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/knowledge-items/stats');
      return response.json();
    },
  });

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ['/api/categories'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/categories');
      return response.json();
    },
  });

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ id, favorite }: { id: number; favorite: boolean }) => {
      await apiRequest('PATCH', `/api/knowledge-items/${id}`, { favorite });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items/stats'] });
    },
  });

  // Delete item mutation
  const deleteKnowledgeItemMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/knowledge-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items/stats'] });
    },
  });

  // Filter items
  const filteredItems = items.filter((item: KnowledgeItem) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const searchableText = [
        item.name,
        item.description,
        item.summary,
        item.category,
        item.company,
        ...(item.tags || [])
      ].join(' ').toLowerCase();
      
      if (!searchableText.includes(query)) {
        return false;
      }
    }

    // Category filter
    if (selectedCategory && selectedCategory !== "all" && item.category !== selectedCategory) {
      return false;
    }

    // Status filter
    if (selectedStatus && selectedStatus !== "all" && item.status !== selectedStatus) {
      return false;
    }

    // Favorites filter
    if (showFavoritesOnly && !item.favorite) {
      return false;
    }

    return true;
  });

  const handleToggleFavorite = (id: number, favorite: boolean) => {
    toggleFavoriteMutation.mutate({ id, favorite });
  };

  const handleEditItem = (item: KnowledgeItem) => {
    console.log("Edit item:", item);
  };

  const handleDeleteItem = (id: number) => {
    deleteKnowledgeItemMutation.mutate(id);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedStatus("all");
    setShowFavoritesOnly(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation Bar */}
      <div className="bg-white border-b border-gray-200">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-gray-100">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 bg-blue-600 rounded-sm flex items-center justify-center">
                <span className="text-white text-xs font-bold">T</span>
              </div>
              <span className="font-semibold text-gray-900">TagTeam</span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Global Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search knowledge items, categories, tags..."
                className="pl-10 w-80"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <Button onClick={resetFilters} variant="outline" size="sm" className="text-gray-600">
              <RotateCcw className="h-4 w-4 mr-1" />
              Reset Filters
            </Button>

            <Button className="bg-purple-600 hover:bg-purple-700" size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Add Tool
            </Button>

            <Badge variant="secondary" className="text-xs">
              {stats?.total || 0} items
            </Badge>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center px-6">
          <nav className="flex space-x-8">
            <button className="py-4 px-1 border-b-2 border-blue-500 text-blue-600 text-sm font-medium">
              Knowledge Base
            </button>
            <button className="py-4 px-1 border-b-2 border-transparent text-gray-500 hover:text-gray-700 text-sm font-medium">
              Tool News
            </button>
            <button className="py-4 px-1 border-b-2 border-transparent text-gray-500 hover:text-gray-700 text-sm font-medium">
              ML Recommendations
            </button>
            <button className="py-4 px-1 border-b-2 border-transparent text-gray-500 hover:text-gray-700 text-sm font-medium">
              Settings
            </button>
          </nav>
        </div>
      </div>

      {/* Knowledge Base Content */}
      <div className="bg-white mx-6 mt-4 rounded-lg border border-gray-200">
        {/* Filters Bar */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-700">Filter by category</span>
            </div>
            
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category: any) => (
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
                <SelectItem value="Processing">Processing</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant={showFavoritesOnly ? "default" : "outline"}
              size="sm"
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            >
              Favorites Only
            </Button>

            <div className="ml-auto">
              <span className="text-sm text-gray-500">
                Page Size: 100 | 1 to 100 of {filteredItems.length} | Page 1 of {Math.ceil(filteredItems.length / 100)}
              </span>
            </div>
          </div>
        </div>

        {/* Data Grid */}
        <div className="p-4">
          <KnowledgeDataGrid
            items={filteredItems}
            onToggleFavorite={handleToggleFavorite}
            onEdit={handleEditItem}
            onDelete={handleDeleteItem}
            isLoading={isLoadingItems}
          />
        </div>
      </div>
    </div>
  );
}