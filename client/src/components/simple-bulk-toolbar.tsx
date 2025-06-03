import { Trash2, Heart, HeartOff, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNotificationContext } from '@/components/notification-provider';

interface SimpleBulkToolbarProps {
  selectedItems: number[];
  totalItems: number;
  onClearSelection: () => void;
}

export function SimpleBulkToolbar({
  selectedItems,
  totalItems,
  onClearSelection,
}: SimpleBulkToolbarProps) {
  const { addNotification } = useNotificationContext();

  const handleBulkDelete = () => {
    if (confirm(`Are you sure you want to delete ${selectedItems.length} selected items?`)) {
      addNotification({
        type: 'info',
        title: 'Bulk Delete',
        description: `Would delete ${selectedItems.length} items (feature in development)`
      });
    }
  };

  const handleBulkFavorite = () => {
    addNotification({
      type: 'info',
      title: 'Bulk Favorite',
      description: `Would favorite ${selectedItems.length} items (feature in development)`
    });
  };

  const handleExport = () => {
    addNotification({
      type: 'info',
      title: 'Export',
      description: `Would export ${selectedItems.length} items (feature in development)`
    });
  };

  if (selectedItems.length === 0) return null;

  return (
    <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center gap-3">
        <Badge variant="secondary" className="bg-blue-100 text-blue-800">
          {selectedItems.length} of {totalItems} selected
        </Badge>
        
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={handleBulkFavorite}
            className="gap-1"
          >
            <Heart className="h-3 w-3" />
            Add to Favorites
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="gap-1"
          >
            <Download className="h-3 w-3" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="destructive"
          size="sm"
          onClick={handleBulkDelete}
          className="gap-1"
        >
          <Trash2 className="h-3 w-3" />
          Delete Selected
        </Button>
        
        <Button variant="ghost" size="sm" onClick={onClearSelection}>
          Clear Selection
        </Button>
      </div>
    </div>
  );
}