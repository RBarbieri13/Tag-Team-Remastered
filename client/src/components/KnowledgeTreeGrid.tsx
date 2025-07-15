import React, { useEffect, useState } from 'react';
import { TreeGridComponent, ColumnsDirective, ColumnDirective, 
         Inject, Page, Sort, Filter, Edit, Toolbar, ExcelExport, 
         ContextMenu, Resize, Reorder, Aggregate, AggregateColumnsDirective, 
         AggregateColumnDirective, AggregateDirective, AggregatesDirective } from '@syncfusion/ej2-react-treegrid';
import { useQuery } from '@tanstack/react-query';

interface TreeNode {
  id: string;
  name: string;
  type: string;
  category: string;
  subcategory?: string;
  tags: string[];
  functionality?: string;
  rating?: number;
  itemCount?: number;
  hasChildren?: boolean;
  parentId?: string;
  level?: number;
  children?: TreeNode[];
  source_url?: string;
}

export function KnowledgeTreeGrid() {
  const [treeData, setTreeData] = useState<TreeNode[]>([]);
  let treegridRef: any = null;
  
  // Load knowledge items data
  const { data: items, isLoading } = useQuery({
    queryKey: ['/api/knowledge-items-treegrid'],
    queryFn: async () => {
      const response = await fetch('/api/knowledge-items-treegrid');
      if (!response.ok) throw new Error('Failed to fetch knowledge items');
      return response.json();
    }
  });
  
  // Transform flat data to hierarchical structure
  const transformToTreeData = (items: any[]) => {
    if (!items || items.length === 0) return [];
    
    // Group by category and subcategory
    const categoryMap = new Map<string, TreeNode>();
    const subcategoryMap = new Map<string, TreeNode>();
    
    // Create category nodes
    items.forEach(item => {
      if (!categoryMap.has(item.category)) {
        categoryMap.set(item.category, {
          id: `cat-${item.category}`,
          name: item.category,
          type: 'category',
          category: item.category,
          hasChildren: true,
          level: 0,
          children: [],
          itemCount: 0,
          tags: []
        });
      }
      
      // Create subcategory nodes
      if (item.subcategory) {
        const subKey = `${item.category}-${item.subcategory}`;
        if (!subcategoryMap.has(subKey)) {
          subcategoryMap.set(subKey, {
            id: `sub-${subKey}`,
            name: item.subcategory,
            type: 'subcategory',
            category: item.category,
            subcategory: item.subcategory,
            hasChildren: true,
            level: 1,
            children: [],
            itemCount: 0,
            tags: []
          });
        }
      }
    });
    
    // Add items to appropriate nodes
    items.forEach(item => {
      const itemNode: TreeNode = {
        id: `item-${item.id}`,
        name: item.name || 'Unnamed Item',
        type: item.type || 'item',
        category: item.category,
        subcategory: item.subcategory,
        tags: item.tags || [],
        functionality: item.functionality || item.short_summary,
        rating: item.rating,
        level: item.subcategory ? 2 : 1,
        hasChildren: false,
        source_url: item.source_url
      };
      
      if (item.subcategory) {
        const subKey = `${item.category}-${item.subcategory}`;
        const subcategoryNode = subcategoryMap.get(subKey);
        if (subcategoryNode) {
          subcategoryNode.children!.push(itemNode);
          subcategoryNode.itemCount! = (subcategoryNode.itemCount || 0) + 1;
        }
      } else {
        const categoryNode = categoryMap.get(item.category);
        if (categoryNode) {
          categoryNode.children!.push(itemNode);
          categoryNode.itemCount! = (categoryNode.itemCount || 0) + 1;
        }
      }
    });
    
    // Build final tree structure
    const treeData: TreeNode[] = [];
    categoryMap.forEach((categoryNode, categoryName) => {
      // Add subcategories to categories
      subcategoryMap.forEach((subcategoryNode, subKey) => {
        if (subcategoryNode.category === categoryName) {
          categoryNode.children!.push(subcategoryNode);
          categoryNode.itemCount! = (categoryNode.itemCount || 0) + (subcategoryNode.itemCount || 0);
        }
      });
      
      treeData.push(categoryNode);
    });
    
    return treeData;
  };
  
  // Update tree data when items change
  useEffect(() => {
    if (items) {
      const transformed = transformToTreeData(items);
      setTreeData(transformed);
    }
  }, [items]);
  
  // Toolbar click handler
  const toolbarClick = (args: any) => {
    if (args.item.id === 'expandall') {
      treegridRef?.expandAll();
    } else if (args.item.id === 'collapseall') {
      treegridRef?.collapseAll();
    }
  };
  
  // Custom cell templates
  const nameTemplate = (props: any) => {
    const icon = props.type === 'category' ? '📁' : 
                 props.type === 'subcategory' ? '📂' : '📄';
    return (
      <div className="flex items-center gap-2">
        <span>{icon}</span>
        <span className="font-medium">{props.name}</span>
        {props.itemCount && props.itemCount > 0 && (
          <span className="text-xs text-gray-500">({props.itemCount})</span>
        )}
      </div>
    );
  };
  
  const tagsTemplate = (props: any) => {
    if (!props.tags || props.tags.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1">
        {props.tags.slice(0, 3).map((tag: string, i: number) => (
          <span key={i} className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
            {tag}
          </span>
        ))}
        {props.tags.length > 3 && (
          <span className="text-xs text-gray-500">+{props.tags.length - 3}</span>
        )}
      </div>
    );
  };
  
  const ratingTemplate = (props: any) => {
    if (!props.rating) return null;
    return (
      <div className="flex items-center gap-1">
        {[...Array(5)].map((_, i) => (
          <span key={i} className={i < props.rating ? 'text-yellow-400' : 'text-gray-300'}>
            ★
          </span>
        ))}
      </div>
    );
  };
  
  const urlTemplate = (props: any) => {
    if (!props.source_url) return null;
    return (
      <a 
        href={props.source_url} 
        target="_blank" 
        rel="noopener noreferrer"
        className="text-blue-600 hover:text-blue-800 text-sm"
      >
        🔗 Link
      </a>
    );
  };
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading knowledge tree...</div>
      </div>
    );
  }

  // Debug: Show tree data structure
  console.log('TreeGrid data:', { 
    itemsCount: items?.length || 0, 
    treeDataCount: treeData?.length || 0, 
    sampleTreeData: treeData?.slice(0, 2) 
  });

  // Fallback if Syncfusion doesn't work
  if (!treeData || treeData.length === 0) {
    return (
      <div className="p-4">
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h3 className="font-semibold text-yellow-800">TreeGrid Data Status</h3>
          <p className="text-yellow-700">
            API Items: {items?.length || 0} | Tree Data: {treeData?.length || 0}
          </p>
        </div>
        {items && items.length > 0 && (
          <div className="bg-white border rounded-lg p-4">
            <h3 className="font-semibold mb-2">Raw Data (First 5 items):</h3>
            <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">
              {JSON.stringify(items.slice(0, 5), null, 2)}
            </pre>
          </div>
        )}
      </div>
    );
  }
  
  return (
    <div className="h-full w-full">
      <TreeGridComponent
        dataSource={treeData}
        treeColumnIndex={0}
        childMapping="children"
        height="100%"
        allowPaging={false}
        allowSorting={true}
        allowFiltering={true}
        allowResizing={true}
        allowReordering={true}
        toolbar={['ExpandAll', 'CollapseAll', 'Search', 'Print', 'ExcelExport']}
        toolbarClick={toolbarClick}
        filterSettings={{ type: 'FilterBar', hierarchyMode: 'Parent', mode: 'Immediate' }}
        searchSettings={{ hierarchyMode: 'Parent', fields: ['name', 'functionality', 'tags'] }}
        rowHeight={28}
        gridLines="Horizontal"
        ref={treegrid => treegridRef = treegrid}
      >
        <ColumnsDirective>
          <ColumnDirective 
            field="name" 
            headerText="Knowledge Item" 
            width="300"
            template={nameTemplate}
          />
          <ColumnDirective 
            field="type" 
            headerText="Type" 
            width="100"
            textAlign="Left"
          />
          <ColumnDirective 
            field="tags" 
            headerText="Tags" 
            width="200"
            template={tagsTemplate}
            allowSorting={false}
          />
          <ColumnDirective 
            field="functionality" 
            headerText="Functionality" 
            width="250"
            clipMode="EllipsisWithTooltip"
          />
          <ColumnDirective 
            field="rating" 
            headerText="Rating" 
            width="100"
            template={ratingTemplate}
            textAlign="Center"
          />
          <ColumnDirective 
            field="itemCount" 
            headerText="Items" 
            width="80"
            textAlign="Center"
          />
          <ColumnDirective 
            field="source_url" 
            headerText="URL" 
            width="80"
            template={urlTemplate}
            textAlign="Center"
          />
        </ColumnsDirective>
        <AggregatesDirective>
          <AggregateDirective>
            <AggregateColumnsDirective>
              <AggregateColumnDirective 
                field="name" 
                type="Count"
                footerTemplate="Total Items: ${Count}"
              />
            </AggregateColumnsDirective>
          </AggregateDirective>
        </AggregatesDirective>
        <Inject services={[Page, Sort, Filter, Edit, Toolbar, ExcelExport, 
                           ContextMenu, Resize, Reorder, Aggregate]} />
      </TreeGridComponent>
    </div>
  );
}