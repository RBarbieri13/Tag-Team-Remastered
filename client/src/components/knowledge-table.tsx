import { useState } from "react";
import { format } from "date-fns";
import { Star, Edit, Trash2, ExternalLink, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { KnowledgeItem } from "@shared/schema";

interface KnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

type SortField = "name" | "category" | "dateAdded" | "status";
type SortDirection = "asc" | "desc";

export function KnowledgeTable({ items, onToggleFavorite, onEdit, onDelete, isLoading }: KnowledgeTableProps) {
  const [sortField, setSortField] = useState<SortField>("dateAdded");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const sortedItems = [...items].sort((a, b) => {
    let aValue: any = a[sortField];
    let bValue: any = b[sortField];

    if (sortField === "dateAdded") {
      aValue = new Date(aValue).getTime();
      bValue = new Date(bValue).getTime();
    } else if (typeof aValue === "string") {
      aValue = aValue.toLowerCase();
      bValue = bValue.toLowerCase();
    }

    if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
    if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      "AI Tools": "bg-purple-100 text-purple-800",
      "Programming": "bg-blue-100 text-blue-800",
      "Articles": "bg-green-100 text-green-800",
      "News": "bg-yellow-100 text-yellow-800",
      "Research": "bg-red-100 text-red-800",
      "Documentation": "bg-gray-100 text-gray-800",
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      "Active": "bg-green-100 text-green-800",
      "Pending": "bg-yellow-100 text-yellow-800",
      "Error": "bg-red-100 text-red-800",
      "Deprecated": "bg-gray-100 text-gray-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8 text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading knowledge items...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8 text-center">
          <p className="text-slate-600 mb-4">No knowledge items found</p>
          <p className="text-sm text-slate-500">Add your first knowledge item to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Table Header */}
      <div className="bg-slate-50 px-6 py-3 border-b border-slate-200">
        <div className="grid grid-cols-12 gap-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <div className="col-span-3 flex items-center space-x-2">
            <span>Name & URL</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0"
              onClick={() => handleSort("name")}
            >
              <ArrowUpDown className="w-3 h-3" />
            </Button>
          </div>
          <div className="col-span-2 flex items-center space-x-2">
            <span>Category</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0"
              onClick={() => handleSort("category")}
            >
              <ArrowUpDown className="w-3 h-3" />
            </Button>
          </div>
          <div className="col-span-2">Sub-Category</div>
          <div className="col-span-2 flex items-center space-x-2">
            <span>Date Added</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0"
              onClick={() => handleSort("dateAdded")}
            >
              <ArrowUpDown className="w-3 h-3" />
            </Button>
          </div>
          <div className="col-span-1">Status</div>
          <div className="col-span-1">Company</div>
          <div className="col-span-1">Actions</div>
        </div>
      </div>

      {/* Table Body */}
      <div className="divide-y divide-slate-200">
        {sortedItems.map((item) => (
          <div key={item.id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
            <div className="grid grid-cols-12 gap-4 items-center">
              {/* Name & URL */}
              <div className="col-span-3">
                <div className="flex items-start space-x-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`mt-1 h-auto p-0 ${
                      item.favorite ? "text-yellow-500 hover:text-yellow-600" : "text-gray-300 hover:text-yellow-500"
                    }`}
                    onClick={() => onToggleFavorite(item.id, !item.favorite)}
                  >
                    <Star className={`w-4 h-4 ${item.favorite ? "fill-current" : ""}`} />
                  </Button>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-medium text-slate-900 truncate">
                      {item.name || "Untitled"}
                    </h3>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:text-primary/80 truncate block flex items-center gap-1"
                    >
                      {item.url}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    {item.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Category */}
              <div className="col-span-2">
                {item.category && (
                  <Badge variant="secondary" className={getCategoryColor(item.category)}>
                    {item.category}
                  </Badge>
                )}
              </div>

              {/* Sub-Category */}
              <div className="col-span-2">
                <span className="text-sm text-slate-600">{item.subCategory || "-"}</span>
              </div>

              {/* Date Added */}
              <div className="col-span-2">
                <span className="text-sm text-slate-500">
                  {format(new Date(item.dateAdded), "MMM dd, yyyy")}
                </span>
              </div>

              {/* Status */}
              <div className="col-span-1">
                <Badge variant="secondary" className={getStatusColor(item.status)}>
                  {item.status}
                </Badge>
              </div>

              {/* Company */}
              <div className="col-span-1">
                <span className="text-sm text-slate-600">{item.company || "-"}</span>
              </div>

              {/* Actions */}
              <div className="col-span-1">
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-1 text-slate-400 hover:text-primary"
                    onClick={() => onEdit(item)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-1 text-slate-400 hover:text-destructive"
                    onClick={() => onDelete(item.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Tags */}
            {item.tags && item.tags.length > 0 && (
              <div className="mt-3 ml-8">
                <div className="flex flex-wrap gap-1">
                  {item.tags.map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Pagination could be added here */}
    </div>
  );
}
