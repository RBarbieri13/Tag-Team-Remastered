import { useState, useMemo } from "react";
import { Star, Edit, Delete, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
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

  const getCategoryColor = (category: string) => {
    const colors: Record<string, { bg: string; text: string }> = {
      "AI Tools": { bg: "#f3e8ff", text: "#7c3aed" },
      "Programming": { bg: "#dbeafe", text: "#2563eb" },
      "Articles": { bg: "#dcfce7", text: "#16a34a" },
      "News": { bg: "#fef3c7", text: "#d97706" },
      "Research": { bg: "#fee2e2", text: "#dc2626" },
      "Documentation": { bg: "#f3f4f6", text: "#374151" },
    };
    return colors[category] || { bg: "#f3f4f6", text: "#374151" };
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, { bg: string; text: string }> = {
      "Active": { bg: "#dcfce7", text: "#16a34a" },
      "Pending": { bg: "#fef3c7", text: "#d97706" },
      "Error": { bg: "#fee2e2", text: "#dc2626" },
      "Deprecated": { bg: "#f3f4f6", text: "#6b7280" },
    };
    return colors[status] || { bg: "#f3f4f6", text: "#6b7280" };
  };

  const columns: GridColDef[] = useMemo(() => [
    {
      field: 'favorite',
      headerName: '',
      width: 50,
      sortable: false,
      renderCell: (params) => (
        <IconButton
          size="small"
          onClick={() => onToggleFavorite(params.row.id, !params.row.favorite)}
          style={{ color: params.row.favorite ? '#fbbf24' : '#d1d5db' }}
        >
          {params.row.favorite ? <Star size={16} /> : <StarBorder size={16} />}
        </IconButton>
      ),
    },
    {
      field: 'name',
      headerName: 'Name & URL',
      flex: 2,
      minWidth: 200,
      renderCell: (params) => (
        <Box sx={{ py: 1 }}>
          <Box sx={{ fontWeight: 500, fontSize: '0.875rem', mb: 0.5 }}>
            {params.row.name || 'Untitled'}
          </Box>
          <Link
            href={params.row.url}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ 
              fontSize: '0.75rem', 
              color: '#6366f1',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              '&:hover': { textDecoration: 'underline' }
            }}
          >
            {params.row.url.length > 40 ? `${params.row.url.substring(0, 40)}...` : params.row.url}
            <ExternalLink size={12} />
          </Link>
          {params.row.description && (
            <Tooltip title={params.row.description} arrow>
              <Box sx={{ 
                fontSize: '0.75rem', 
                color: '#64748b', 
                mt: 0.5,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {params.row.description.length > 60 
                  ? `${params.row.description.substring(0, 60)}...` 
                  : params.row.description
                }
              </Box>
            </Tooltip>
          )}
        </Box>
      ),
    },
    {
      field: 'category',
      headerName: 'Category',
      width: 130,
      renderCell: (params) => {
        if (!params.value) return null;
        const colors = getCategoryColor(params.value);
        return (
          <Chip
            label={params.value}
            size="small"
            sx={{
              backgroundColor: colors.bg,
              color: colors.text,
              fontSize: '0.75rem',
              height: '24px'
            }}
          />
        );
      },
    },
    {
      field: 'subCategory',
      headerName: 'Sub-Category',
      width: 120,
      renderCell: (params) => (
        <Box sx={{ fontSize: '0.875rem', color: '#374151' }}>
          {params.value || '-'}
        </Box>
      ),
    },
    {
      field: 'tags',
      headerName: 'Tags',
      flex: 1,
      minWidth: 150,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, py: 0.5 }}>
          {params.value && params.value.slice(0, 3).map((tag: string, index: number) => (
            <Chip
              key={index}
              label={tag}
              size="small"
              variant="outlined"
              sx={{ 
                fontSize: '0.625rem', 
                height: '20px',
                '& .MuiChip-label': { px: 1 }
              }}
            />
          ))}
          {params.value && params.value.length > 3 && (
            <Tooltip title={params.value.slice(3).join(', ')} arrow>
              <Chip
                label={`+${params.value.length - 3}`}
                size="small"
                variant="outlined"
                sx={{ 
                  fontSize: '0.625rem', 
                  height: '20px',
                  '& .MuiChip-label': { px: 1 }
                }}
              />
            </Tooltip>
          )}
        </Box>
      ),
    },
    {
      field: 'company',
      headerName: 'Company',
      width: 100,
      renderCell: (params) => (
        <Box sx={{ fontSize: '0.875rem', color: '#374151' }}>
          {params.value || '-'}
        </Box>
      ),
    },
    {
      field: 'dateAdded',
      headerName: 'Date Added',
      width: 110,
      renderCell: (params) => (
        <Box sx={{ fontSize: '0.875rem', color: '#6b7280' }}>
          {format(new Date(params.value), "MMM dd, yyyy")}
        </Box>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 100,
      renderCell: (params) => {
        const colors = getStatusColor(params.value);
        return (
          <Chip
            label={params.value}
            size="small"
            sx={{
              backgroundColor: colors.bg,
              color: colors.text,
              fontSize: '0.75rem',
              height: '24px'
            }}
          />
        );
      },
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 80,
      getActions: (params) => [
        <GridActionsCellItem
          icon={<Edit size={16} />}
          label="Edit"
          onClick={() => onEdit(params.row)}
        />,
        <GridActionsCellItem
          icon={<Delete size={16} />}
          label="Delete"
          onClick={() => onDelete(params.row.id)}
          showInMenu
        />,
      ],
    },
  ], [onToggleFavorite, onEdit, onDelete]);

  const rows = useMemo(() => items.map(item => ({
    id: item.id,
    favorite: item.favorite,
    name: item.name,
    url: item.url,
    category: item.category,
    subCategory: item.subCategory,
    tags: item.tags,
    company: item.company,
    dateAdded: item.dateAdded,
    status: item.status,
    description: item.description,
  })), [items]);

  if (isLoading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: 400,
        backgroundColor: 'white',
        borderRadius: '12px',
        border: '1px solid #e2e8f0'
      }}>
        <Box sx={{ textAlign: 'center' }}>
          <Box sx={{ 
            width: 32, 
            height: 32, 
            border: '2px solid #6366f1', 
            borderTop: '2px solid transparent',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <Box sx={{ color: '#64748b' }}>Loading knowledge items...</Box>
        </Box>
      </Box>
    );
  }

  return (
    <ThemeProvider theme={dataGridTheme}>
      <Box sx={{ 
        height: 600, 
        width: '100%', 
        backgroundColor: 'white',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        overflow: 'hidden'
      }}>
        <DataGrid
          rows={rows}
          columns={columns}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          rowsPerPageOptions={[10, 25, 50, 100]}
          checkboxSelection={false}
          disableSelectionOnClick
          components={{ Toolbar: GridToolbar }}
          componentsProps={{
            toolbar: {
              showQuickFilter: true,
              quickFilterProps: { debounceMs: 500 },
            },
          }}
          getRowHeight={() => 'auto'}
          sx={{
            '& .MuiDataGrid-cell': {
              padding: '8px',
            },
            '& .MuiDataGrid-row': {
              minHeight: '60px !important',
            }
          }}
          initialState={{
            sorting: {
              sortModel: [{ field: 'dateAdded', sort: 'desc' }],
            },
          }}
        />
      </Box>
    </ThemeProvider>
  );
}