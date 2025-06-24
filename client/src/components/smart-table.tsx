import { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronRight, Star, Edit3, Trash2, ExternalLink, MessageSquare, User, Calendar, Tag, Zap, Eye, FileText, Clock, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { KnowledgeItem } from '@/../../shared/schema';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface SmartTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
  viewMode?: 'list' | 'grouped' | 'board';
}

interface ExpandedRowData {
  id: number;
  isExpanded: boolean;
  comments: Array<{
    id: string;
    user: string;
    avatar: string;
    content: string;
    timestamp: Date;
  }>;
  newComment: string;
}

export function SmartTable({ items, onToggleFavorite, onEdit, onDelete, isLoading, viewMode = 'list' }: SmartTableProps) {
  const [expandedRows, setExpandedRows] = useState<Map<number, ExpandedRowData>>(new Map());
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // AI Summary generation mutation
  const generateSummaryMutation = useMutation({
    mutationFn: async (itemId: number) => {
      return apiRequest(`/api/knowledge-items/${itemId}/generate-summary`, 'POST');
    },
    onSuccess: () => {
      toast({ title: 'AI Summary Generated', description: 'Summary has been updated' });
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
    }
  });

  // Update item mutation
  const updateItemMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: Partial<KnowledgeItem> }) => {
      return apiRequest(`/api/knowledge-items/${id}`, 'PATCH', updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
    }
  });

  // Toggle row expansion
  const toggleRowExpansion = (itemId: number) => {
    setExpandedRows(prev => {
      const newMap = new Map(prev);
      if (newMap.has(itemId)) {
        newMap.delete(itemId);
      } else {
        newMap.set(itemId, {
          id: itemId,
          isExpanded: true,
          comments: [
            {
              id: '1',
              user: 'John Doe',
              avatar: '',
              content: 'This resource looks really useful for our current project. Should we prioritize reviewing it?',
              timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000)
            },
            {
              id: '2',
              user: 'Sarah Chen',
              avatar: '',
              content: 'Agreed! I\'ve used similar tools before. The documentation is excellent.',
              timestamp: new Date(Date.now() - 30 * 60 * 1000)
            }
          ],
          newComment: ''
        });
      }
      return newMap;
    });
  };

  // Add comment
  const addComment = (itemId: number, content: string) => {
    if (!content.trim()) return;
    
    setExpandedRows(prev => {
      const newMap = new Map(prev);
      const rowData = newMap.get(itemId);
      if (rowData) {
        rowData.comments.push({
          id: Date.now().toString(),
          user: 'Current User',
          avatar: '',
          content: content.trim(),
          timestamp: new Date()
        });
        rowData.newComment = '';
        newMap.set(itemId, rowData);
      }
      return newMap;
    });
  };

  // Update comment input
  const updateCommentInput = (itemId: number, value: string) => {
    setExpandedRows(prev => {
      const newMap = new Map(prev);
      const rowData = newMap.get(itemId);
      if (rowData) {
        rowData.newComment = value;
        newMap.set(itemId, rowData);
      }
      return newMap;
    });
  };

  // Format date
  const formatDate = (date: Date) => {
    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
      Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
      'day'
    );
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get priority color
  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-orange-100 text-orange-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="h-16 bg-gray-100 animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {/* Table Header */}
      <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-gray-50 text-sm font-medium text-gray-600 rounded-t-lg border-b">
        <div className="col-span-1"></div>
        <div className="col-span-4">Name & URL</div>
        <div className="col-span-2">Category</div>
        <div className="col-span-1">Status</div>
        <div className="col-span-1">Priority</div>
        <div className="col-span-2">Updated</div>
        <div className="col-span-1">Actions</div>
      </div>

      {/* Table Rows */}
      {items.map((item) => {
        const isExpanded = expandedRows.has(item.id);
        const rowData = expandedRows.get(item.id);

        return (
          <div key={item.id} className="bg-white border rounded-lg overflow-hidden">
            {/* Main Row */}
            <div 
              className="grid grid-cols-12 gap-4 px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
              onClick={() => toggleRowExpansion(item.id)}
            >
              <div className="col-span-1 flex items-center">
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-gray-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                )}
              </div>
              
              <div className="col-span-4 flex items-center space-x-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {item.name || 'Untitled'}
                    </div>
                    {item.favorite && <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />}
                  </div>
                  <div className="text-xs text-gray-500 truncate">
                    {item.url}
                  </div>
                </div>
              </div>
              
              <div className="col-span-2 flex items-center">
                <Badge variant="outline" className="text-xs">
                  {item.category || 'Uncategorized'}
                </Badge>
              </div>
              
              <div className="col-span-1 flex items-center">
                <Badge className={`text-xs ${getStatusColor(item.status || 'active')}`}>
                  {item.status || 'Active'}
                </Badge>
              </div>
              
              <div className="col-span-1 flex items-center">
                <Badge className={`text-xs ${getPriorityColor(item.favorite ? 'high' : 'normal')}`}>
                  {item.favorite ? 'High' : 'Normal'}
                </Badge>
              </div>
              
              <div className="col-span-2 flex items-center text-xs text-gray-500">
                <Calendar className="h-3 w-3 mr-1" />
                {item.updatedAt ? formatDate(new Date(item.updatedAt)) : 'Unknown'}
              </div>
              
              <div className="col-span-1 flex items-center space-x-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(item.id);
                  }}
                  className="h-8 w-8 p-0"
                >
                  <Star className={`h-4 w-4 ${item.favorite ? 'fill-yellow-400 text-yellow-400' : 'text-gray-400'}`} />
                </Button>
              </div>
            </div>

            {/* Expanded Detail View */}
            {isExpanded && (
              <div className="border-t bg-gray-50 p-6 space-y-6">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {item.name || 'Untitled Item'}
                    </h3>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center">
                        <Globe className="h-4 w-4 mr-1" />
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600">
                          {item.url}
                        </a>
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        Added {item.createdAt ? formatDate(new Date(item.createdAt)) : 'recently'}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(item)}
                  >
                    <Edit3 className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Main Content */}
                  <div className="lg:col-span-2 space-y-4">
                    {/* AI Summary */}
                    <Card className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-900 flex items-center">
                          <Zap className="h-4 w-4 mr-2 text-purple-500" />
                          AI Summary
                        </h4>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => generateSummaryMutation.mutate(item.id)}
                          disabled={generateSummaryMutation.isPending}
                        >
                          {generateSummaryMutation.isPending ? 'Generating...' : 'Regenerate'}
                        </Button>
                      </div>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        {item.summary || 'No summary available. Click "Regenerate" to create an AI-powered summary of this content.'}
                      </p>
                    </Card>

                    {/* Live Preview */}
                    {item.url && (
                      <Card className="p-4">
                        <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                          <Eye className="h-4 w-4 mr-2" />
                          Live Preview
                        </h4>
                        <div className="bg-gray-100 rounded-lg p-4 h-64 flex items-center justify-center">
                          <div className="text-center text-gray-500">
                            <Globe className="h-8 w-8 mx-auto mb-2" />
                            <p className="text-sm">Preview not available</p>
                            <Button
                              variant="outline"
                              size="sm"
                              className="mt-2"
                              onClick={() => window.open(item.url, '_blank')}
                            >
                              <ExternalLink className="h-4 w-4 mr-2" />
                              Open Link
                            </Button>
                          </div>
                        </div>
                      </Card>
                    )}

                    {/* Comments & Activity */}
                    <Card className="p-4">
                      <h4 className="font-medium text-gray-900 mb-4 flex items-center">
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Comments & Activity
                      </h4>
                      
                      {/* Comments List */}
                      <div className="space-y-3 mb-4">
                        {rowData?.comments.map((comment) => (
                          <div key={comment.id} className="flex space-x-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={comment.avatar} />
                              <AvatarFallback>{comment.user.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium text-gray-900">{comment.user}</span>
                                <span className="text-xs text-gray-500">
                                  {formatDate(comment.timestamp)}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mt-1">{comment.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Add Comment */}
                      <div className="flex space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>YU</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <Textarea
                            placeholder="Add a comment..."
                            value={rowData?.newComment || ''}
                            onChange={(e) => updateCommentInput(item.id, e.target.value)}
                            className="min-h-[60px]"
                          />
                          <div className="flex justify-end mt-2">
                            <Button
                              size="sm"
                              onClick={() => addComment(item.id, rowData?.newComment || '')}
                              disabled={!rowData?.newComment?.trim()}
                            >
                              Comment
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>

                  {/* Sidebar */}
                  <div className="space-y-4">
                    {/* Metadata */}
                    <Card className="p-4">
                      <h4 className="font-medium text-gray-900 mb-3">Metadata</h4>
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-medium text-gray-500">Category</label>
                          <Select
                            value={item.category || ''}
                            onValueChange={(value) => updateItemMutation.mutate({ id: item.id, updates: { category: value } })}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="AI Tools">AI Tools</SelectItem>
                              <SelectItem value="SaaS">SaaS</SelectItem>
                              <SelectItem value="Development">Development</SelectItem>
                              <SelectItem value="Design">Design</SelectItem>
                              <SelectItem value="Marketing">Marketing</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="text-xs font-medium text-gray-500">Status</label>
                          <Select
                            value={item.status || 'active'}
                            onValueChange={(value) => updateItemMutation.mutate({ id: item.id, updates: { status: value } })}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="processing">Processing</SelectItem>
                              <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="text-xs font-medium text-gray-500">Tags</label>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {item.tags?.map((tag, i) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                            <Badge variant="outline" className="text-xs cursor-pointer hover:bg-gray-100">
                              + Add Tag
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </Card>

                    {/* Quick Actions */}
                    <Card className="p-4">
                      <h4 className="font-medium text-gray-900 mb-3">Quick Actions</h4>
                      <div className="space-y-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full justify-start"
                          onClick={() => updateItemMutation.mutate({ id: item.id, updates: { status: 'processing' } })}
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Mark as Processed
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full justify-start"
                        >
                          <User className="h-4 w-4 mr-2" />
                          Assign User
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full justify-start"
                          onClick={() => onToggleFavorite(item.id)}
                        >
                          <Star className="h-4 w-4 mr-2" />
                          {item.favorite ? 'Remove from Favorites' : 'Add to Favorites'}
                        </Button>
                        <Separator />
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full justify-start text-red-600 hover:text-red-700"
                          onClick={() => onDelete(item.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Item
                        </Button>
                      </div>
                    </Card>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}