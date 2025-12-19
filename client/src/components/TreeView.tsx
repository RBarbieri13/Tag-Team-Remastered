import React, { useState } from 'react';
import styles from '../styles/TreeView.module.css';
import { cn } from '@/lib/utils';

interface TreeNode {
  id: string;
  label: string;
  count?: number;
  children?: TreeNode[];
  level?: number;
}

interface TreeViewProps {
  data: any;
  selectedCategory: string;
  onCategorySelect: (category: string, path: string[]) => void;
}

export default function TreeView({ data, selectedCategory, onCategorySelect }: TreeViewProps) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  const toggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const convertDataToNodes = (data: any, parentPath: string[] = []): TreeNode[] => {
    if (!data || typeof data !== 'object') return [];

    return Object.entries(data).map(([key, value]: [string, any]) => {
      const currentPath = [...parentPath, key];
      const hasSubcategories = value?.subcategories && Object.keys(value.subcategories).length > 0;
      const itemCount = value?.count || value?.items?.length || 0;

      return {
        id: currentPath.join('/'),
        label: key,
        count: itemCount,
        children: hasSubcategories ? convertDataToNodes(value?.subcategories, currentPath) : undefined,
        level: parentPath.length
      };
    });
  };

  const renderTreeNode = (node: TreeNode): React.ReactNode => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);
    const isSelected = selectedCategory === node.label;
    const level = node.level || 0;

    if (level === 0) {
      // Root level item with expand/collapse
      return (
        <div key={node.id}>
          <div 
            className={cn(styles.TreeItem_6685_37149, isSelected && styles.selected)}
            onClick={() => {
              if (hasChildren) {
                toggleNode(node.id);
              }
              onCategorySelect(node.label, node.id.split('/'));
            }}
          >
            <div className={styles.ExpandMoreFilled_6601_51143}>
              {hasChildren && (
                <svg 
                  width="19" 
                  height="20" 
                  viewBox="0 0 19 20" 
                  fill="none" 
                  xmlns="http://www.w3.org/2000/svg"
                  style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}
                >
                  <path d="M13.1337 7.06687L9.5 10.6927L5.86625 7.06687L4.75 8.18312L9.5 12.9331L14.25 8.18312L13.1337 7.06687Z" fill="currentColor" fillOpacity="0.87" />
                </svg>
              )}
            </div>
            <div className={styles.Typography_6601_51144}>
              <span className={styles.Default_6605_52865}>{node.label}</span>
            </div>
            {node.count !== undefined && (
              <span className={styles.ItemCount}>{node.count}</span>
            )}
          </div>
          
          {hasChildren && isExpanded && (
            <div>
              {node.children!.map(childNode => renderTreeNode(childNode))}
            </div>
          )}
        </div>
      );
    } else {
      // Child level items
      const isLeaf = !hasChildren;
      
      if (isLeaf) {
        // Leaf item without expand icon
        return (
          <div key={node.id}>
            <div 
              className={cn(styles.TreeItem_6685_37150, isSelected && styles.selected)}
              onClick={() => onCategorySelect(node.label, node.id.split('/'))}
            >
              <div className={styles.SpacingHorizontal_6601_51151}>
                <div className={styles.Frame_9159_95571}>
                  <div className={styles.Spacer_9140_90679}></div>
                </div>
              </div>
              <div className={styles.IconContainer_10307_142248}></div>
              <div className={styles.Typography_6601_51152}>
                <span className={styles.Default_6605_52865}>{node.label}</span>
              </div>
              {node.count !== undefined && (
                <span className={styles.ItemCount}>{node.count}</span>
              )}
            </div>
          </div>
        );
      } else {
        // Branch item with chevron
        return (
          <div key={node.id}>
            <div 
              className={cn(styles.TreeItem_6685_37154, isSelected && styles.selected)}
              onClick={() => {
                toggleNode(node.id);
                onCategorySelect(node.label, node.id.split('/'));
              }}
            >
              <div className={styles.SpacingHorizontal_6601_51151}>
                <div className={styles.Frame_9159_95571}>
                  <div className={styles.Spacer_9140_90679}></div>
                </div>
              </div>
              <div className={styles.IconContainer_10307_142081}>
                <div className={styles.ChevronRightFilled_6601_51148}>
                  <svg 
                    width="18" 
                    height="18" 
                    viewBox="0 0 18 18" 
                    fill="none" 
                    xmlns="http://www.w3.org/2000/svg"
                    style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                  >
                    <path d="M7.27869 4.5L6.22119 5.5575L9.65619 9L6.22119 12.4425L7.27869 13.5L11.7787 9L7.27869 4.5Z" fill="currentColor" fillOpacity="0.87" />
                  </svg>
                </div>
              </div>
              <div className={styles.Typography_6601_51149}>
                <span className={styles.Default_6605_52865}>{node.label}</span>
              </div>
              {node.count !== undefined && (
                <span className={styles.ItemCount}>{node.count}</span>
              )}
            </div>
            
            {isExpanded && (
              <div>
                {node.children!.map(childNode => renderTreeNode(childNode))}
              </div>
            )}
          </div>
        );
      }
    }
  };

  const treeNodes = convertDataToNodes(data);

  return (
    <div className={styles.TreeView_6478_92265}>
      {treeNodes.map(node => renderTreeNode(node))}
    </div>
  );
}