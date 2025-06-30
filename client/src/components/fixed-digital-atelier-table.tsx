import { useState } from 'react';
import { ChevronDown, ChevronRight, Star, MoreHorizontal, Link, FileText, Play, Globe, Database, Code, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { KnowledgeItem } from '@/../../shared/schema';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface FixedDigitalAtelierTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

// Vibrant color palette for better visibility
const CATEGORY_COLORS = {
  'AI Tools': 'bg-red-500 text-white',
  'SaaS': 'bg-green-500 text-white', 
  'Development': 'bg-blue-500 text-white',
  'Design': 'bg-purple-500 text-white',
  'Marketing': 'bg-orange-500 text-white',
  'E-commerce': 'bg-yellow-500 text-black',
  'Education': 'bg-indigo-500 text-white',
  'Uncategorized': 'bg-gray-500 text-white',
  'default': 'bg-gray-500 text-white'
};

const STATUS_COLORS = {
  'Active': 'bg-green-600 text-white',
  'Pending': 'bg-yellow-600 text-white',
  'Processing': 'bg-blue-600 text-white',
  'Archived': 'bg-gray-500 text-white'
};

export function FixedDigitalAtelierTable({ items, onToggleFavorite, onEdit, onDelete, isLoading }: FixedDigitalAtelierTableProps) {
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  // Get content type icon and info
  const getContentInfo = (item: KnowledgeItem) => {
    const url = item.url || '';
    const domain = url.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    
    let icon = Link;
    let contentType = 'Website';
    
    if (domain.includes('github')) {
      icon = Code;
      contentType = 'Repository';
    } else if (domain.includes('youtube')) {
      icon = Play;
      contentType = 'Video';
    } else if (domain.includes('docs.') || url.includes('documentation')) {
      icon = FileText;
      contentType = 'Documentation';
    } else if (domain.includes('figma') || domain.includes('dribbble')) {
      icon = Palette;
      contentType = 'Design File';
    } else if (domain.includes('api') || url.includes('/api/')) {
      icon = Database;
      contentType = 'API Reference';
    }
    
    return { icon, contentType, domain };
  };

  // Get smart categorization
  const getSmartMetadata = (item: KnowledgeItem) => {
    const { domain } = getContentInfo(item);
    
    // Generate sub-category
    let subCategory = '';
    if (item.category === 'AI Tools') {
      if (domain.includes('openai')) subCategory = 'Language Models';
      else if (domain.includes('midjourney') || domain.includes('dalle')) subCategory = 'Image Generation';
      else subCategory = 'General AI';
    } else if (item.category === 'Development') {
      if (domain.includes('github')) subCategory = 'Code Repository';
      else subCategory = 'Tools & Libraries';
    } else if (item.category === 'SaaS') {
      if (domain.includes('productiv') || domain.includes('notion')) subCategory = 'Productivity';
      else subCategory = 'Business Tools';
    }
    
    // Generate smart tags
    let smartTags = item.tags || [];
    if (smartTags.length === 0) {
      if (domain.includes('github')) smartTags = ['opensource', 'development'];
      else if (domain.includes('ai') || domain.includes('openai')) smartTags = ['ai', 'automation'];
      else if (domain.includes('design')) smartTags = ['ui', 'design'];
      else smartTags = ['tool', 'reference'];
    }
    
    // Use case
    let useCase = 'Reference';
    if (item.category === 'AI Tools') useCase = 'AI Workflow';
    else if (item.category === 'Development') useCase = 'Code Library';
    else if (item.category === 'Design') useCase = 'Design Assets';
    else if (item.category === 'SaaS') useCase = 'Business Tools';
    else if (item.category === 'E-commerce') useCase = 'E-commerce';
    else if (item.category === 'Education') useCase = 'Learning';
    
    // Priority based on favorite and recency
    let priority = 'Normal';
    if (item.favorite) priority = 'High';
    else if (item.createdAt) {
      const daysSince = Math.floor((Date.now() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60 * 24));
      if (daysSince <= 7) priority = 'Recent';
    }
    
    return { subCategory, smartTags: smartTags.slice(0, 2), useCase, priority };
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-[#EAEAEA] overflow-hidden">
        <div className="space-y-0">
          {[...Array(15)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-50 animate-pulse border-b border-[#EAEAEA] last:border-b-0" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-[#EAEAEA] overflow-hidden">
      {/* Enhanced Table Header with More Columns */}
      <div className="bg-[#F7F7F5] border-b border-[#EAEAEA] px-4 py-3">
        <div className="grid grid-cols-16 gap-2 text-sm font-semibold text-[#1A1A1A]">
          <div className="col-span-3">Name & Content Type</div>
          <div className="col-span-2">Category / Sub</div>
          <div className="col-span-2">Key Tags</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-2">Use Case</div>
          <div className="col-span-2">Platform & Source</div>
          <div className="col-span-2">Date Added</div>
          <div className="col-span-1">Priority</div>
          <div className="col-span-1">Actions</div>
        </div>
      </div>

      {/* Table Rows */}
      <div className="divide-y divide-[#EAEAEA]">
        {items.map((item) => {
          const { icon: ContentIcon, contentType, domain } = getContentInfo(item);
          const { subCategory, smartTags, useCase, priority } = getSmartMetadata(item);
          const isHovered = hoveredRow === item.id;

          return (
            <div
              key={item.id}
              className={`px-4 py-2 transition-colors duration-150 border-b border-gray-100 hover:bg-blue-50 cursor-pointer ${
                isHovered ? 'bg-blue-50' : 'bg-white'
              }`}
              onMouseEnter={() => setHoveredRow(item.id)}
              onMouseLeave={() => setHoveredRow(null)}
              onClick={() => window.open(item.url, '_blank')}
            >
              <div className="grid grid-cols-16 gap-2 items-center text-sm">
                {/* Name & Content Type */}
                <div className="col-span-3 min-w-0">
                  <div className="flex items-center space-x-2">
                    <ContentIcon className="h-4 w-4 text-blue-500 flex-shrink-0" />
                    <div className="font-medium text-gray-900 truncate">
                      {item.name || 'Untitled'}
                    </div>
                    {item.favorite && (
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400 flex-shrink-0" />
                    )}
                  </div>
                  <div className="text-xs text-gray-500 truncate mt-0.5">{domain}</div>
                </div>

                {/* Category / Sub - Horizontal Layout */}
                <div className="col-span-2">
                  <div className="flex items-center gap-1">
                    <Badge 
                      className={`text-xs px-2 py-1 rounded ${
                        CATEGORY_COLORS[item.category as keyof typeof CATEGORY_COLORS] || CATEGORY_COLORS.default
                      }`}
                    >
                      {item.category || 'Uncategorized'}
                    </Badge>
                    {subCategory && (
                      <Badge 
                        variant="outline"
                        className="text-xs px-1 py-0.5 rounded bg-gray-100 text-gray-600 border-0"
                      >
                        {subCategory}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Key Tags - Vibrant Colors */}
                <div className="col-span-2">
                  <div className="flex items-center gap-1">
                    {smartTags.map((tag, i) => (
                      <Badge 
                        key={i}
                        className={`text-xs px-2 py-0.5 rounded ${
                          i === 0 ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                        }`}
                      >
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Status */}
                <div className="col-span-1">
                  <Badge 
                    className={`text-xs px-2 py-1 rounded ${
                      STATUS_COLORS[item.status as keyof typeof STATUS_COLORS] || STATUS_COLORS.Active
                    }`}
                  >
                    {item.status || 'Active'}
                  </Badge>
                </div>

                {/* Use Case */}
                <div className="col-span-2">
                  <div className="text-sm text-gray-700 font-medium truncate">{useCase}</div>
                </div>

                {/* Platform & Source */}
                <div className="col-span-2">
                  <div className="text-sm text-gray-600 truncate">{contentType}</div>
                  <div className="text-xs text-gray-400 truncate">{domain}</div>
                </div>

                {/* Date Added */}
                <div className="col-span-2">
                  <div className="text-xs text-gray-600">
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Unknown'}
                  </div>
                </div>

                {/* Priority */}
                <div className="col-span-1">
                  <Badge 
                    className={`text-xs px-1 py-0.5 rounded ${
                      priority === 'High' ? 'bg-red-100 text-red-700' : 
                      priority === 'Recent' ? 'bg-green-100 text-green-700' : 
                      'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {priority}
                  </Badge>
                </div>

                {/* Actions */}
                <div className="col-span-1 flex items-center justify-center space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(item.id);
                    }}
                    className="h-6 w-6 p-0 hover:bg-yellow-100"
                  >
                    <Star className={`h-3 w-3 ${
                      item.favorite ? 'fill-yellow-400 text-yellow-400' : 'text-gray-400'
                    }`} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 hover:bg-blue-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(item);
                    }}
                  >
                    <MoreHorizontal className="h-3 w-3 text-gray-400" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}