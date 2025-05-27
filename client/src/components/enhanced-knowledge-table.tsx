import { useState, useMemo } from "react";
import { Star, Edit, Delete, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { 
  StarIcon as StarOutline,
  PencilIcon,
  TrashIcon,
  ArrowTopRightOnSquareIcon,
  MagnifyingGlassIcon,
  ChevronUpIcon,
  ChevronDownIcon
} from "@heroicons/react/24/outline";
import { 
  StarIcon as StarSolid 
} from "@heroicons/react/24/solid";
import { format } from "date-fns";
import type { KnowledgeItem } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";

interface EnhancedKnowledgeTableProps {
  items: KnowledgeItem[];
  onToggleFavorite: (id: number, favorite: boolean) => void;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  isLoading?: boolean;
}

type SortField = "name" | "category" | "dateAdded" | "status" | "company";
type SortDirection = "asc" | "desc";

export function EnhancedKnowledgeTable({ 
  items, 
  onToggleFavorite, 
  onEdit, 
  onDelete, 
  isLoading 
}: EnhancedKnowledgeTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>("dateAdded");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const filteredAndSortedItems = useMemo(() => {
    let filtered = items.filter(item =>
      item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.company?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortField) {
        case "name":
          aValue = a.name || "";
          bValue = b.name || "";
          break;
        case "category":
          aValue = a.category || "";
          bValue = b.category || "";
          break;
        case "company":
          aValue = a.company || "";
          bValue = b.company || "";
          break;
        case "dateAdded":
          aValue = new Date(a.dateAdded);
          bValue = new Date(b.dateAdded);
          break;
        case "status":
          aValue = a.status;
          bValue = b.status;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [items, searchTerm, sortField, sortDirection]);

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedItems.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedItems, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredAndSortedItems.length / itemsPerPage);

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "AI Tools": return "bg-purple-100 text-purple-700";
      case "Programming": return "bg-blue-100 text-blue-700";
      case "Articles": return "bg-green-100 text-green-700";
      case "News": return "bg-yellow-100 text-yellow-700";
      case "Research": return "bg-red-100 text-red-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active": return "bg-green-100 text-green-700";
      case "Pending": return "bg-yellow-100 text-yellow-700";
      case "Error": return "bg-red-100 text-red-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-96 bg-white rounded-lg border border-gray-200">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">Loading knowledge items...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* Table Controls */}
      <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex-1 max-w-md relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-400" />
            </div>
            <Input
              placeholder="Search knowledge items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 shadow-md border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-200"
            />
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 font-medium">Show:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => setItemsPerPage(Number(e.target.value))}
              className="border border-gray-300 rounded-lg px-4 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-200"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <div className="bg-white px-4 py-2 rounded-lg shadow-md border border-gray-200">
              <span className="text-sm text-gray-600 font-medium">
                {filteredAndSortedItems.length} items
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Table */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="w-12"></TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-gray-100 min-w-[300px]"
                onClick={() => handleSort("name")}
              >
                <div className="flex items-center gap-2">
                  Name & URL
                  {sortField === "name" && (
                    sortDirection === "asc" ? <ChevronUpIcon className="w-4 h-4 text-indigo-600" /> : <ChevronDownIcon className="w-4 h-4 text-indigo-600" />
                  )}
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-gray-100 w-32"
                onClick={() => handleSort("category")}
              >
                <div className="flex items-center gap-2">
                  Category
                  {sortField === "category" && (
                    sortDirection === "asc" ? <ChevronUpIcon className="w-4 h-4 text-indigo-600" /> : <ChevronDownIcon className="w-4 h-4 text-indigo-600" />
                  )}
                </div>
              </TableHead>
              <TableHead className="w-28">Sub-Category</TableHead>
              <TableHead className="min-w-[200px]">Tags</TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-gray-100 w-24"
                onClick={() => handleSort("company")}
              >
                <div className="flex items-center gap-1">
                  Company
                  {sortField === "company" && (
                    sortDirection === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />
                  )}
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-gray-100 w-28"
                onClick={() => handleSort("dateAdded")}
              >
                <div className="flex items-center gap-1">
                  Date Added
                  {sortField === "dateAdded" && (
                    sortDirection === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />
                  )}
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-gray-100 w-24"
                onClick={() => handleSort("status")}
              >
                <div className="flex items-center gap-1">
                  Status
                  {sortField === "status" && (
                    sortDirection === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />
                  )}
                </div>
              </TableHead>
              <TableHead className="w-20">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedItems.map((item) => (
              <TableRow key={item.id} className="hover:bg-gray-50">
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onToggleFavorite(item.id, !item.favorite)}
                    className="p-2 h-9 w-9 hover:bg-yellow-50 hover:shadow-md transition-all duration-200 rounded-lg"
                  >
                    {item.favorite ? (
                      <StarSolid className="w-5 h-5 text-yellow-500" />
                    ) : (
                      <StarOutline className="w-5 h-5 text-gray-400 hover:text-yellow-500" />
                    )}
                  </Button>
                </TableCell>
                <TableCell className="py-3">
                  <div className="space-y-1">
                    <div className="font-medium text-sm text-gray-900">
                      {item.name || "Untitled"}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-indigo-600">
                      <a 
                        href={item.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:underline truncate max-w-[250px] flex items-center gap-1"
                      >
                        {item.url}
                        <ArrowTopRightOnSquareIcon className="w-3 h-3" />
                      </a>
                    </div>
                    {item.description && (
                      <div className="text-xs text-gray-600 line-clamp-2 max-w-[300px]">
                        {item.description}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {item.category && (
                    <Badge variant="secondary" className={getCategoryColor(item.category)}>
                      {item.category}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-gray-600">
                  {item.subCategory || "-"}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {item.tags?.slice(0, 3).map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs py-0 px-2">
                        {tag}
                      </Badge>
                    ))}
                    {item.tags && item.tags.length > 3 && (
                      <Badge variant="outline" className="text-xs py-0 px-2">
                        +{item.tags.length - 3}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-sm text-gray-600">
                  {item.company || "-"}
                </TableCell>
                <TableCell className="text-sm text-gray-500">
                  {format(new Date(item.dateAdded), "MMM dd")}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className={getStatusColor(item.status)}>
                    {item.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(item)}
                      className="p-2 h-9 w-9 hover:bg-blue-50 hover:shadow-md transition-all duration-200 rounded-lg"
                    >
                      <PencilIcon className="w-4 h-4 text-blue-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(item.id)}
                      className="p-2 h-9 w-9 text-red-600 hover:text-red-700 hover:bg-red-50 hover:shadow-md transition-all duration-200 rounded-lg"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredAndSortedItems.length)} of {filteredAndSortedItems.length} items
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-gray-600">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}