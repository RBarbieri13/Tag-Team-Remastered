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

// Sophisticated muted color palette for categories
const CATEGORY_COLORS = {
  'AI Tools': 'bg-[#D88C78] text-white', // Terracotta
  'SaaS': 'bg-[#9DB19B] text-white', // Sage Green
  'Development': 'bg-[#8AA1B1] text-white', // Dusty Blue
  'Design': 'bg-[#C8A97E] text-white', // Ochre
  'Marketing': 'bg-[#D88C78] text-white', // Terracotta
  'default': 'bg-[#C8A97E] text-white'
};

const STATUS_COLORS = {
  'Active': 'bg-[#9DB19B] text-white',
  'Pending': 'bg-[#C8A97E] text-white',
  'Processing': 'bg-[#8AA1B1] text-white',
  'Archived': 'bg-gray-200 text-gray-600'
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
    
    return { subCategory, smartTags: smartTags.slice(0, 2), useCase };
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
      {/* Fixed Table Header */}
      <div className="bg-[#F7F7F5] border-b border-[#EAEAEA] px-6 py-3">
        <div className="grid grid-cols-12 gap-4 text-sm font-semibold text-[#1A1A1A]">
          <div className="col-span-4">Name & Content Type</div>
          <div className="col-span-2">Category / Sub</div>
          <div className="col-span-2">Key Tags</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-2">Use Case</div>
          <div className="col-span-1">Actions</div>
        </div>
      </div>

      {/* Table Rows */}
      <div className="divide-y divide-[#EAEAEA]">
        {items.map((item) => {
          const { icon: ContentIcon, contentType, domain } = getContentInfo(item);
          const { subCategory, smartTags, useCase } = getSmartMetadata(item);
          const isHovered = hoveredRow === item.id;

          return (
            <div
              key={item.id}
              className={`px-6 py-3 transition-colors duration-150 ${
                isHovered ? 'bg-[#F7F7F5]' : 'bg-white'
              }`}
              onMouseEnter={() => setHoveredRow(item.id)}
              onMouseLeave={() => setHoveredRow(null)}
            >
              <div className="grid grid-cols-12 gap-4 items-center">
                {/* Name & Content Type */}
                <div className="col-span-4 min-w-0">
                  <div className="flex items-center space-x-2">
                    <div className="text-sm font-semibold text-[#1A1A1A] truncate">
                      {item.name || 'Untitled'}
                    </div>
                    {item.favorite && (
                      <Star className="h-4 w-4 fill-[#585076] text-[#585076] flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center space-x-1 mt-1">
                    <ContentIcon className="h-3 w-3 text-[#888888] flex-shrink-0" />
                    <span className="text-xs text-[#888888] truncate">{domain}</span>
                  </div>
                </div>

                {/* Category / Sub - Horizontal Layout */}
                <div className="col-span-2">
                  <div className="flex items-center gap-2">
                    <Badge 
                      className={`text-xs px-2 py-1 rounded-full border-0 ${
                        CATEGORY_COLORS[item.category as keyof typeof CATEGORY_COLORS] || CATEGORY_COLORS.default
                      }`}
                    >
                      {item.category || 'Uncategorized'}
                    </Badge>
                    {subCategory && (
                      <Badge 
                        variant="outline"
                        className="text-xs px-2 py-1 rounded-full bg-white border-[#EAEAEA] text-[#888888]"
                      >
                        {subCategory}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Key Tags - Horizontal Layout with Neutral Colors */}
                <div className="col-span-2">
                  <div className="flex items-center gap-1">
                    {smartTags.map((tag, i) => (
                      <Badge 
                        key={i}
                        className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border-0"
                      >
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Status */}
                <div className="col-span-1">
                  <Badge 
                    className={`text-xs px-2 py-1 rounded-full border-0 ${
                      STATUS_COLORS[item.status as keyof typeof STATUS_COLORS] || STATUS_COLORS.Active
                    }`}
                  >
                    {item.status || 'Active'}
                  </Badge>
                </div>

                {/* Use Case - Simplified Single Line */}
                <div className="col-span-2">
                  <div className="text-sm text-[#1A1A1A] truncate">{useCase}</div>
                </div>

                {/* Actions */}
                <div className="col-span-1 flex items-center justify-end space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onToggleFavorite(item.id)}
                    className="h-8 w-8 p-0 hover:bg-[#F7F7F5]"
                  >
                    <Star className={`h-4 w-4 ${
                      item.favorite ? 'fill-[#585076] text-[#585076]' : 'text-[#888888]'
                    }`} />
                  </Button>
                  {isHovered && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-[#F7F7F5]"
                      onClick={() => onEdit(item)}
                    >
                      <MoreHorizontal className="h-4 w-4 text-[#888888]" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}