import { useState } from "react";
import { 
  FunnelIcon,
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  Cog6ToothIcon,
  ViewColumnsIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  TrashIcon,
  StarIcon,
  TagIcon,
  BoltIcon,
  EyeIcon,
  EyeSlashIcon,
  Squares2X2Icon,
  ListBulletIcon
} from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AdvancedToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedItems: number[];
  totalItems: number;
  onBulkAction: (action: string, items: number[]) => void;
  onExport: (format: string) => void;
  onAddNew: () => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  availableColumns: string[];
  visibleColumns: string[];
  onColumnToggle: (column: string) => void;
  filters: any[];
  onFilterChange: (filters: any[]) => void;
}

export function AdvancedToolbar({
  searchQuery,
  onSearchChange,
  selectedItems,
  totalItems,
  onBulkAction,
  onExport,
  onAddNew,
  viewMode,
  onViewModeChange,
  availableColumns,
  visibleColumns,
  onColumnToggle,
  filters,
  onFilterChange
}: AdvancedToolbarProps) {
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const exportFormats = [
    { value: 'excel', label: 'Excel (.xlsx)', icon: '📊' },
    { value: 'csv', label: 'CSV (.csv)', icon: '📄' },
    { value: 'pdf', label: 'PDF (.pdf)', icon: '📋' },
    { value: 'json', label: 'JSON (.json)', icon: '🔧' }
  ];

  const bulkActions = [
    { value: 'favorite', label: 'Add to Favorites', icon: StarIcon },
    { value: 'categorize', label: 'Bulk Categorize', icon: TagIcon },
    { value: 'delete', label: 'Delete Selected', icon: TrashIcon, destructive: true }
  ];

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4 space-y-4">
      {/* Primary Toolbar */}
      <div className="flex items-center justify-between gap-4">
        {/* Left Section - Search & Filters */}
        <div className="flex items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search knowledge items..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 h-9"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={showAdvancedFilters ? "bg-blue-50 border-blue-200" : ""}
          >
            <FunnelIcon className="w-4 h-4 mr-2" />
            Filters
            {filters.length > 0 && (
              <Badge variant="secondary" className="ml-2 h-4 text-xs">
                {filters.length}
              </Badge>
            )}
          </Button>

          {/* Active Filters Display */}
          {filters.length > 0 && (
            <div className="flex items-center gap-1">
              {filters.slice(0, 3).map((filter, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {filter.label}
                </Badge>
              ))}
              {filters.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{filters.length - 3} more
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Right Section - Actions & Controls */}
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex border rounded-md">
            <Button
              variant={viewMode === 'grid' ? "default" : "ghost"}
              size="sm"
              onClick={() => onViewModeChange('grid')}
              className="rounded-r-none"
            >
              <Squares2X2Icon className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? "default" : "ghost"}
              size="sm"
              onClick={() => onViewModeChange('list')}
              className="rounded-l-none"
            >
              <ListBulletIcon className="w-4 h-4" />
            </Button>
          </div>

          {/* Column Visibility */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <ViewColumnsIcon className="w-4 h-4 mr-2" />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Show/Hide Columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {availableColumns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column}
                  checked={visibleColumns.includes(column)}
                  onCheckedChange={() => onColumnToggle(column)}
                >
                  {column}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Export Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <ArrowDownTrayIcon className="w-4 h-4 mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Export Format</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {exportFormats.map((format) => (
                <DropdownMenuItem
                  key={format.value}
                  onClick={() => onExport(format.value)}
                >
                  <span className="mr-2">{format.icon}</span>
                  {format.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Add New Button */}
          <Button onClick={onAddNew} size="sm" className="bg-blue-600 hover:bg-blue-700">
            <PlusIcon className="w-4 h-4 mr-2" />
            Add Knowledge
          </Button>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedItems.length > 0 && (
        <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-blue-900">
              {selectedItems.length} of {totalItems} items selected
            </span>
            <div className="flex items-center gap-2">
              {bulkActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={action.value}
                    variant="outline"
                    size="sm"
                    onClick={() => onBulkAction(action.value, selectedItems)}
                    className={action.destructive ? "border-red-200 text-red-600 hover:bg-red-50" : ""}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {action.label}
                  </Button>
                );
              })}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onBulkAction('clear', [])}
            className="text-blue-600"
          >
            Clear Selection
          </Button>
        </div>
      )}

      {/* Advanced Filters Panel */}
      {showAdvancedFilters && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Advanced Filters</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onFilterChange([])}
              className="text-gray-600"
            >
              Clear All
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Category
              </label>
              <Select>
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="programming">Programming</SelectItem>
                  <SelectItem value="design">Design</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Date Range
              </label>
              <Select>
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="Any time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="year">This Year</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Rating
              </label>
              <Select>
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="Any rating" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 Stars</SelectItem>
                  <SelectItem value="4">4+ Stars</SelectItem>
                  <SelectItem value="3">3+ Stars</SelectItem>
                  <SelectItem value="unrated">Unrated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
              Apply Filters
            </Button>
            <Button variant="outline" size="sm">
              Save Filter Set
            </Button>
          </div>
        </div>
      )}

      {/* Status Indicators */}
      <div className="flex items-center justify-between text-sm text-gray-600">
        <div className="flex items-center gap-4">
          <span>Showing {totalItems} items</span>
          {selectedItems.length > 0 && (
            <span className="text-blue-600 font-medium">
              {selectedItems.length} selected
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <BoltIcon className="w-4 h-4" />
          <span>AI Processing: 0 pending</span>
        </div>
      </div>
    </div>
  );
}