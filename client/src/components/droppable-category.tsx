import { useDroppable } from '@dnd-kit/core';
import { FolderIcon } from '@heroicons/react/24/outline';
import { FolderIcon as FolderIconSolid } from '@heroicons/react/24/solid';

interface DroppableCategoryProps {
  category: string;
  count: number;
  isSelected: boolean;
  isOver: boolean;
  onClick: () => void;
}

export function DroppableCategory({ 
  category, 
  count, 
  isSelected, 
  isOver, 
  onClick 
}: DroppableCategoryProps) {
  const { setNodeRef } = useDroppable({
    id: `category-${category}`,
  });

  return (
    <div ref={setNodeRef}>
      <button
        onClick={onClick}
        className={`w-full flex items-center px-2 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
          isSelected
            ? "bg-indigo-100 text-indigo-900 dark:bg-indigo-900 dark:text-indigo-100"
            : isOver
            ? "bg-green-100 text-green-900 border-2 border-green-300 shadow-md"
            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white"
        }`}
      >
        {isSelected ? (
          <FolderIconSolid className="mr-3 h-4 w-4 flex-shrink-0" />
        ) : (
          <FolderIcon className="mr-3 h-4 w-4 flex-shrink-0" />
        )}
        {category}
        <span className={`ml-auto inline-block py-0.5 px-2 text-xs rounded-full ${
          isSelected 
            ? "bg-indigo-200 text-indigo-800 dark:bg-indigo-800 dark:text-indigo-200"
            : isOver
            ? "bg-green-200 text-green-800"
            : "bg-gray-100 text-gray-600 dark:bg-gray-600 dark:text-gray-300"
        }`}>
          {count}
        </span>
        {isOver && (
          <div className="absolute inset-0 bg-green-200 opacity-20 rounded-md pointer-events-none" />
        )}
      </button>
    </div>
  );
}