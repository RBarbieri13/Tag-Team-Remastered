import { useState } from 'react';
import { Star, Eye, FileText, Trash2, Plus, ExternalLink } from 'lucide-react';
import { KnowledgeItem } from '@shared/schema';
import { Button } from '@/components/ui/button';

interface ElegantKnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

function StarRating({ rating, onChange }: { rating: number; onChange: (rating: number) => void }) {
  return (
    <div className="flex items-center space-x-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => onChange(star)}
          className="text-gray-300 hover:text-yellow-400 transition-colors"
        >
          <Star 
            className={`w-4 h-4 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : ''}`} 
          />
        </button>
      ))}
    </div>
  );
}

function ContentTypePill({ type }: { type: string }) {
  const getTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'blog':
        return 'bg-green-100 text-green-800';
      case 'research':
        return 'bg-blue-100 text-blue-800';
      case 'tutorial':
        return 'bg-orange-100 text-orange-800';
      case 'video':
        return 'bg-purple-100 text-purple-800';
      case 'documentation':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(type)}`}>
      {type}
    </span>
  );
}

function TagsList({ tags, onAddTag }: { tags: string[]; onAddTag: () => void }) {
  return (
    <div className="flex items-center space-x-1 flex-wrap">
      {tags?.slice(0, 3).map((tag, index) => (
        <span key={index} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-700">
          {tag}
        </span>
      ))}
      {tags?.length > 3 && (
        <span className="text-xs text-gray-500">+{tags.length - 3}</span>
      )}
      <button
        onClick={onAddTag}
        className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
      >
        <Plus className="w-3 h-3 text-gray-500" />
      </button>
    </div>
  );
}

export function ElegantKnowledgeTable({ 
  items, 
  onToggleFavorite, 
  onEdit, 
  onDelete,
  isLoading 
}: ElegantKnowledgeTableProps) {
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-8 text-center text-gray-500">
          Loading knowledge items...
        </div>
      </div>
    );
  }

  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace('www.', '');
    } catch {
      return url;
    }
  };

  const getContentType = (item: KnowledgeItem) => {
    const url = item.url?.toLowerCase() || '';
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'Video';
    if (url.includes('blog') || url.includes('medium.com')) return 'Blog';
    if (url.includes('docs') || url.includes('documentation')) return 'Documentation';
    if (url.includes('tutorial')) return 'Tutorial';
    if (url.includes('research') || url.includes('arxiv')) return 'Research';
    return 'Article';
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* Table Header */}
      <div className="bg-gray-50 border-b border-gray-200 px-6 py-3">
        <div className="grid grid-cols-12 gap-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
          <div className="col-span-1"></div> {/* Star + Favicon */}
          <div className="col-span-4">Title</div>
          <div className="col-span-1">Sub-Category</div>
          <div className="col-span-1">Rating</div>
          <div className="col-span-1">Source</div>
          <div className="col-span-1">Content Type</div>
          <div className="col-span-2">Tags</div>
          <div className="col-span-1">Date Added</div>
          <div className="col-span-1">Actions</div>
        </div>
      </div>

      {/* Table Body */}
      <div className="divide-y divide-gray-100">
        {items.map((item) => {
          const domain = getDomain(item.url || '');
          const contentType = getContentType(item);
          
          return (
            <div
              key={item.id}
              className="px-6 py-4 hover:bg-gray-50 transition-colors duration-150"
              onMouseEnter={() => setHoveredRow(item.id)}
              onMouseLeave={() => setHoveredRow(null)}
            >
              <div className="grid grid-cols-12 gap-4 items-center">
                {/* Star + Favicon */}
                <div className="col-span-1 flex items-center space-x-2">
                  <button
                    onClick={() => onToggleFavorite(item.id)}
                    className="text-gray-300 hover:text-yellow-400 transition-colors"
                  >
                    <Star 
                      className={`w-4 h-4 ${item.favorite ? 'fill-yellow-400 text-yellow-400' : ''}`} 
                    />
                  </button>
                  <div className="w-5 h-5 bg-gray-100 rounded flex items-center justify-center text-xs font-medium text-gray-600">
                    {domain.charAt(0).toUpperCase()}
                  </div>
                </div>

                {/* Title */}
                <div className="col-span-4">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-gray-900 hover:text-blue-600 transition-colors line-clamp-2"
                    title={item.url}
                  >
                    {item.name}
                  </a>
                  {item.description && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-1">{item.description}</p>
                  )}
                </div>

                {/* Sub-Category */}
                <div className="col-span-1">
                  <button className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
                    {item.subCategory || '-'}
                  </button>
                </div>

                {/* Rating */}
                <div className="col-span-1">
                  <StarRating 
                    rating={0} 
                    onChange={(rating) => console.log('Rating:', rating)} 
                  />
                </div>

                {/* Source */}
                <div className="col-span-1">
                  <span className="text-sm text-gray-600">{domain}</span>
                </div>

                {/* Content Type */}
                <div className="col-span-1">
                  <ContentTypePill type={contentType} />
                </div>

                {/* Tags */}
                <div className="col-span-2">
                  <TagsList 
                    tags={item.tags || []} 
                    onAddTag={() => console.log('Add tag')} 
                  />
                </div>

                {/* Date Added */}
                <div className="col-span-1">
                  <span className="text-sm text-gray-500">
                    {item.dateAdded ? new Date(item.dateAdded).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: '2-digit'
                    }) : '-'}
                  </span>
                </div>

                {/* Actions */}
                <div className="col-span-1">
                  <div className="flex items-center space-x-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-gray-400 hover:text-gray-600"
                      title="View Details"
                      onClick={() => onEdit(item)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-gray-400 hover:text-gray-600"
                      title="View Transcript"
                    >
                      <FileText className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-gray-400 hover:text-red-600"
                      title="Delete"
                      onClick={() => onDelete(item.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {items.length === 0 && (
        <div className="p-8 text-center text-gray-500">
          No knowledge items found
        </div>
      )}
    </div>
  );
}