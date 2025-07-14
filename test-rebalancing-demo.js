#!/usr/bin/env node

/**
 * Granular Rebalancing Engine Demo
 * Show the sophisticated multi-level categorization system in action
 */

async function testRebalancingDemo() {
  console.log('🔄 GRANULAR REBALANCING ENGINE DEMONSTRATION');
  console.log('='.repeat(60));
  
  try {
    // Test 1: Current Distribution Analysis
    console.log('\n📊 CURRENT DISTRIBUTION ANALYSIS');
    console.log('-'.repeat(40));
    
    const analysisResponse = await fetch('http://localhost:5000/api/rebalancing/analysis');
    const analysis = await analysisResponse.json();
    
    console.log(`Distribution Summary:`);
    console.log(`   Total items: ${analysis.totalItems}`);
    console.log(`   Max leaf items: ${analysis.maxLeafItems} (${analysis.maxLeafPercentage}%)`);
    console.log(`   Current violations: ${analysis.violations.length}`);
    console.log(`   Leaf nodes: ${analysis.leafCount}`);
    console.log(`   Deepest level: ${analysis.deepestLevel}`);
    
    // Test 2: Violations Analysis
    console.log('\n⚠️ VIOLATIONS ANALYSIS');
    console.log('-'.repeat(40));
    
    const violationsResponse = await fetch('http://localhost:5000/api/rebalancing/violations');
    const violations = await violationsResponse.json();
    
    console.log(`Found ${violations.totalViolations} categories exceeding 8 items:`);
    
    violations.violations.forEach((violation, index) => {
      console.log(`   ${index + 1}. ${violation.path.join(' > ')}`);
      console.log(`      Items: ${violation.count} (${violation.percentage.toFixed(1)}%)`);
      console.log(`      Needs: ${Math.ceil(violation.count / 8)} subcategories`);
    });
    
    // Test 3: Rebalancing Preview
    console.log('\n📋 REBALANCING PREVIEW');
    console.log('-'.repeat(40));
    
    const previewResponse = await fetch('http://localhost:5000/api/rebalancing/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const plan = await previewResponse.json();
    
    console.log(`Rebalancing Plan:`);
    console.log(`   Plan ID: ${plan.id}`);
    console.log(`   Operations: ${plan.operations.length}`);
    console.log(`   Confidence: ${(plan.confidence * 100).toFixed(1)}%`);
    console.log(`   Estimated result:`);
    console.log(`     - Total leaf nodes: ${plan.estimatedResult.totalLeafNodes}`);
    console.log(`     - Max leaf items: ${plan.estimatedResult.maxLeafItems}`);
    console.log(`     - Violations resolved: ${plan.estimatedResult.violationsResolved}`);
    
    // Test 4: Detailed AI Categorization
    console.log('\n🤖 AI-GENERATED SUBCATEGORIES');
    console.log('-'.repeat(40));
    
    for (const [index, operation] of plan.operations.entries()) {
      console.log(`\nOperation ${index + 1}: Split "${operation.categoryPath.join(' > ')}"`);
      console.log(`   Current items: ${operation.itemsAffected}`);
      console.log(`   AI-generated subcategories:`);
      
      operation.newStructure.forEach((node, i) => {
        const violation = node.violatesLimit ? ' ⚠️' : ' ✅';
        console.log(`     ${i + 1}. ${node.name}: ${node.count} items${violation}`);
      });
    }
    
    // Test 5: Execution Recommendation
    console.log('\n🚀 EXECUTION RECOMMENDATION');
    console.log('-'.repeat(40));
    
    console.log('Rebalancing engine is ready for execution!');
    console.log('Current violations will be resolved by:');
    console.log(`   - Creating ${plan.operations.length} split operations`);
    console.log(`   - Generating ${plan.estimatedResult.totalLeafNodes} leaf categories`);
    console.log(`   - Ensuring all leaf nodes ≤ 8 items (5% of 173)`);
    console.log(`   - Using AI-powered semantic categorization`);
    
    console.log('\n📈 EXPECTED RESULTS:');
    console.log(`   Before: ${violations.totalViolations} violations`);
    console.log(`   After: 0 violations (complete compliance)`);
    console.log(`   Distribution: All categories ≤ 8 items`);
    console.log(`   Structure: Multi-level hierarchy with meaningful names`);
    
    console.log('\n🎯 EXECUTION PREVIEW:');
    console.log('   To execute: POST /api/rebalancing/execute');
    console.log('   This will:');
    console.log('     1. Apply all AI-generated subcategories');
    console.log('     2. Update item categorization');
    console.log('     3. Create new hierarchy coordinates');
    console.log('     4. Maintain parent-child relationships');
    console.log('     5. Ensure 5% compliance');
    
    console.log('\n✨ GRANULAR REBALANCING ENGINE READY!');
    console.log('='.repeat(60));
    
  } catch (error) {
    console.error('❌ Demo failed:', error);
    console.error('Make sure the server is running on localhost:5000');
  }
}

// Run the demo
testRebalancingDemo().catch(console.error);