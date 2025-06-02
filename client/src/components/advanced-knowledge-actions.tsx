import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { 
  Sparkles, 
  Tag, 
  Trash2, 
  Edit3, 
  Star, 
  ExternalLink,
  Copy,
  Download,
  Share2,
  BookOpen,
  Brain,
  Wand2,
  Zap,
  Target,
  Filter,
  SortAsc,
  Archive,
  RefreshCw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { KnowledgeItem } from "@shared/schema";

interface AdvancedKnowledgeActionsProps {
  selectedItems: KnowledgeItem[];
  onSelectionChange: (items: KnowledgeItem[]) => void;
  onItemUpdate: (id: number, updates: any) => void;
}

export function AdvancedKnowledgeActions({ 
  selectedItems, 
  onSelectionChange, 
  onItemUpdate 
}: AdvancedKnowledgeActionsProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [bulkCategory, setBulkCategory] = useState("");
  const [bulkTags, setBulkTags] = useState("");
  const [bulkDescription, setBulkDescription] = useState("");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Bulk categorization mutation
  const bulkCategorizeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/knowledge-items/categorize-unsorted');
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
      toast({
        title: "AI Categorization Complete",
        description: `Successfully categorized ${data.updated} of ${data.processed} items`,
      });
    },
    onError: () => {
      toast({
        title: "Categorization Failed",
        description: "Unable to categorize items. Please check your API configuration.",
        variant: "destructive",
      });
    },
  });

  // Smart tag generation for selected items
  const generateTagsMutation = useMutation({
    mutationFn: async (itemIds: number[]) => {
      const promises = itemIds.map(id => 
        apiRequest('POST', `/api/knowledge-items/${id}/generate-tags`)
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      toast({
        title: "Smart Tags Generated",
        description: `Generated AI-powered tags for ${selectedItems.length} items`,
      });
    },
    onError: () => {
      toast({
        title: "Tag Generation Failed",
        description: "Unable to generate tags. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Bulk update mutation
  const bulkUpdateMutation = useMutation({
    mutationFn: async (updates: any) => {
      const promises = selectedItems.map(item => 
        apiRequest('PATCH', `/api/knowledge-items/${item.id}`, updates)
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      toast({
        title: "Bulk Update Complete",
        description: `Updated ${selectedItems.length} items successfully`,
      });
      onSelectionChange([]);
    },
    onError: () => {
      toast({
        title: "Bulk Update Failed",
        description: "Unable to update items. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Bulk delete mutation
  const bulkDeleteMutation = useMutation({
    mutationFn: async (itemIds: number[]) => {
      const promises = itemIds.map(id => 
        apiRequest('DELETE', `/api/knowledge-items/${id}`)
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
      toast({
        title: "Items Deleted",
        description: `Successfully deleted ${selectedItems.length} items`,
      });
      onSelectionChange([]);
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Unable to delete items. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleBulkCategorize = () => {
    if (selectedItems.length === 0) {
      bulkCategorizeMutation.mutate();
    } else {
      toast({
        title: "Feature Coming Soon",
        description: "Bulk categorization for selected items will be available soon.",
      });
    }
  };

  const handleGenerateTags = () => {
    if (selectedItems.length === 0) {
      toast({
        title: "No Items Selected",
        description: "Please select items to generate tags for.",
        variant: "destructive",
      });
      return;
    }
    
    generateTagsMutation.mutate(selectedItems.map(item => item.id));
  };

  const handleBulkUpdate = () => {
    if (selectedItems.length === 0) return;
    
    const updates: any = {};
    if (bulkCategory) updates.category = bulkCategory;
    if (bulkTags) updates.tags = bulkTags.split(',').map(tag => tag.trim()).filter(Boolean);
    if (bulkDescription) updates.description = bulkDescription;
    
    if (Object.keys(updates).length === 0) {
      toast({
        title: "No Updates Specified",
        description: "Please specify at least one field to update.",
        variant: "destructive",
      });
      return;
    }
    
    bulkUpdateMutation.mutate(updates);
  };

  const handleBulkDelete = () => {
    if (selectedItems.length === 0) return;
    
    if (confirm(`Are you sure you want to delete ${selectedItems.length} items? This action cannot be undone.`)) {
      bulkDeleteMutation.mutate(selectedItems.map(item => item.id));
    }
  };

  const handleBulkFavorite = () => {
    if (selectedItems.length === 0) return;
    bulkUpdateMutation.mutate({ favorite: true });
  };

  const handleExportSelected = () => {
    if (selectedItems.length === 0) {
      toast({
        title: "No Items Selected",
        description: "Please select items to export.",
        variant: "destructive",
      });
      return;
    }

    const exportData = selectedItems.map(item => ({
      name: item.name,
      url: item.url,
      category: item.category,
      description: item.description,
      tags: item.tags,
      dateAdded: item.dateAdded,
      favorite: item.favorite
    }));

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knowledge-items-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: `Exported ${selectedItems.length} items to JSON file`,
    });
  };

  return (
    <div className="space-y-6">
      {/* AI-Powered Actions */}
      <Card className="border-gradient-to-r from-blue-200 to-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <Brain className="h-5 w-5 text-purple-600" />
            AI-Powered Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Button
              onClick={handleBulkCategorize}
              disabled={bulkCategorizeMutation.isPending}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold shadow-lg"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {bulkCategorizeMutation.isPending ? "Categorizing..." : "AI Categorize All"}
            </Button>
            
            <Button
              onClick={handleGenerateTags}
              disabled={generateTagsMutation.isPending || selectedItems.length === 0}
              variant="outline"
              className="border-purple-300 text-purple-700 hover:bg-purple-50 font-semibold"
            >
              <Wand2 className="h-4 w-4 mr-2" />
              {generateTagsMutation.isPending ? "Generating..." : "Generate Smart Tags"}
            </Button>
          </div>
          
          {selectedItems.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-800 font-medium">
                <Zap className="h-4 w-4 inline mr-1" />
                {selectedItems.length} items selected for AI processing
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bulk Operations */}
      {selectedItems.length > 0 && (
        <Card className="border-orange-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <Target className="h-5 w-5 text-orange-600" />
              Bulk Operations
              <Badge className="bg-orange-100 text-orange-800 font-bold">
                {selectedItems.length} selected
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Bulk Update Fields */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Category</label>
                <Select value={bulkCategory} onValueChange={setBulkCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Set category..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AI Tools">AI Tools</SelectItem>
                    <SelectItem value="Videos">Videos</SelectItem>
                    <SelectItem value="Documentation">Documentation</SelectItem>
                    <SelectItem value="Programming">Programming</SelectItem>
                    <SelectItem value="Design">Design</SelectItem>
                    <SelectItem value="Business">Business</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Tags</label>
                <Input
                  placeholder="tag1, tag2, tag3..."
                  value={bulkTags}
                  onChange={(e) => setBulkTags(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Description</label>
                <Input
                  placeholder="Bulk description..."
                  value={bulkDescription}
                  onChange={(e) => setBulkDescription(e.target.value)}
                />
              </div>
            </div>

            <Separator />

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={handleBulkUpdate}
                disabled={bulkUpdateMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              >
                <Edit3 className="h-4 w-4 mr-2" />
                Update Selected
              </Button>
              
              <Button
                onClick={handleBulkFavorite}
                disabled={bulkUpdateMutation.isPending}
                variant="outline"
                className="border-yellow-300 text-yellow-700 hover:bg-yellow-50 font-semibold"
              >
                <Star className="h-4 w-4 mr-2" />
                Add to Favorites
              </Button>
              
              <Button
                onClick={handleExportSelected}
                variant="outline"
                className="border-green-300 text-green-700 hover:bg-green-50 font-semibold"
              >
                <Download className="h-4 w-4 mr-2" />
                Export Selected
              </Button>
              
              <Button
                onClick={handleBulkDelete}
                disabled={bulkDeleteMutation.isPending}
                variant="outline"
                className="border-red-300 text-red-700 hover:bg-red-50 font-semibold"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Selected
              </Button>
              
              <Button
                onClick={() => onSelectionChange([])}
                variant="ghost"
                className="text-gray-600 hover:bg-gray-100 font-semibold"
              >
                Clear Selection
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card className="border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <RefreshCw className="h-5 w-5 text-green-600" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button
              variant="outline"
              className="border-blue-300 text-blue-700 hover:bg-blue-50 font-semibold"
            >
              <Filter className="h-4 w-4 mr-2" />
              Advanced Filter
            </Button>
            
            <Button
              variant="outline"
              className="border-purple-300 text-purple-700 hover:bg-purple-50 font-semibold"
            >
              <SortAsc className="h-4 w-4 mr-2" />
              Smart Sort
            </Button>
            
            <Button
              variant="outline"
              className="border-orange-300 text-orange-700 hover:bg-orange-50 font-semibold"
            >
              <Archive className="h-4 w-4 mr-2" />
              Archive Old
            </Button>
            
            <Button
              variant="outline"
              className="border-green-300 text-green-700 hover:bg-green-50 font-semibold"
            >
              <Share2 className="h-4 w-4 mr-2" />
              Share Collection
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}