import { db } from '../db';
import { knowledgeItemsV2 } from '../../shared/schema';
import { eq, and, sql } from 'drizzle-orm';
import { DistributionAnalyzer, DistributionNode, DistributionAnalysis, RebalancingConfig } from './distributionAnalyzer';
import { AICategorizer, SplitRecommendation } from './aiCategorizer';

export interface RebalancingOperation {
  id: string;
  timestamp: Date;
  type: 'split' | 'merge' | 'move';
  categoryPath: string[];
  itemsAffected: number;
  newStructure: DistributionNode[];
  status: 'pending' | 'completed' | 'failed';
  reasoning: string;
}

export interface RebalancingPlan {
  id: string;
  timestamp: Date;
  currentAnalysis: DistributionAnalysis;
  operations: RebalancingOperation[];
  estimatedResult: {
    totalLeafNodes: number;
    maxLeafItems: number;
    violationsResolved: number;
  };
  confidence: number;
}

export interface RebalancingResult {
  planId: string;
  success: boolean;
  itemsReorganized: number;
  categoriesCreated: number;
  categoriesRemoved: number;
  executionTime: number;
  beforeAnalysis: DistributionAnalysis;
  afterAnalysis: DistributionAnalysis;
  operations: RebalancingOperation[];
  errors: string[];
}

export class GranularRebalancingEngine {
  private analyzer: DistributionAnalyzer;
  private categorizer: AICategorizer;
  private config: RebalancingConfig;

  constructor(config?: Partial<RebalancingConfig>) {
    this.config = {
      maxLeafPercentage: 4.3,  // ~7 items per leaf for 173 total
      maxItemsPerLeaf: 7,      // Changed from 8 to 7 as requested
      minItemsForSplit: 4,
      maxDepth: 6,
      splitStrategies: ['semantic', 'functional', 'alphabetical'],
      ...config
    };
    
    this.analyzer = new DistributionAnalyzer(this.config);
    this.categorizer = new AICategorizer();
  }

  /**
   * Analyze current distribution and generate rebalancing plan
   */
  async createRebalancingPlan(): Promise<RebalancingPlan> {
    console.log('🔄 Creating Granular Rebalancing Plan');
    console.log('='.repeat(40));
    
    const startTime = Date.now();
    const analysis = await this.analyzer.analyzeDistribution();
    
    console.log(`\n📊 Current Distribution Analysis:`);
    console.log(`   Total items: ${analysis.totalItems}`);
    console.log(`   Max leaf items: ${analysis.maxLeafItems}`);
    console.log(`   Current violations: ${analysis.violations.length}`);
    console.log(`   Deepest level: ${analysis.deepestLevel}`);
    console.log(`   Leaf nodes: ${analysis.leafCount}`);
    
    console.log('\n📈 Current Distribution Tree:');
    this.analyzer.printDistributionTree(analysis.distributionTree);
    
    console.log('\n⚠️ Violations (leaf nodes exceeding limit):');
    analysis.violations.forEach(violation => {
      console.log(`   - ${violation.path.join(' > ')}: ${violation.count} items (${violation.percentage.toFixed(1)}%)`);
    });
    
    // Generate operations for all violations
    const operations: RebalancingOperation[] = [];
    
    for (const violation of analysis.violations) {
      const operation = await this.createSplitOperation(violation);
      operations.push(operation);
    }
    
    // Calculate estimated result
    const estimatedResult = this.calculateEstimatedResult(analysis, operations);
    
    const plan: RebalancingPlan = {
      id: `rebalancing-${Date.now()}`,
      timestamp: new Date(),
      currentAnalysis: analysis,
      operations,
      estimatedResult,
      confidence: this.calculatePlanConfidence(operations)
    };
    
    console.log('\n📋 Rebalancing Plan Summary:');
    console.log(`   Operations: ${operations.length}`);
    console.log(`   Estimated leaf nodes: ${estimatedResult.totalLeafNodes}`);
    console.log(`   Violations to resolve: ${estimatedResult.violationsResolved}`);
    console.log(`   Plan confidence: ${(plan.confidence * 100).toFixed(1)}%`);
    
    return plan;
  }

