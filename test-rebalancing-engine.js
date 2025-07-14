#!/usr/bin/env node

/**
 * Test Granular Rebalancing Engine
 * Demonstrate the sophisticated multi-level categorization system
 */

import { GranularRebalancingEngine } from './server/services/granularRebalancingEngine.js';

async function testRebalancingEngine() {
  console.log('🧪 Testing Granular Rebalancing Engine');
  console.log('='.repeat(50));
  
  try {
    const engine = new GranularRebalancingEngine();
    
    // Step 1: Current distribution analysis
    console.log('\n📊 STEP 1: Current Distribution Analysis');
    console.log('-'.repeat(40));
    
    const analysis = await engine.getCurrentDistribution();
    
    console.log(`\nDistribution Summary:`);
    console.log(`   Total items: ${analysis.totalItems}`);
    console.log(`   Max leaf items: ${analysis.maxLeafItems} (${analysis.maxLeafPercentage}%)`);
    console.log(`   Current violations: ${analysis.violations.length}`);
    console.log(`   Leaf nodes: ${analysis.leafCount}`);
    console.log(`   Deepest level: ${analysis.deepestLevel}`);
    
    // Step 2: Show violations
    console.log('\n⚠️ STEP 2: Violations Analysis');
    console.log('-'.repeat(40));
    
    if (analysis.violations.length > 0) {
      console.log(`Found ${analysis.violations.length} categories exceeding 8 items:`);
      
      analysis.violations.forEach((violation, index) => {
        console.log(`   ${index + 1}. ${violation.path.join(' > ')}`);
        console.log(`      Items: ${violation.count} (${violation.percentage.toFixed(1)}%)`);
        console.log(`      Level: ${violation.level}`);
        console.log(`      Needs: ${Math.ceil(violation.count / 8)} subcategories`);
        console.log();
      });
    } else {
      console.log('   ✅ No violations found - all leaf nodes ≤ 8 items');
    }
    
    // Step 3: Create rebalancing plan
    console.log('\n📋 STEP 3: Rebalancing Plan Generation');
    console.log('-'.repeat(40));
    
    const plan = await engine.createRebalancingPlan();
    
    console.log(`\nPlan Summary:`);
    console.log(`   Plan ID: ${plan.id}`);
    console.log(`   Operations: ${plan.operations.length}`);
    console.log(`   Confidence: ${(plan.confidence * 100).toFixed(1)}%`);
    console.log(`   Estimated result:`);
    console.log(`     - Total leaf nodes: ${plan.estimatedResult.totalLeafNodes}`);
    console.log(`     - Max leaf items: ${plan.estimatedResult.maxLeafItems}`);
    console.log(`     - Violations resolved: ${plan.estimatedResult.violationsResolved}`);
    
    // Step 4: Show detailed operations
    console.log('\n🔧 STEP 4: Detailed Operations');
    console.log('-'.repeat(40));
    
    for (const [index, operation] of plan.operations.entries()) {
      console.log(`\nOperation ${index + 1}: ${operation.type.toUpperCase()}`);
      console.log(`   Category: ${operation.categoryPath.join(' > ')}`);
      console.log(`   Items affected: ${operation.itemsAffected}`);
      console.log(`   New structure:`);
      
      operation.newStructure.forEach((node, i) => {
        const violation = node.violatesLimit ? ' ⚠️' : ' ✅';
        console.log(`     ${i + 1}. ${node.name}: ${node.count} items${violation}`);
      });
      
      console.log(`   Reasoning: ${operation.reasoning}`);
    }
    
    // Step 5: Execute rebalancing (optional - commented out for testing)
    console.log('\n🚀 STEP 5: Rebalancing Execution');
    console.log('-'.repeat(40));
    
    const userInput = process.argv[2];
    
    if (userInput === '--execute') {
      console.log('Executing rebalancing plan...');
      
      const result = await engine.executeRebalancingPlan(plan);
      
      console.log(`\nExecution Results:`);
      console.log(`   Success: ${result.success ? '✅' : '❌'}`);
      console.log(`   Items reorganized: ${result.itemsReorganized}`);
      console.log(`   Categories created: ${result.categoriesCreated}`);
      console.log(`   Execution time: ${result.executionTime}ms`);
      console.log(`   Violations before: ${result.beforeAnalysis.violations.length}`);
      console.log(`   Violations after: ${result.afterAnalysis.violations.length}`);
      
      if (result.errors.length > 0) {
        console.log(`   Errors: ${result.errors.length}`);
        result.errors.forEach(error => console.log(`     - ${error}`));
      }
      
      // Show final distribution
      console.log('\n📊 Final Distribution:');
      console.log('-'.repeat(30));
      
      const finalAnalysis = await engine.getCurrentDistribution();
      console.log(`   Total items: ${finalAnalysis.totalItems}`);
      console.log(`   Leaf nodes: ${finalAnalysis.leafCount}`);
      console.log(`   Violations: ${finalAnalysis.violations.length}`);
      console.log(`   Deepest level: ${finalAnalysis.deepestLevel}`);
      
    } else {
      console.log('Rebalancing plan ready for execution.');
      console.log('Run with --execute flag to execute the plan.');
      console.log('Example: node test-rebalancing-engine.js --execute');
    }
    
    // Step 6: Show sample recommendations
    console.log('\n🎯 STEP 6: Sample AI Recommendations');
    console.log('-'.repeat(40));
    
    if (analysis.violations.length > 0) {
      const topViolation = analysis.violations[0];
      console.log(`\nShowing AI recommendations for: ${topViolation.path.join(' > ')}`);
      
      const recommendation = await engine.getRebalancingRecommendation(topViolation.path);
      
      if (recommendation) {
        console.log(`   Current count: ${recommendation.currentCount}`);
        console.log(`   Target splits: ${recommendation.targetSplits}`);
        console.log(`   Strategy: ${recommendation.strategy}`);
        console.log(`   Confidence: ${(recommendation.confidence * 100).toFixed(1)}%`);
        console.log(`   Suggested subcategories:`);
        
        recommendation.splits.forEach((split, index) => {
          console.log(`     ${index + 1}. ${split.name} (${split.items.length} items)`);
          console.log(`        ${split.description}`);
        });
      }
    }
    
    console.log('\n🎉 Rebalancing Engine Test Complete!');
    console.log('='.repeat(50));
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('Stack trace:', error.stack);
  }
}

// Run the test
testRebalancingEngine().catch(console.error);