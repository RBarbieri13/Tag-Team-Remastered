import { useState, useRef } from 'react';
import { ChevronDown, ChevronRight, Star, Edit3, Trash2, ExternalLink, MessageSquare, User, Calendar, Tag, Zap, Eye, FileText, Clock, Globe, MoreHorizontal } from 'lucide-react';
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

interface DigitalAtelierSmartTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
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

// Muted color palette for tags
const TAG_COLORS = {
  'AI Tools': 'bg-[#D88C78] text-white', // Terracotta
  'SaaS': 'bg-[#9DB19B] text-white', // Sage Green
  'Development': 'bg-[#8AA1B1] text-white', // Dusty Blue
  'Design': 'bg-[#C8A97E] text-white', // Ochre
  'Marketing': 'bg-[#D88C78] text-white', // Terracotta
  'default': 'bg-gray-100 text-gray-700'
};

const STATUS_COLORS = {
  'Active': 'bg-[#9DB19B] text-white',
  'Pending': 'bg-[#C8A97E] text-white',
  'Processing': 'bg-[#8AA1B1] text-white',
  'Archived': 'bg-gray-200 text-gray-600'
};

export function DigitalAtelierSmartTable({ items, onToggleFavorite, onEdit, onDelete, isLoading }: DigitalAtelierSmartTableProps) {
  const [expandedRows, setExpandedRows] = useState<Map<number, ExpandedRowData>>(new Map());
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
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
              user: 'Sarah Chen',
              avatar: '',
              content: 'This resource has excellent documentation. Very useful for our current sprint.',
              timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000)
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

  // Get category color
  const getCategoryColor = (category: string) => {
    return TAG_COLORS[category as keyof typeof TAG_COLORS] || TAG_COLORS.default;
  };

  // Get status color
  const getStatusColor = (status: string) => {
    return STATUS_COLORS[status as keyof typeof STATUS_COLORS] || 'bg-gray-200 text-gray-600';
  };

  // Extract domain from URL
  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace('www.', '');
    } catch {
      return url;
    }
  };

  // Generate tags from category and content
  const generateTags = (item: KnowledgeItem) => {
    const tags = item.tags || [];
    if (tags.length === 0) {
      // Generate some contextual tags based on URL and category
      const domain = getDomain(item.url || '');
      const generatedTags = [];
      
      if (domain.includes('github')) generatedTags.push('opensource');
      if (domain.includes('figma')) generatedTags.push('design');
      if (domain.includes('openai')) generatedTags.push('ai');
      if (item.category?.toLowerCase().includes('ai')) generatedTags.push('artificial-intelligence');
      
      return generatedTags.slice(0, 3);
    }
    return tags.slice(0, 3);
  };

  if (isLoading) {
    return (
      <div className="space-y-1">
        {[...Array(12)].map((_, i) => (
          <div key={i} className="h-12 bg-gray-50 animate-pulse rounded" />
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-[#EAEAEA] overflow-hidden">
      {/* Table Header */}
      <div className="grid grid-cols-12 gap-4 px-6 py-4 bg-[#F7F7F5] text-sm font-semibold text-[#1A1A1A] border-b border-[#EAEAEA]">
        <div className="col-span-1"></div>
        <div className="col-span-4">Name & URL</div>
        <div className="col-span-1">Status</div>
        <div className="col-span-2">Category</div>
        <div className="col-span-2">Key Tags</div>
        <div className="col-span-1">Platform</div>
        <div className="col-span-1">Actions</div>
      </div>

      {/* Table Rows */}
      <div className="divide-y divide-[#EAEAEA]">
        {items.map((item) => {
          const isExpanded = expandedRows.has(item.id);
          const rowData = expandedRows.get(item.id);
          const isHovered = hoveredRow === item.id;
          const tags = generateTags(item);

          return (
            <div key={item.id} className="bg-white">
              {/* Main Row */}
              <div 
                className={`grid grid-cols-12 gap-4 px-6 py-3 cursor-pointer transition-all duration-200 ${
                  isHovered ? 'bg-[#F7F7F5]' : 'bg-white'
                } ${isExpanded ? 'bg-[#F7F7F5]' : ''}`}
                onClick={() => toggleRowExpansion(item.id)}
                onMouseEnter={() => setHoveredRow(item.id)}
                onMouseLeave={() => setHoveredRow(null)}
              >
                <div className="col-span-1 flex items-center">
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-[#888888]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-[#888888]" />
                  )}
                </div>
                
                <div className="col-span-4 flex items-center space-x-3 min-w-0">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <div className="text-sm font-semibold text-[#1A1A1A] truncate">
                        {item.name || 'Untitled'}
                      </div>
                      {item.favorite && <Star className="h-4 w-4 fill-[#585076] text-[#585076] flex-shrink-0" />}
                    </div>
                    <div className="text-xs text-[#888888] truncate font-normal">
                      {getDomain(item.url || '')}
                    </div>
                  </div>
                </div>
                
                <div className="col-span-1 flex items-center">
                  <Badge className={`text-xs px-2 py-1 rounded-full border-0 ${getStatusColor(item.status || 'Active')}`}>
                    {item.status || 'Active'}
                  </Badge>
                </div>
                
                <div className="col-span-2 flex items-center">
                  <Badge className={`text-xs px-3 py-1 rounded-full border-0 ${getCategoryColor(item.category || 'default')}`}>
                    {item.category || 'Uncategorized'}
                  </Badge>
                </div>
                
                <div className="col-span-2 flex items-center space-x-1">
                  {tags.map((tag, i) => (
                    <Badge key={i} variant="outline" className="text-xs px-2 py-1 rounded-full bg-white border-[#EAEAEA] text-[#888888]">
                      {tag}
                    </Badge>
                  ))}
                </div>
                
                <div className="col-span-1 flex items-center text-xs text-[#888888]">
                  {getDomain(item.url || '').split('.')[0]}
                </div>
                
                <div className="col-span-1 flex items-center justify-end space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(item.id);
                    }}
                    className="h-8 w-8 p-0 hover:bg-[#F7F7F5]"
                  >
                    <Star className={`h-4 w-4 ${item.favorite ? 'fill-[#585076] text-[#585076]' : 'text-[#888888]'}`} />
                  </Button>
                  {isHovered && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-[#F7F7F5]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreHorizontal className="h-4 w-4 text-[#888888]" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Expanded Detail View */}
              {isExpanded && (
                <div className="border-t border-[#EAEAEA] bg-white p-8 space-y-6">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-[#1A1A1A] mb-3">
                        {item.name || 'Untitled Item'}
                      </h3>
                      <div className="flex items-center space-x-6 text-sm text-[#888888]">
                        <div className="flex items-center">
                          <Globe className="h-4 w-4 mr-2" />
                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:text-[#585076] transition-colors">
                            {item.url}
                          </a>
                        </div>
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-2" />
                          Added {item.createdAt ? formatDate(new Date(item.createdAt)) : 'recently'}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(item)}
                      className="border-[#EAEAEA] hover:bg-[#F7F7F5]"
                    >
                      <Edit3 className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                      {/* AI Summary */}
                      <Card className="p-6 border border-[#EAEAEA]">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-semibold text-[#1A1A1A] flex items-center">
                            <Zap className="h-5 w-5 mr-3 text-[#585076]" />
                            AI Summary
                          </h4>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => generateSummaryMutation.mutate(item.id)}
                            disabled={generateSummaryMutation.isPending}
                            className="border-[#EAEAEA] hover:bg-[#F7F7F5]"
                          >
                            {generateSummaryMutation.isPending ? 'Generating...' : 'Regenerate'}
                          </Button>
                        </div>
                        <p className="text-sm text-[#1A1A1A] leading-relaxed">
                          {item.summary || 'No summary available. Click "Regenerate" to create an AI-powered summary of this content.'}
                        </p>
                      </Card>

                      {/* Comments & Activity */}
                      <Card className="p-6 border border-[#EAEAEA]">
                        <h4 className="font-semibold text-[#1A1A1A] mb-4 flex items-center">
                          <MessageSquare className="h-5 w-5 mr-3" />
                          Comments & Activity
                        </h4>
                        
                        {/* Comments List */}
                        <div className="space-y-4 mb-6">
                          {rowData?.comments.map((comment) => (
                            <div key={comment.id} className="flex space-x-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-[#F7F7F5] text-[#1A1A1A]">
                                  {comment.user.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-semibold text-[#1A1A1A]">{comment.user}</span>
                                  <span className="text-xs text-[#888888]">
                                    {formatDate(comment.timestamp)}
                                  </span>
                                </div>
                                <p className="text-sm text-[#1A1A1A] mt-1">{comment.content}</p>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Add Comment */}
                        <div className="flex space-x-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-[#585076] text-white">YU</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <Textarea
                              placeholder="Add a comment..."
                              value={rowData?.newComment || ''}
                              onChange={(e) => updateCommentInput(item.id, e.target.value)}
                              className="min-h-[80px] border-[#EAEAEA] focus:border-[#585076]"
                            />
                            <div className="flex justify-end mt-3">
                              <Button
                                size="sm"
                                onClick={() => addComment(item.id, rowData?.newComment || '')}
                                disabled={!rowData?.newComment?.trim()}
                                className="bg-[#585076] hover:bg-[#4a4465] text-white"
                              >
                                Comment
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                      {/* Metadata */}
                      <Card className="p-6 border border-[#EAEAEA]">
                        <h4 className="font-semibold text-[#1A1A1A] mb-4">Metadata</h4>
                        <div className="space-y-4">
                          <div>
                            <label className="text-xs font-semibold text-[#888888] uppercase tracking-wide">Category</label>
                            <Select
                              value={item.category || ''}
                              onValueChange={(value) => updateItemMutation.mutate({ id: item.id, updates: { category: value } })}
                            >
                              <SelectTrigger className="mt-2 border-[#EAEAEA] focus:border-[#585076]">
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
                            <label className="text-xs font-semibold text-[#888888] uppercase tracking-wide">Status</label>
                            <Select
                              value={item.status || 'Active'}
                              onValueChange={(value) => updateItemMutation.mutate({ id: item.id, updates: { status: value } })}
                            >
                              <SelectTrigger className="mt-2 border-[#EAEAEA] focus:border-[#585076]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Active">Active</SelectItem>
                                <SelectItem value="Pending">Pending</SelectItem>
                                <SelectItem value="Processing">Processing</SelectItem>
                                <SelectItem value="Archived">Archived</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <label className="text-xs font-semibold text-[#888888] uppercase tracking-wide">Tags</label>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {tags.map((tag, i) => (
                                <Badge key={i} variant="outline" className="text-xs border-[#EAEAEA] bg-white">
                                  {tag}
                                </Badge>
                              ))}
                              <Badge variant="outline" className="text-xs cursor-pointer hover:bg-[#F7F7F5] border-[#EAEAEA]">
                                + Add Tag
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </Card>

                      {/* Quick Actions */}
                      <Card className="p-6 border border-[#EAEAEA]">
                        <h4 className="font-semibold text-[#1A1A1A] mb-4">Quick Actions</h4>
                        <div className="space-y-3">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-start border-[#EAEAEA] hover:bg-[#F7F7F5]"
                            onClick={() => updateItemMutation.mutate({ id: item.id, updates: { status: 'Processing' } })}
                          >
                            <FileText className="h-4 w-4 mr-3" />
                            Mark as Processed
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-start border-[#EAEAEA] hover:bg-[#F7F7F5]"
                          >
                            <User className="h-4 w-4 mr-3" />
                            Assign User
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-start border-[#EAEAEA] hover:bg-[#F7F7F5]"
                            onClick={() => onToggleFavorite(item.id)}
                          >
                            <Star className="h-4 w-4 mr-3" />
                            {item.favorite ? 'Remove from Favorites' : 'Add to Favorites'}
                          </Button>
                          <Separator className="bg-[#EAEAEA]" />
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-start text-red-600 hover:text-red-700 border-[#EAEAEA] hover:bg-red-50"
                            onClick={() => onDelete(item.id)}
                          >
                            <Trash2 className="h-4 w-4 mr-3" />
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
    </div>
  );
}