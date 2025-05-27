import { useState } from 'react';
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  FunnelIcon, 
  XMarkIcon, 
  TagIcon, 
  BuildingOfficeIcon,
  FolderIcon 
} from '@heroicons/react/24/outline';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface FilterChip {
  id: string;
  type: 'category' | 'tag' | 'company' | 'status';
  value: string;
  label: string;
  color: string;
}

interface DragDropFiltersProps {
  categories: string[];
  tags: string[];
  companies: string[];
  onFiltersChange: (filters: FilterChip[]) => void;
}

function DraggableFilterChip({ chip }: { chip: FilterChip }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: chip.id
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  const getIcon = () => {
    switch (chip.type) {
      case 'category': return <FolderIcon className="w-3 h-3" />;
      case 'tag': return <TagIcon className="w-3 h-3" />;
      case 'company': return <BuildingOfficeIcon className="w-3 h-3" />;
      default: return <FunnelIcon className="w-3 h-3" />;
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium cursor-grab hover:shadow-md transition-all ${chip.color}`}
    >
      {getIcon()}
      {chip.label}
    </div>
  );
}

function DroppableArea({ 
  activeFilters, 
  onRemoveFilter 
}: { 
  activeFilters: FilterChip[];
  onRemoveFilter: (id: string) => void;
}) {
  return (
    <div className="min-h-[60px] p-4 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
      {activeFilters.length === 0 ? (
        <div className="flex items-center justify-center h-full text-gray-500">
          <FunnelIcon className="w-5 h-5 mr-2" />
          Drag filters here to combine them
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {activeFilters.map((filter) => (
            <Badge
              key={filter.id}
              className={`${filter.color} relative group cursor-default`}
            >
              <span className="flex items-center gap-1">
                {filter.type === 'category' && <FolderIcon className="w-3 h-3" />}
                {filter.type === 'tag' && <TagIcon className="w-3 h-3" />}
                {filter.type === 'company' && <BuildingOfficeIcon className="w-3 h-3" />}
                {filter.label}
              </span>
              <button
                onClick={() => onRemoveFilter(filter.id)}
                className="ml-1 opacity-60 hover:opacity-100 transition-opacity"
              >
                <XMarkIcon className="w-3 h-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export function DragDropFilters({ categories, tags, companies, onFiltersChange }: DragDropFiltersProps) {
  const [activeFilters, setActiveFilters] = useState<FilterChip[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Create available filter chips
  const availableFilters: FilterChip[] = [
    ...categories.map(cat => ({
      id: `category-${cat}`,
      type: 'category' as const,
      value: cat,
      label: `Category: ${cat}`,
      color: 'bg-blue-100 text-blue-800 border-blue-200'
    })),
    ...tags.slice(0, 10).map(tag => ({
      id: `tag-${tag}`,
      type: 'tag' as const,
      value: tag,
      label: `Tag: ${tag}`,
      color: 'bg-green-100 text-green-800 border-green-200'
    })),
    ...companies.slice(0, 8).map(company => ({
      id: `company-${company}`,
      type: 'company' as const,
      value: company,
      label: `Company: ${company}`,
      color: 'bg-purple-100 text-purple-800 border-purple-200'
    }))
  ];

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && over.id === 'filter-drop-zone') {
      const draggedFilter = availableFilters.find(f => f.id === active.id);
      if (draggedFilter && !activeFilters.find(f => f.id === draggedFilter.id)) {
        const newFilters = [...activeFilters, draggedFilter];
        setActiveFilters(newFilters);
        onFiltersChange(newFilters);
      }
    }
    
    setActiveId(null);
  };

  const removeFilter = (id: string) => {
    const newFilters = activeFilters.filter(f => f.id !== id);
    setActiveFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const clearAllFilters = () => {
    setActiveFilters([]);
    onFiltersChange([]);
  };

  const activeFilter = availableFilters.find(f => f.id === activeId);

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="space-y-4 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FunnelIcon className="w-5 h-5 text-indigo-500" />
            <h3 className="font-semibold text-gray-900">Advanced Filters</h3>
          </div>
          {activeFilters.length > 0 && (
            <Button 
              onClick={clearAllFilters}
              variant="outline" 
              size="sm"
              className="text-gray-600 hover:text-red-600"
            >
              Clear All
            </Button>
          )}
        </div>

        {/* Filter Palette */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">
            Available Filters (drag to combine)
          </label>
          <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-md border">
            <SortableContext items={availableFilters.map(f => f.id)} strategy={verticalListSortingStrategy}>
              {availableFilters
                .filter(f => !activeFilters.find(af => af.id === f.id))
                .map((chip) => (
                  <DraggableFilterChip key={chip.id} chip={chip} />
                ))}
            </SortableContext>
          </div>
        </div>

        {/* Drop Zone */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">
            Active Filters
          </label>
          <div id="filter-drop-zone">
            <DroppableArea 
              activeFilters={activeFilters}
              onRemoveFilter={removeFilter}
            />
          </div>
        </div>
      </div>

      {/* Drag Overlay */}
      <DragOverlay>
        {activeFilter && (
          <div className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium shadow-lg ${activeFilter.color}`}>
            {activeFilter.type === 'category' && <FolderIcon className="w-3 h-3" />}
            {activeFilter.type === 'tag' && <TagIcon className="w-3 h-3" />}
            {activeFilter.type === 'company' && <BuildingOfficeIcon className="w-3 h-3" />}
            {activeFilter.label}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}