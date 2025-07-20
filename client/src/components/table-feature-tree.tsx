import React, { useState } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TreeNode {
  label: string;
  children?: TreeNode[];
  type?: 'category' | 'feature' | 'value';
}

const tableFeatureTree: TreeNode = {
  label: 'Table',
  children: [
    {
      label: 'Cell',
      children: [
        {
          label: 'Content type',
          children: [
            { label: 'Text / Plain', type: 'value' },
            { label: 'URL / Link', type: 'value' },
            { label: 'Badge / Tag', type: 'value' },
            { label: 'Rating (1-5 stars)', type: 'value' },
            { label: 'Icon + Text', type: 'value' },
            { label: 'Array / List', type: 'value' },
            { label: 'Date / Timestamp', type: 'value' }
          ]
        },
        {
          label: 'Interaction',
          children: [
            { label: 'Read-only', type: 'value' },
            {
              label: 'Editable',
              children: [
                { label: 'Click to expand', type: 'value' },
                { label: 'Hover to preview', type: 'value' },
                { label: 'Star toggle', type: 'value' },
                { label: 'Action menu', type: 'value' }
              ]
            }
          ]
        },
        {
          label: 'Content',
          children: [
            { label: 'Empty', type: 'value' },
            { label: 'Truncated (ellipsis)', type: 'value' },
            { label: 'Full text', type: 'value' },
            { label: 'Rich formatted', type: 'value' }
          ]
        },
        {
          label: 'Data quality',
          children: [
            { label: 'Valid', type: 'value' },
            { label: 'Missing', type: 'value' },
            { label: 'Placeholder', type: 'value' }
          ]
        },
        {
          label: 'Accessories',
          children: [
            { label: 'Tooltip on hover', type: 'value' },
            { label: 'Sort indicator', type: 'value' },
            { label: 'Filter icon', type: 'value' }
          ]
        }
      ]
    },
    {
      label: 'Row',
      children: [
        {
          label: 'Interaction',
          children: [
            { label: 'Normal (24px height)', type: 'value' },
            { label: 'Hover (highlight)', type: 'value' },
            { label: 'Selected (blue)', type: 'value' },
            { label: 'Expanded (variable)', type: 'value' }
          ]
        },
        {
          label: 'States',
          children: [
            { label: 'Collapsed', type: 'value' },
            { label: 'Expanding (hover 500ms)', type: 'value' },
            { label: 'Expanded', type: 'value' }
          ]
        },
        {
          label: 'Actions',
          children: [
            { label: 'Expand/Collapse', type: 'value' },
            { label: 'Select', type: 'value' },
            { label: 'Edit', type: 'value' },
            { label: 'Delete', type: 'value' },
            { label: 'View Relations', type: 'value' }
          ]
        }
      ]
    },
    {
      label: 'Column',
      children: [
        {
          label: 'Width',
          children: [
            { label: 'Fixed (ID: 60px)', type: 'value' },
            { label: 'Flexible (Name: 1fr)', type: 'value' },
            { label: 'Min/Max constrained', type: 'value' },
            { label: 'Auto-sized', type: 'value' }
          ]
        },
        {
          label: 'Visibility',
          children: [
            { label: 'Always visible', type: 'value' },
            { label: 'Conditional', type: 'value' }
          ]
        },
        {
          label: 'Actions',
          children: [
            { label: 'Sort (asc/desc)', type: 'value' },
            {
              label: 'Filter',
              children: [
                { label: 'Type filter', type: 'value' },
                { label: 'Category filter', type: 'value' },
                { label: 'Rating filter', type: 'value' },
                { label: 'Date range', type: 'value' }
              ]
            },
            { label: 'Resize (future)', type: 'value' }
          ]
        }
      ]
    },
    {
      label: 'Top bar',
      children: [
        {
          label: 'Title',
          children: [
            { label: 'Logo & Title', type: 'value' }
          ]
        },
        {
          label: 'Command format',
          children: [
            {
              label: 'Search',
              children: [
                { label: 'Global search', type: 'value' },
                { label: 'Instant filter', type: 'value' }
              ]
            },
            {
              label: 'Controls',
              children: [
                { label: 'Filter button', type: 'value' },
                { label: 'View toggle', type: 'value' }
              ]
            }
          ]
        }
      ]
    },
    {
      label: 'Tabs',
      children: [
        {
          label: 'Category tabs',
          children: [
            { label: 'All (blue)', type: 'value' },
            { label: 'AI Tools (purple)', type: 'value' },
            { label: 'SaaS (green)', type: 'value' },
            { label: 'Development (orange)', type: 'value' },
            { label: 'E-commerce (pink)', type: 'value' },
            { label: '[Dynamic categories]', type: 'value' }
          ]
        },
        {
          label: 'Tab features',
          children: [
            { label: 'Color coding', type: 'value' },
            { label: 'Item count', type: 'value' },
            { label: 'Active indicator', type: 'value' }
          ]
        }
      ]
    },
    {
      label: 'Keyboard support',
      children: [
        {
          label: 'Navigation',
          children: [
            { label: 'Tab (next field)', type: 'value' },
            { label: 'Arrow keys', type: 'value' },
            { label: 'Enter (expand)', type: 'value' }
          ]
        },
        {
          label: 'Actions',
          children: [
            { label: 'Space (toggle)', type: 'value' },
            { label: 'Delete key', type: 'value' },
            { label: 'Escape (close)', type: 'value' }
          ]
        }
      ]
    },
    {
      label: 'Error handling',
      children: [
        { label: 'Loading states', type: 'value' },
        { label: 'Empty states', type: 'value' },
        { label: 'Network errors', type: 'value' },
        { label: 'Validation errors', type: 'value' }
      ]
    }
  ]
};

interface TreeNodeComponentProps {
  node: TreeNode;
  level?: number;
}

function TreeNodeComponent({ node, level = 0 }: TreeNodeComponentProps) {
  const [isExpanded, setIsExpanded] = useState(level < 2);
  const hasChildren = node.children && node.children.length > 0;

  const nodeStyles = {
    category: 'font-semibold text-gray-900',
    feature: 'font-medium text-gray-700',
    value: 'text-gray-600'
  };

  const getNodeType = (): 'category' | 'feature' | 'value' => {
    if (node.type) return node.type;
    if (level === 0) return 'category';
    if (hasChildren) return 'feature';
    return 'value';
  };

  return (
    <div className="select-none">
      <div
        className={cn(
          "flex items-center py-1 px-2 hover:bg-gray-50 cursor-pointer rounded",
          level === 0 && "font-bold text-lg"
        )}
        style={{ paddingLeft: `${level * 20 + 8}px` }}
        onClick={() => hasChildren && setIsExpanded(!isExpanded)}
      >
        {hasChildren && (
          <span className="mr-1">
            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </span>
        )}
        {!hasChildren && <span className="mr-5" />}
        
        <span className={nodeStyles[getNodeType()]}>{node.label}</span>
      </div>
      
      {isExpanded && hasChildren && (
        <div>
          {node.children!.map((child, index) => (
            <TreeNodeComponent key={index} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function TableFeatureTree() {
  return (
    <div className="bg-white rounded-lg shadow-lg p-6 font-mono text-sm">
      <h2 className="text-2xl font-bold mb-4">TagTeam Knowledge Hub - Table Feature Structure</h2>
      <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
        <TreeNodeComponent node={tableFeatureTree} />
      </div>
    </div>
  );
}