import { db } from '../db';
import { knowledgeItemsV2 } from '../../shared/schema';
import { sql } from 'drizzle-orm';

export interface DistributionNode {
  path: string[];
  name: string;
  count: number;
  percentage: number;
  isLeaf: boolean;
  children: DistributionNode[];
  level: number;
  violatesLimit: boolean;
  parentPath?: string[];
}

export interface DistributionAnalysis {
  totalItems: number;
  maxLeafItems: number;
  maxLeafPercentage: number;
  violations: DistributionNode[];
  distributionTree: DistributionNode[];
  deepestLevel: number;
  leafCount: number;
}

export interface RebalancingConfig {
  maxLeafPercentage: number; // 5% = ~8 items per leaf
  maxItemsPerLeaf: number; // Hard limit
  minItemsForSplit: number; // Don't split if less than 4
  maxDepth: number; // Maximum hierarchy depth
  splitStrategies: ('semantic' | 'functional' | 'alphabetical')[];
}

export class DistributionAnalyzer {
  private config: RebalancingConfig;

  constructor(config: RebalancingConfig = {
    maxLeafPercentage: 5,
    maxItemsPerLeaf: 8,
    minItemsForSplit: 4,
    maxDepth: 6,
    splitStrategies: ['semantic', 'functional', 'alphabetical']
  }) {
    this.config = config;
  }

  /**
   * Analyze current distribution across all hierarchy levels
   */
  async analyzeDistribution(): Promise<DistributionAnalysis> {
    const totalItems = await this.getTotalItems();
    const maxLeafItems = Math.floor((totalItems * this.config.maxLeafPercentage) / 100);
    
    console.log(`🔍 Distribution Analysis:`);
    console.log(`   Total items: ${totalItems}`);
    console.log(`   Max leaf items: ${maxLeafItems} (${this.config.maxLeafPercentage}%)`);
    
    // Build distribution tree
    const distributionTree = await this.buildDistributionTree();
    
    // Find all violations
    const violations = this.findViolations(distributionTree, maxLeafItems);
    
    // Calculate metrics
    const leafCount = this.countLeafNodes(distributionTree);
    const deepestLevel = this.findDeepestLevel(distributionTree);
    
    return {
      totalItems,
      maxLeafItems,
      maxLeafPercentage: this.config.maxLeafPercentage,
      violations,
      distributionTree,
      deepestLevel,
      leafCount
    };
  }

  /**
   * Build hierarchical distribution tree from current data
   */
  private async buildDistributionTree(): Promise<DistributionNode[]> {
    // Get all items with their category hierarchy
    const items = await db
      .select({
        category: knowledgeItemsV2.category,
        subcategory: knowledgeItemsV2.subcategory,
        topicCategory: knowledgeItemsV2.topicCategory,
        parentNodes: knowledgeItemsV2.parentNodes,
        name: knowledgeItemsV2.name,
        id: knowledgeItemsV2.id
      })
      .from(knowledgeItemsV2);

    const totalItems = items.length;
    const categoryMap = new Map<string, DistributionNode>();
    
    // Build hierarchy map
    for (const item of items) {
      const hierarchy = this.extractHierarchy(item);
      
      // Create/update nodes for each level
      for (let level = 0; level < hierarchy.length; level++) {
        const path = hierarchy.slice(0, level + 1);
        const pathKey = path.join(' > ');
        
        if (!categoryMap.has(pathKey)) {
          categoryMap.set(pathKey, {
            path,
            name: path[path.length - 1],
            count: 0,
            percentage: 0,
            isLeaf: false,
            children: [],
            level,
            violatesLimit: false,
            parentPath: level > 0 ? path.slice(0, -1) : undefined
          });
        }
        
        const node = categoryMap.get(pathKey)!;
        node.count++;
      }
    }

    // Calculate percentages and identify leaf nodes
    for (const [pathKey, node] of categoryMap) {
      node.percentage = (node.count / totalItems) * 100;
      
      // Check if this is a leaf node (no children in the map)
      const hasChildren = Array.from(categoryMap.keys()).some(key => 
        key.startsWith(pathKey + ' > ') && key !== pathKey
      );
      node.isLeaf = !hasChildren;
      
      // Check if violates limit (only for leaf nodes)
      if (node.isLeaf) {
        node.violatesLimit = node.count > this.config.maxItemsPerLeaf;
      }
    }

    // Build tree structure
    const tree = this.buildTreeStructure(categoryMap);
    
    return tree;
  }

  /**
   * Extract hierarchy path from item data
   */
  private extractHierarchy(item: any): string[] {
    const hierarchy: string[] = [];
    
    // Primary category
    if (item.category) {
      hierarchy.push(item.category);
    } else if (item.topicCategory) {
      hierarchy.push(item.topicCategory);
    }
    
    // Subcategory
    if (item.subcategory) {
      hierarchy.push(item.subcategory);
    }
    
    // Try to extract from parentNodes JSON
    if (item.parentNodes) {
      try {
        const parentNodes = JSON.parse(item.parentNodes);
        if (Array.isArray(parentNodes)) {
          for (const node of parentNodes) {
            if (node.dimension === 'topic' && node.path && Array.isArray(node.path)) {
              // Use the path from parent nodes if it's more detailed
              if (node.path.length > hierarchy.length) {
                return node.path;
              }
            }
          }
        }
      } catch (e) {
        // Ignore JSON parsing errors
      }
    }
    
    return hierarchy.length > 0 ? hierarchy : ['Uncategorized'];
  }