  /**
   * Execute a rebalancing plan
   */
  async executeRebalancingPlan(plan: RebalancingPlan): Promise<RebalancingResult> {
    console.log(`\n🚀 Executing Rebalancing Plan: ${plan.id}`);
    console.log('='.repeat(45));
    
    const startTime = Date.now();
    const beforeAnalysis = await this.analyzer.analyzeDistribution();
    
    const result: RebalancingResult = {
      planId: plan.id,
      success: false,
      itemsReorganized: 0,
      categoriesCreated: 0,
      categoriesRemoved: 0,
      executionTime: 0,
      beforeAnalysis,
      afterAnalysis: beforeAnalysis, // Will be updated
      operations: [],
      errors: []
    };
    
    // Execute operations in order
    for (const operation of plan.operations) {
      try {
        console.log(`\n🔧 Executing: ${operation.type} for ${operation.categoryPath.join(' > ')}`);
        
        const executedOperation = await this.executeOperation(operation);
        result.operations.push(executedOperation);
        
        if (executedOperation.status === 'completed') {
          result.itemsReorganized += executedOperation.itemsAffected;
          
          if (executedOperation.type === 'split') {
            result.categoriesCreated += executedOperation.newStructure.length;
          }
        }
        
      } catch (error) {
        const errorMsg = `Operation failed: ${error.message}`;
        result.errors.push(errorMsg);
        console.error(`   ❌ ${errorMsg}`);
      }
    }
    
    // Get final analysis
    const afterAnalysis = await this.analyzer.analyzeDistribution();
    result.afterAnalysis = afterAnalysis;
    result.executionTime = Date.now() - startTime;
    
    // Check if rebalancing was successful
    result.success = afterAnalysis.violations.length === 0;
    
    console.log('\n🎯 Rebalancing Results:');
    console.log(`   Success: ${result.success ? '✅' : '❌'}`);
    console.log(`   Items reorganized: ${result.itemsReorganized}`);
    console.log(`   Categories created: ${result.categoriesCreated}`);
    console.log(`   Execution time: ${result.executionTime}ms`);
    console.log(`   Violations before: ${beforeAnalysis.violations.length}`);
    console.log(`   Violations after: ${afterAnalysis.violations.length}`);
    
    if (result.errors.length > 0) {
      console.log('\n⚠️ Errors:');
      result.errors.forEach(error => console.log(`   - ${error}`));
    }
    
    return result;
  }

