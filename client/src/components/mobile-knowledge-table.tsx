import { useState } from "react";
import { Star, ExternalLink, Edit, Trash2, MoreVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { KnowledgeItem } from "@shared/schema";

interface MobileKnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

const getCompanyLogo = (url: string) => {
  if (!url) return null;
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  } catch {
    return null;
  }
};

const formatDate = (date: Date | string) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
  });
};

export function MobileKnowledgeTable({
  items,
  onToggleFavorite,
  onEdit,
  onDelete,
  isLoading = false
}: MobileKnowledgeTableProps) {
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  const toggleExpanded = (id: number) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedItems(newExpanded);
  };

  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        {[...Array(5)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <div className="text-lg font-medium">No knowledge items found</div>
        <div className="text-sm">Add some items to get started</div>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4">
      {items.map((item) => {
        const isExpanded = expandedItems.has(item.id);
        const logoUrl = getCompanyLogo(item.url);

        return (
          <Card key={item.id} className="transition-shadow hover:shadow-md">
            <CardContent className="p-4">
              {/* Header Row */}
              <div className="flex items-start gap-3 mb-2">
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src={logoUrl || undefined} />
                  <AvatarFallback className="text-xs">
                    {item.name?.charAt(0)?.toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 
                      className="font-medium text-sm leading-tight line-clamp-2 cursor-pointer"
                      onClick={() => toggleExpanded(item.id)}
                    >
                      {item.name || 'Untitled'}
                    </h3>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onToggleFavorite(item.id, !item.favorite)}
                      className="p-1 h-auto"
                    >
                      <Star 
                        className={`h-4 w-4 ${item.favorite ? 'fill-yellow-400 text-yellow-400' : 'text-gray-400'}`} 
                      />
                    </Button>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    {item.category && (
                      <Badge variant="secondary" className="text-xs px-2 py-0">
                        {item.category}
                      </Badge>
                    )}
                    <span>{formatDate(item.dateAdded)}</span>
                  </div>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="p-1 h-auto">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => window.open(item.url, '_blank')}>
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open Link
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEdit(item)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => onDelete(item.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Tags */}
              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {item.tags.slice(0, isExpanded ? undefined : 3).map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {!isExpanded && item.tags.length > 3 && (
                    <Badge 
                      variant="outline" 
                      className="text-xs cursor-pointer"
                      onClick={() => toggleExpanded(item.id)}
                    >
                      +{item.tags.length - 3}
                    </Badge>
                  )}
                </div>
              )}

              {/* Description */}
              {isExpanded && item.description && (
                <div className="text-sm text-gray-600 mb-2 line-clamp-3">
                  {item.description}
                </div>
              )}

              {/* URL */}
              {isExpanded && (
                <div className="text-xs text-blue-600 truncate">
                  {item.url}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}