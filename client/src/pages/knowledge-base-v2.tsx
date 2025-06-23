import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { KnowledgeItem } from '@shared/schema';
import { KnowledgeTreeSidebar } from '@/components/knowledge-tree-sidebar';
import { ElegantKnowledgeTable } from '@/components/elegant-knowledge-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { queryClient } from '@/lib/queryClient';

interface Category {
  name: string;
  count: number;
}

export default function KnowledgeBaseV2() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Fetch knowledge items
  const { data: items = [], isLoading: isLoadingItems } = useQuery<KnowledgeItem[]>({
    queryKey: ['/api/knowledge-items'],
  });

  // Fetch categories with counts
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  // Filter items based on search and category
  const filteredItems = useMemo(() => {
    let filtered = items;

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Apply category filter
    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(item => 
        item.category === selectedCategory || item.subCategory === selectedCategory
      );
    }

    return filtered;
  }, [items, searchQuery, selectedCategory]);

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: async (id: number) => {
      const item = items.find(i => i.id === id);
      if (!item) throw new Error('Item not found');
      
      const response = await fetch(`/api/knowledge-items/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorite: !item.favorite })
      });
      
      if (!response.ok) throw new Error('Failed to update favorite');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
    }
  });

  // Delete item mutation
  const deleteItemMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/knowledge-items/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete item');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
    }
  });

  const handleToggleFavorite = (id: number) => {
    toggleFavoriteMutation.mutate(id);
  };

  const handleEdit = (item: KnowledgeItem) => {
    console.log('Edit item:', item);
    // TODO: Open edit modal
  };

  const handleDelete = (id: number) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      deleteItemMutation.mutate(id);
    }
  };

  const handleClearFilter = () => {
    setSelectedCategory('all');
    setSearchQuery('');
  };

  return (
    <div className="flex h-screen bg-white">
      {/* Knowledge Tree Sidebar */}
      <KnowledgeTreeSidebar
        categories={categories}
        selectedCategory={selectedCategory}
        onCategorySelect={setSelectedCategory}
        onClearFilter={handleClearFilter}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Knowledge Base</h1>
              <p className="text-sm text-gray-600 mt-1">
                {filteredItems.length} of {items.length} items
                {selectedCategory !== 'all' && ` • Filtered by ${selectedCategory}`}
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                Add Knowledge Item
              </Button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-4 flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search knowledge items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </div>

        {/* Table Container */}
        <div className="flex-1 overflow-auto p-6">
          <ElegantKnowledgeTable
            items={filteredItems}
            onToggleFavorite={handleToggleFavorite}
            onEdit={handleEdit}
            onDelete={handleDelete}
            isLoading={isLoadingItems}
          />
        </div>
      </div>
    </div>
  );
}