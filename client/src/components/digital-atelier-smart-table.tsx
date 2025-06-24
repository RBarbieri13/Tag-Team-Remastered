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

  // Generate enhanced metadata from item data
  const generateMetadata = (item: KnowledgeItem) => {
    const domain = getDomain(item.url || '');
    const tags = item.tags || [];
    
    // Generate contextual tags if none exist
    let finalTags = tags;
    if (tags.length === 0) {
      const generatedTags = [];
      if (domain.includes('github')) generatedTags.push('opensource', 'development');
      if (domain.includes('figma')) generatedTags.push('design', 'collaboration');
      if (domain.includes('openai')) generatedTags.push('ai', 'language-model');
      if (domain.includes('notion')) generatedTags.push('productivity', 'notes');
      if (domain.includes('youtube')) generatedTags.push('video', 'tutorial');
      if (domain.includes('docs.')) generatedTags.push('documentation');
      if (item.category?.toLowerCase().includes('ai')) generatedTags.push('artificial-intelligence');
      if (item.category?.toLowerCase().includes('saas')) generatedTags.push('software-service');
      finalTags = generatedTags.slice(0, 3);
    }
    
    // Determine use case based on category and domain
    let useCase = 'Reference';
    if (item.category === 'AI Tools') useCase = 'AI Workflow';
    if (item.category === 'Development') useCase = 'Code Library';
    if (item.category === 'Design') useCase = 'Design Assets';
    if (item.category === 'SaaS') useCase = 'Business Tools';
    if (item.category === 'Marketing') useCase = 'Campaign Resources';
    
    // Determine platform/technology
    let platform = domain.split('.')[0] || 'Web';
    if (domain.includes('github')) platform = 'GitHub';
    if (domain.includes('figma')) platform = 'Figma';
    if (domain.includes('notion')) platform = 'Notion';
    if (domain.includes('youtube')) platform = 'YouTube';
    if (domain.includes('google')) platform = 'Google';
    if (domain.includes('openai')) platform = 'OpenAI';
    if (domain.includes('microsoft')) platform = 'Microsoft';
    
    // Determine sub-category
    let subCategory = '';
    if (item.category === 'AI Tools') {
      if (domain.includes('openai') || finalTags.includes('language-model')) subCategory = 'Language Models';
      else if (finalTags.includes('image') || finalTags.includes('generation')) subCategory = 'Image Generation';
      else subCategory = 'General AI';
    }
    if (item.category === 'Development') {
      if (finalTags.includes('frontend')) subCategory = 'Frontend';
      else if (finalTags.includes('backend')) subCategory = 'Backend';
      else if (finalTags.includes('database')) subCategory = 'Database';
      else subCategory = 'Tools & Libraries';
    }
    if (item.category === 'Design') {
      if (finalTags.includes('ui') || finalTags.includes('interface')) subCategory = 'UI/UX';
      else if (finalTags.includes('icon') || finalTags.includes('graphics')) subCategory = 'Graphics';
      else subCategory = 'Design Systems';
    }
    
    // Determine priority based on favorite status and recent activity
    let priority = 'Normal';
    if (item.favorite) priority = 'High';
    else if (finalTags.length > 2 || item.summary) priority = 'Medium';
    
    // Determine content type based on URL and domain
    let contentType = 'Website';
    if (domain.includes('github')) contentType = 'Repository';
    if (domain.includes('youtube')) contentType = 'Video';
    if (domain.includes('docs.') || domain.includes('documentation')) contentType = 'Documentation';
    if (domain.includes('blog') || domain.includes('medium')) contentType = 'Article';
    if (domain.includes('api') || item.url?.includes('/api/')) contentType = 'API Reference';
    if (domain.includes('figma') || domain.includes('dribbble')) contentType = 'Design File';
    if (finalTags.includes('tutorial')) contentType = 'Tutorial';
    if (finalTags.includes('tool') || finalTags.includes('software')) contentType = 'Software Tool';
    
    // Calculate engagement score
    let engagementScore = 0;
    if (item.favorite) engagementScore += 3;
    if (item.summary) engagementScore += 2;
    if (finalTags.length > 0) engagementScore += finalTags.length;
    if (item.description) engagementScore += 1;
    
    let engagementLevel = 'Low';
    if (engagementScore >= 5) engagementLevel = 'High';
    else if (engagementScore >= 3) engagementLevel = 'Medium';
    
    // Determine recency
    const now = new Date();
    const created = item.createdAt ? new Date(item.createdAt) : now;
    const daysSinceAdded = Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
    
    let recency = 'Old';
    if (daysSinceAdded <= 7) recency = 'Recent';
    else if (daysSinceAdded <= 30) recency = 'This Month';
    else if (daysSinceAdded <= 90) recency = 'This Quarter';
    
    return {
      tags: finalTags,
      useCase,
      platform,
      subCategory,
      priority,
      contentType,
      engagementLevel,
      recency,
      daysSinceAdded
    };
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
      <div className="grid grid-cols-20 gap-2 px-6 py-4 bg-[#F7F7F5] text-sm font-semibold text-[#1A1A1A] border-b border-[#EAEAEA]">
        <div className="col-span-1"></div>
        <div className="col-span-4">Name & URL</div>
        <div className="col-span-2">Category & Sub</div>
        <div className="col-span-1">Status</div>
        <div className="col-span-1">Priority</div>
        <div className="col-span-2">Key Tags</div>
        <div className="col-span-2">Use Case & Platform</div>
        <div className="col-span-2">Content Type</div>
        <div className="col-span-2">Activity & Engagement</div>
        <div className="col-span-2">Added & Updated</div>
        <div className="col-span-1">Actions</div>
      </div>

      {/* Table Rows */}
      <div className="divide-y divide-[#EAEAEA]">
        {items.map((item) => {
          const isExpanded = expandedRows.has(item.id);
          const rowData = expandedRows.get(item.id);
          const isHovered = hoveredRow === item.id;
          const metadata = generateMetadata(item);

          return (
            <div key={item.id} className="bg-white">
              {/* Main Row */}
              <div 
                className={`grid grid-cols-20 gap-2 px-6 py-3 cursor-pointer transition-all duration-200 ${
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
                
                <div className="col-span-2 flex flex-col items-start">
                  <Badge className={`text-xs px-2 py-1 rounded-full border-0 mb-1 ${getCategoryColor(item.category || 'default')}`}>
                    {item.category || 'Uncategorized'}
                  </Badge>
                  {metadata.subCategory && (
                    <div className="text-xs text-[#888888] truncate">
                      {metadata.subCategory}
                    </div>
                  )}
                </div>
                
                <div className="col-span-1 flex items-center">
                  <Badge className={`text-xs px-2 py-1 rounded-full border-0 ${getStatusColor(item.status || 'Active')}`}>
                    {item.status || 'Active'}
                  </Badge>
                </div>
                
                <div className="col-span-1 flex items-center">
                  <Badge className={`text-xs px-2 py-1 rounded-full border-0 ${metadata.priority === 'High' ? 'bg-[#D88C78] text-white' : metadata.priority === 'Medium' ? 'bg-[#C8A97E] text-white' : 'bg-gray-200 text-gray-600'}`}>
                    {metadata.priority}
                  </Badge>
                </div>
                
                <div className="col-span-2 flex items-center space-x-1">
                  {metadata.tags.slice(0, 2).map((tag, i) => (
                    <Badge key={i} variant="outline" className="text-xs px-2 py-1 rounded-full bg-white border-[#EAEAEA] text-[#888888]">
                      {tag}
                    </Badge>
                  ))}
                  {metadata.tags.length > 2 && (
                    <span className="text-xs text-[#888888]">+{metadata.tags.length - 2}</span>
                  )}
                </div>
                
                <div className="col-span-2 flex flex-col items-start">
                  <div className="text-xs font-medium text-[#1A1A1A] truncate">
                    {metadata.useCase}
                  </div>
                  <div className="text-xs text-[#888888] truncate">
                    {metadata.platform}
                  </div>
                </div>
                
                <div className="col-span-2 flex flex-col items-start">
                  <div className="text-xs font-medium text-[#1A1A1A] truncate">
                    {metadata.contentType}
                  </div>
                  <div className="text-xs text-[#888888] truncate">
                    {item.summary ? 'AI Processed' : 'Raw Content'}
                  </div>
                </div>
                
                <div className="col-span-2 flex flex-col items-start">
                  <div className="text-xs font-medium text-[#1A1A1A] flex items-center">
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      metadata.engagementLevel === 'High' ? 'bg-[#9DB19B]' : 
                      metadata.engagementLevel === 'Medium' ? 'bg-[#C8A97E]' : 'bg-gray-300'
                    }`}></div>
                    {metadata.engagementLevel} Activity
                  </div>
                  <div className="text-xs text-[#888888] truncate">
                    {metadata.recency}
                  </div>
                </div>
                
                <div className="col-span-2 flex flex-col items-start text-xs text-[#888888]">
                  <div className="flex items-center">
                    <Calendar className="h-3 w-3 mr-1" />
                    Added {item.createdAt ? formatDate(new Date(item.createdAt)) : 'recently'}
                  </div>
                  {item.updatedAt && item.updatedAt !== item.createdAt && (
                    <div className="flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      Updated {formatDate(new Date(item.updatedAt))}
                    </div>
                  )}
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
                          {item.summary || `This ${metadata.contentType.toLowerCase()} from ${metadata.platform} appears to be related to ${item.category || 'general resources'}. Click "Regenerate" to create an AI-powered summary of this content based on its URL and metadata.`}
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
                            {metadata.subCategory && (
                              <div className="mt-1 text-xs text-[#888888]">
                                Sub-category: {metadata.subCategory}
                              </div>
                            )}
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
                            <label className="text-xs font-semibold text-[#888888] uppercase tracking-wide">Content Details</label>
                            <div className="mt-2 space-y-2">
                              <div className="text-xs">
                                <span className="font-medium">Type:</span> {metadata.contentType}
                              </div>
                              <div className="text-xs">
                                <span className="font-medium">Platform:</span> {metadata.platform}
                              </div>
                              <div className="text-xs">
                                <span className="font-medium">Use Case:</span> {metadata.useCase}
                              </div>
                              <div className="text-xs">
                                <span className="font-medium">Engagement:</span> {metadata.engagementLevel}
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="text-xs font-semibold text-[#888888] uppercase tracking-wide">Tags</label>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {(item.tags || metadata.tags || []).map((tag, i) => (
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