  /**
   * Build tree structure from flat map
   */
  private buildTreeStructure(categoryMap: Map<string, DistributionNode>): DistributionNode[] {
    const rootNodes: DistributionNode[] = [];
    
    // First pass: collect all root nodes (level 0)
    for (const [pathKey, node] of categoryMap) {
      if (node.level === 0) {
        rootNodes.push(node);
      }
    }
    
    // Second pass: build parent-child relationships
    for (const [pathKey, node] of categoryMap) {
      if (node.parentPath) {
        const parentKey = node.parentPath.join(' > ');
        const parent = categoryMap.get(parentKey);
        if (parent) {
          parent.children.push(node);
        }
      }
    }
    
    // Sort children by count (descending)
    const sortChildren = (nodes: DistributionNode[]) => {
      nodes.sort((a, b) => b.count - a.count);
      nodes.forEach(node => sortChildren(node.children));
    };
    
    sortChildren(rootNodes);
    
    return rootNodes;
  }

  /**
   * Find all leaf nodes that violate the item limit
   */
  private findViolations(nodes: DistributionNode[], maxItems: number): DistributionNode[] {
    const violations: DistributionNode[] = [];
    
    const checkNode = (node: DistributionNode) => {
      if (node.isLeaf && node.count > maxItems) {
        violations.push(node);
      }
      
      node.children.forEach(checkNode);
    };
    
    nodes.forEach(checkNode);
    
    return violations.sort((a, b) => b.count - a.count);
  }

  /**
   * Count total leaf nodes
   */
  private countLeafNodes(nodes: DistributionNode[]): number {
    let count = 0;
    
    const countNode = (node: DistributionNode) => {
      if (node.isLeaf) {
        count++;
      }
      node.children.forEach(countNode);
    };
    
    nodes.forEach(countNode);
    
    return count;
  }

  /**
   * Find the deepest level in the tree
   */
  private findDeepestLevel(nodes: DistributionNode[]): number {
    let maxLevel = 0;
    
    const checkNode = (node: DistributionNode) => {
      maxLevel = Math.max(maxLevel, node.level);
      node.children.forEach(checkNode);
    };
    
    nodes.forEach(checkNode);
    
    return maxLevel;
  }

  /**
   * Get total number of items
   */
  private async getTotalItems(): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(knowledgeItemsV2);
    
    return result.count;
  }

  /**
   * Print distribution tree in a readable format
   */
  printDistributionTree(nodes: DistributionNode[], indent: string = ''): void {
    for (const node of nodes) {
      const violation = node.violatesLimit ? ' ⚠️' : '';
      const leafIndicator = node.isLeaf ? ' 🍃' : '';
      
      console.log(`${indent}${node.name}: ${node.count} items (${node.percentage.toFixed(1)}%)${violation}${leafIndicator}`);
      
      if (node.children.length > 0) {
        this.printDistributionTree(node.children, indent + '  ');
      }
    }
  }

  /**
   * Generate splitting recommendations for a category
   */
  async generateSplittingRecommendations(categoryPath: string[]): Promise<{
    category: string;
    currentCount: number;
    recommendedSplits: number;
    suggestedSubcategories: string[];
    strategy: string;
  }> {
    const category = categoryPath.join(' > ');
    
    // Get items in this category
    const items = await this.getItemsInCategory(categoryPath);
    
    const currentCount = items.length;
    const recommendedSplits = Math.ceil(currentCount / this.config.maxItemsPerLeaf);
    
    // Generate suggested subcategories (this will be enhanced with AI)
    const suggestedSubcategories = await this.generateSubcategories(categoryPath, items, recommendedSplits);
    
    return {
      category,
      currentCount,
      recommendedSplits,
      suggestedSubcategories,
      strategy: 'semantic'
    };
  }

  /**
   * Get items in a specific category
   */
  private async getItemsInCategory(categoryPath: string[]): Promise<any[]> {
    const items = await db
      .select()
      .from(knowledgeItemsV2);
    
    return items.filter(item => {
      const hierarchy = this.extractHierarchy(item);
      return this.pathMatches(hierarchy, categoryPath);
    });
  }

  /**
   * Check if a hierarchy path matches the target path
   */
  private pathMatches(hierarchy: string[], targetPath: string[]): boolean {
    if (hierarchy.length < targetPath.length) return false;
    
    for (let i = 0; i < targetPath.length; i++) {
      if (hierarchy[i] !== targetPath[i]) return false;
    }
    
    return true;
  }

  /**
   * Generate subcategories (placeholder for AI enhancement)
   */
  private async generateSubcategories(categoryPath: string[], items: any[], targetCount: number): Promise<string[]> {
    const category = categoryPath[categoryPath.length - 1];
    
    // Simple heuristic-based subcategory generation
    // This will be enhanced with AI in the next service
    const subcategories: string[] = [];
    
    if (category === 'AI Tools') {
      subcategories.push('Language Models', 'Computer Vision', 'Voice & Audio', 'Data Analysis', 'Automation Tools');
    } else if (category === 'SaaS') {
      subcategories.push('Productivity', 'Analytics', 'Marketing', 'Communication', 'Development');
    } else if (category === 'Development') {
      subcategories.push('Frontend', 'Backend', 'DevOps', 'Testing', 'Documentation');
    } else {
      // Generic subcategories
      for (let i = 1; i <= targetCount; i++) {
        subcategories.push(`${category} ${i}`);
      }
    }
    
    return subcategories.slice(0, targetCount);
  }
}