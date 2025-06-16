import { useState } from 'react';
import { Trash2, Heart, HeartOff, Edit, Download, Tag, Folder } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useNotificationContext } from '@/components/notification-provider';
import type { KnowledgeItem } from '@shared/schema';

interface BulkOperationsToolbarProps {
  selectedItems: number[];
  totalItems: number;
  onClearSelection: () => void;
  categories?: string[];
}

export function BulkOperationsToolbar({
  selectedItems,
  totalItems,
  onClearSelection,
  categories = []
}: BulkOperationsToolbarProps) {
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkEditData, setBulkEditData] = useState({
    category: '',
    subCategory: '',
    tags: '',
    favorite: ''
  });

  const queryClient = useQueryClient();
  const { addNotification } = useNotificationContext();

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      const response = await apiRequest('POST', '/api/knowledge-items/bulk-delete', { ids });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
      onClearSelection();
      addNotification({
        type: 'success',
        title: 'Items deleted',
        description: `Successfully deleted ${data.successful} items${data.failed > 0 ? `, ${data.failed} failed` : ''}`
      });
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Delete failed',
        description: 'Failed to delete selected items'
      });
    }
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ ids, updates }: { ids: number[], updates: any }) => {
      const response = await apiRequest('POST', '/api/knowledge-items/bulk-update', { ids, updates });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
      onClearSelection();
      setBulkEditOpen(false);
      setBulkEditData({ category: '', subCategory: '', tags: '', favorite: '' });
      addNotification({
        type: 'success',
        title: 'Items updated',
        description: `Successfully updated ${data.successful} items${data.failed > 0 ? `, ${data.failed} failed` : ''}`
      });
    },
    onError: () => {
      addNotification({
        type: 'error',
        title: 'Update failed',
        description: 'Failed to update selected items'
      });
    }
  });

  const handleBulkDelete = () => {
    if (confirm(`Are you sure you want to delete ${selectedItems.length} selected items? This action cannot be undone.`)) {
      bulkDeleteMutation.mutate(selectedItems);
    }
  };

  const handleBulkFavorite = (favorite: boolean) => {
    bulkUpdateMutation.mutate({
      ids: selectedItems,
      updates: { favorite }
    });
  };

  const handleBulkEdit = () => {
    const updates: any = {};
    
    if (bulkEditData.category) updates.category = bulkEditData.category;
    if (bulkEditData.subCategory) updates.subCategory = bulkEditData.subCategory;
    if (bulkEditData.tags) updates.tags = bulkEditData.tags.split(',').map(t => t.trim()).filter(Boolean);
    if (bulkEditData.favorite) updates.favorite = bulkEditData.favorite === 'true';

    if (Object.keys(updates).length === 0) {
      addNotification({
        type: 'warning',
        title: 'No changes',
        description: 'Please specify at least one field to update'
      });
      return;
    }

    bulkUpdateMutation.mutate({ ids: selectedItems, updates });
  };

  const handleExport = () => {
    // Get selected items data from cache
    const allItems = queryClient.getQueryData<KnowledgeItem[]>(['/api/knowledge-items']) || [];
    const selectedItemsData = allItems.filter(item => selectedItems.includes(item.id));
    
    const csvContent = [
      ['Name', 'URL', 'Category', 'Sub Category', 'Company', 'Description', 'Tags', 'Rating', 'Favorite', 'Status'],
      ...selectedItemsData.map(item => [
        item.name || '',
        item.url || '',
        item.category || '',
        item.subCategory || '',
        item.company || '',
        item.description || '',
        Array.isArray(item.tags) ? item.tags.join('; ') : '',
        item.rating?.toString() || '',
        item.favorite ? 'Yes' : 'No',
        item.status || ''
      ])
    ].map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knowledge-items-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    addNotification({
      type: 'success',
      title: 'Export successful',
      description: `Exported ${selectedItems.length} items to CSV`
    });
  };

  if (selectedItems.length === 0) return null;

  return (
    <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center gap-3">
        <Badge variant="secondary" className="bg-blue-100 text-blue-800">
          {selectedItems.length} of {totalItems} selected
        </Badge>
        
        <Separator orientation="vertical" className="h-6" />
        
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleBulkFavorite(true)}
            disabled={bulkUpdateMutation.isPending}
            className="gap-1"
          >
            <Heart className="h-3 w-3" />
            Add to Favorites
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleBulkFavorite(false)}
            disabled={bulkUpdateMutation.isPending}
            className="gap-1"
          >
            <HeartOff className="h-3 w-3" />
            Remove from Favorites
          </Button>

          <Dialog open={bulkEditOpen} onOpenChange={setBulkEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1">
                <Edit className="h-3 w-3" />
                Bulk Edit
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit {selectedItems.length} items</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <Label htmlFor="bulk-category">Category</Label>
                  <Select
                    value={bulkEditData.category}
                    onValueChange={(value) => setBulkEditData(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no-change">No change</SelectItem>
                      {categories.map(category => (
                        <SelectItem key={category} value={category}>{category}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="bulk-subcategory">Sub Category</Label>
                  <Input
                    id="bulk-subcategory"
                    value={bulkEditData.subCategory}
                    onChange={(e) => setBulkEditData(prev => ({ ...prev, subCategory: e.target.value }))}
                    placeholder="Leave empty for no change"
                  />
                </div>

                <div>
                  <Label htmlFor="bulk-tags">Tags (comma-separated)</Label>
                  <Input
                    id="bulk-tags"
                    value={bulkEditData.tags}
                    onChange={(e) => setBulkEditData(prev => ({ ...prev, tags: e.target.value }))}
                    placeholder="tag1, tag2, tag3"
                  />
                </div>

                <div>
                  <Label htmlFor="bulk-favorite">Favorite Status</Label>
                  <Select
                    value={bulkEditData.favorite}
                    onValueChange={(value) => setBulkEditData(prev => ({ ...prev, favorite: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select favorite status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no-change">No change</SelectItem>
                      <SelectItem value="true">Add to favorites</SelectItem>
                      <SelectItem value="false">Remove from favorites</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setBulkEditOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleBulkEdit} disabled={bulkUpdateMutation.isPending}>
                    Update Items
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="gap-1"
          >
            <Download className="h-3 w-3" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="destructive"
          size="sm"
          onClick={handleBulkDelete}
          disabled={bulkDeleteMutation.isPending}
          className="gap-1"
        >
          <Trash2 className="h-3 w-3" />
          Delete Selected
        </Button>
        
        <Button variant="ghost" size="sm" onClick={onClearSelection}>
          Clear Selection
        </Button>
      </div>
    </div>
  );
}