  /**
   * Create a split operation for a violating category
   */
  private async createSplitOperation(violation: DistributionNode): Promise<RebalancingOperation> {
    const targetSplits = Math.ceil(violation.count / this.config.maxItemsPerLeaf);
    
    // Get items in this category
    const items = await this.getItemsInCategory(violation.path);
    
    // Generate AI-powered split recommendations
    const splitRecommendation = await this.categorizer.generateSubcategories(
      violation.path, 
      items, 
      targetSplits
    );
    
    // Create new structure nodes
    const newStructure: DistributionNode[] = splitRecommendation.splits.map((split, index) => ({
      path: [...violation.path, split.name],
      name: split.name,
      count: split.items.length,
      percentage: (split.items.length / violation.count) * 100,
      isLeaf: true,
      children: [],
      level: violation.level + 1,
      violatesLimit: split.items.length > this.config.maxItemsPerLeaf,
      parentPath: violation.path
    }));
    
    return {
      id: `split-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      type: 'split',
      categoryPath: violation.path,
      itemsAffected: violation.count,
      newStructure,
      status: 'pending',
      reasoning: `Split ${violation.path.join(' > ')} (${violation.count} items) into ${targetSplits} subcategories to meet 5% limit`
    };
  }

  /**
   * Execute a single rebalancing operation
   */
  private async executeOperation(operation: RebalancingOperation): Promise<RebalancingOperation> {
    try {
      if (operation.type === 'split') {
        await this.executeSplitOperation(operation);
      }
      
      operation.status = 'completed';
      console.log(`   ✅ ${operation.type} completed for ${operation.categoryPath.join(' > ')}`);
      
    } catch (error) {
      operation.status = 'failed';
      console.error(`   ❌ ${operation.type} failed for ${operation.categoryPath.join(' > ')}: ${error.message}`);
      throw error;
    }
    
    return operation;
  }

  /**
   * Execute a split operation
   */
  private async executeSplitOperation(operation: RebalancingOperation): Promise<void> {
    const items = await this.getItemsInCategory(operation.categoryPath);
    
    // Get AI categorization for these items
    const targetSplits = operation.newStructure.length;
    const splitRecommendation = await this.categorizer.generateSubcategories(
      operation.categoryPath,
      items,
      targetSplits
    );
    
    // Update items with new categorization
    for (const split of splitRecommendation.splits) {
      const newCategoryPath = [...operation.categoryPath, split.name];
      const newCategoryName = split.name;
      
      // Update each item in this split
      for (const item of split.items) {
        await this.updateItemCategory(item, newCategoryPath, newCategoryName);
      }
    }
    
    console.log(`   📦 Split ${operation.categoryPath.join(' > ')} into ${splitRecommendation.splits.length} subcategories`);
    splitRecommendation.splits.forEach(split => {
      console.log(`     - ${split.name}: ${split.items.length} items`);
    });
  }

  /**
   * Update an item's category information
   */
  private async updateItemCategory(item: any, newCategoryPath: string[], newCategoryName: string): Promise<void> {
    // Update parent_nodes with new hierarchy
    const parentNodes = [];
    
    // Create topic hierarchy
    parentNodes.push({
      dimension: 'topic',
      path: newCategoryPath,
      level: newCategoryPath.length - 1,
      confidence: 0.9
    });
    
    // Update the item
    await db
      .update(knowledgeItemsV2)
      .set({
        category: newCategoryPath[0], // Root category
        subcategory: newCategoryPath.length > 1 ? newCategoryPath[1] : null,
        topicCategory: newCategoryName,
        parentNodes: JSON.stringify(parentNodes),
        updatedAt: new Date()
      })
      .where(eq(knowledgeItemsV2.id, item.id));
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
   * Extract hierarchy from item (same logic as DistributionAnalyzer)
   */
  private extractHierarchy(item: any): string[] {
    const hierarchy: string[] = [];
    
    if (item.category) {
      hierarchy.push(item.category);
    } else if (item.topicCategory) {
      hierarchy.push(item.topicCategory);
    }
    
    if (item.subcategory) {
      hierarchy.push(item.subcategory);
    }
    
    if (item.parentNodes) {
      try {
        const parentNodes = JSON.parse(item.parentNodes);
        if (Array.isArray(parentNodes)) {
          for (const node of parentNodes) {
            if (node.dimension === 'topic' && node.path && Array.isArray(node.path)) {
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
   * Check if hierarchy matches path
   */
  private pathMatches(hierarchy: string[], targetPath: string[]): boolean {
    if (hierarchy.length < targetPath.length) return false;
    
    for (let i = 0; i < targetPath.length; i++) {
      if (hierarchy[i] !== targetPath[i]) return false;
    }
    
    return true;
  }

  /**
   * Calculate estimated result of rebalancing
   */
  private calculateEstimatedResult(analysis: DistributionAnalysis, operations: RebalancingOperation[]): {
    totalLeafNodes: number;
    maxLeafItems: number;
    violationsResolved: number;
  } {
    let totalLeafNodes = analysis.leafCount;
    let maxLeafItems = 0;
    let violationsResolved = 0;
    
    // For each split operation, calculate the change
    for (const operation of operations) {
      if (operation.type === 'split') {
        // Remove 1 leaf (the original), add N leaves (the splits)
        totalLeafNodes -= 1;
        totalLeafNodes += operation.newStructure.length;
        
        // Calculate max items in new structure
        const maxInNewStructure = Math.max(...operation.newStructure.map(node => node.count));
        maxLeafItems = Math.max(maxLeafItems, maxInNewStructure);
        
        // Count violations resolved
        if (operation.newStructure.every(node => node.count <= 8)) {
          violationsResolved++;
        }
      }
    }
    
    return {
      totalLeafNodes,
      maxLeafItems,
      violationsResolved
    };
  }

  /**
   * Calculate confidence in the rebalancing plan
   */
  private calculatePlanConfidence(operations: RebalancingOperation[]): number {
    if (operations.length === 0) return 1.0;
    
    // Base confidence on operation complexity and item distribution
    let totalConfidence = 0;
    
    for (const operation of operations) {
      let operationConfidence = 0.8; // Base confidence
      
      // Higher confidence for smaller splits
      if (operation.newStructure.length <= 5) {
        operationConfidence += 0.1;
      }
      
      // Higher confidence for more balanced splits
      const itemCounts = operation.newStructure.map(node => node.count);
      const maxCount = Math.max(...itemCounts);
      const minCount = Math.min(...itemCounts);
      const balanceRatio = minCount / maxCount;
      
      operationConfidence += balanceRatio * 0.1;
      
      totalConfidence += operationConfidence;
    }
    
    return Math.min(totalConfidence / operations.length, 1.0);
  }

  /**
   * Get current distribution analysis
   */
  async getCurrentDistribution(): Promise<DistributionAnalysis> {
    return await this.analyzer.analyzeDistribution();
  }

  /**
   * Check if rebalancing is needed
   */
  async needsRebalancing(): Promise<boolean> {
    const analysis = await this.analyzer.analyzeDistribution();
    return analysis.violations.length > 0;
  }

  /**
   * Get rebalancing recommendations for a specific category
   */
  async getRebalancingRecommendation(categoryPath: string[]): Promise<SplitRecommendation | null> {
    const items = await this.getItemsInCategory(categoryPath);
    
    if (items.length <= this.config.maxItemsPerLeaf) {
      return null; // No rebalancing needed
    }
    
    const targetSplits = Math.ceil(items.length / this.config.maxItemsPerLeaf);
    
    return await this.categorizer.generateSubcategories(categoryPath, items, targetSplits);
  }
}