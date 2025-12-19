import { storage } from "../storage";
import { KnowledgeItem, InsertKnowledgeItem } from "@shared/schema";

export class HierarchicalConsolidatedService {
  
  /**
   * Create a folder in the hierarchy
   */
  async createFolder(name: string, parentId: number | null = null): Promise<KnowledgeItem> {
    const hierarchyPath = await this.calculateHierarchyPath(parentId, name);
    
    const folderData: InsertKnowledgeItem = {
      name,
      url: `#folder-${Date.now()}`,
      description: `Folder: ${name}`,
      parentId,
      hierarchyPath,
      nodeType: "folder",
      isContainer: true,
      status: "Active",
      processingStatus: "complete",
      processed: true,
    };
    
    return await storage.createKnowledgeItem(folderData);
  }
  
  /**
   * Create a knowledge item in the hierarchy
   */
  async createHierarchicalItem(data: InsertKnowledgeItem): Promise<KnowledgeItem> {
    const hierarchyPath = await this.calculateHierarchyPath(data.parentId, data.name || 'item');
    
    const itemData: InsertKnowledgeItem = {
      ...data,
      hierarchyPath,
      nodeType: data.nodeType || "item",
      isContainer: data.isContainer || false,
      processingStatus: "complete",
      processed: true,
    };
    
    return await storage.createKnowledgeItem(itemData);
  }
  
  /**
   * Get the full tree structure
   */
  async getTree(): Promise<TreeNode[]> {
    const allItems = await storage.getAllKnowledgeItems();
    return this.buildTree(allItems);
  }
  
  /**
   * Get tree structure starting from a specific parent
   */
  async getSubTree(parentId: number | null): Promise<TreeNode[]> {
    const items = await storage.getKnowledgeItemsByParent(parentId);
    return this.buildTree(items);
  }
  
  /**
   * Move an item to a new parent
   */
  async moveItem(itemId: number, newParentId: number | null): Promise<KnowledgeItem | null> {
    const item = await storage.getKnowledgeItem(itemId);
    if (!item) return null;
    
    const newHierarchyPath = await this.calculateHierarchyPath(newParentId, item.name || 'item');
    
    const updated = await storage.updateKnowledgeItem(itemId, {
      parentId: newParentId,
      hierarchyPath: newHierarchyPath,
    });
    
    // Update all descendant paths
    if (updated) {
      await this.updateDescendantPaths(itemId, newHierarchyPath);
    }
    
    return updated || null;
  }
  
  /**
   * Get breadcrumb path for an item
   */
  async getBreadcrumbs(itemId: number): Promise<KnowledgeItem[]> {
    const item = await storage.getKnowledgeItem(itemId);
    if (!item) return [];
    
    const breadcrumbs: KnowledgeItem[] = [];
    let currentId = item.parentId;
    
    while (currentId) {
      const parent = await storage.getKnowledgeItem(currentId);
      if (parent) {
        breadcrumbs.unshift(parent);
        currentId = parent.parentId;
      } else {
        break;
      }
    }
    
    return breadcrumbs;
  }
  
  /**
   * Search within hierarchy
   */
  async searchInHierarchy(query: string, parentId?: number): Promise<KnowledgeItem[]> {
    const allItems = await storage.searchKnowledgeItems(query);
    
    if (parentId) {
      const parent = await storage.getKnowledgeItem(parentId);
      if (parent && parent.hierarchyPath) {
        return allItems.filter(item => 
          item.hierarchyPath && item.hierarchyPath.startsWith(parent.hierarchyPath)
        );
      }
    }
    
    return allItems;
  }
  
  /**
   * Get hierarchy statistics
   */
  async getHierarchyStats(): Promise<HierarchyStats> {
    const allItems = await storage.getAllKnowledgeItems();
    
    const stats = {
      totalItems: allItems.length,
      totalFolders: allItems.filter(item => item.nodeType === 'folder').length,
      totalContent: allItems.filter(item => item.nodeType === 'item').length,
      rootItems: allItems.filter(item => !item.parentId).length,
      maxDepth: 0,
      itemsByDepth: {} as Record<number, number>,
    };
    
    allItems.forEach(item => {
      if (item.hierarchyPath) {
        const depth = item.hierarchyPath.split('.').length - 1;
        stats.maxDepth = Math.max(stats.maxDepth, depth);
        stats.itemsByDepth[depth] = (stats.itemsByDepth[depth] || 0) + 1;
      }
    });
    
    return stats;
  }
  
  /**
   * Calculate hierarchy path for an item
   */
  private async calculateHierarchyPath(parentId: number | null, itemName: string): Promise<string> {
    if (!parentId) {
      return `root.${this.slugify(itemName)}`;
    }
    
    const parent = await storage.getKnowledgeItem(parentId);
    if (!parent || !parent.hierarchyPath) {
      return `root.${this.slugify(itemName)}`;
    }
    
    return `${parent.hierarchyPath}.${this.slugify(itemName)}`;
  }
  
  /**
   * Build tree structure from flat array of items
   */
  private buildTree(items: KnowledgeItem[]): TreeNode[] {
    const itemMap = new Map<number, TreeNode>();
    const rootNodes: TreeNode[] = [];
    
    // Create tree nodes
    items.forEach(item => {
      itemMap.set(item.id, {
        ...item,
        children: [],
      });
    });
    
    // Build parent-child relationships
    items.forEach(item => {
      const treeNode = itemMap.get(item.id);
      if (!treeNode) return;
      
      if (item.parentId) {
        const parent = itemMap.get(item.parentId);
        if (parent) {
          parent.children.push(treeNode);
        }
      } else {
        rootNodes.push(treeNode);
      }
    });
    
    return rootNodes;
  }
  
  /**
   * Update hierarchy paths for all descendants
   */
  private async updateDescendantPaths(itemId: number, newParentPath: string): Promise<void> {
    const descendants = await storage.getKnowledgeItemDescendants(newParentPath);
    
    for (const descendant of descendants) {
      if (descendant.id === itemId) continue;
      
      const newPath = descendant.hierarchyPath?.replace(
        new RegExp(`^${newParentPath}`), 
        newParentPath
      );
      
      if (newPath && newPath !== descendant.hierarchyPath) {
        await storage.updateKnowledgeItem(descendant.id, {
          hierarchyPath: newPath,
        });
      }
    }
  }
  
  /**
   * Convert string to URL-friendly slug
   */
  private slugify(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }
}

export interface TreeNode extends KnowledgeItem {
  children: TreeNode[];
}

export interface HierarchyStats {
  totalItems: number;
  totalFolders: number;
  totalContent: number;
  rootItems: number;
  maxDepth: number;
  itemsByDepth: Record<number, number>;
}

export const hierarchicalConsolidatedService = new HierarchicalConsolidatedService();