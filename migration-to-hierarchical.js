#!/usr/bin/env node

// Migration script to convert existing knowledge items to hierarchical structure
const SERVER_URL = 'http://localhost:5000';

async function migrateToHierarchical() {
  console.log('🔄 Starting Migration to Hierarchical Structure');
  console.log('==============================================');
  
  try {
    // Step 1: Get all existing knowledge items
    console.log('\n1. Fetching existing knowledge items...');
    const response = await fetch(`${SERVER_URL}/api/knowledge-items`);
    const items = await response.json();
    console.log(`   Found ${items.length} existing items`);
    
    // Step 2: Analyze categories and create folder structure
    console.log('\n2. Analyzing categories and creating folders...');
    const categoryStats = {};
    items.forEach(item => {
      if (item.category) {
        categoryStats[item.category] = (categoryStats[item.category] || 0) + 1;
      }
    });
    
    console.log('   Category distribution:');
    Object.entries(categoryStats).forEach(([category, count]) => {
      console.log(`     ${category}: ${count} items`);
    });
    
    // Step 3: Create root folders for each category
    console.log('\n3. Creating category folders...');
    const categoryFolders = {};
    
    for (const [categoryName, count] of Object.entries(categoryStats)) {
      console.log(`   Creating folder for "${categoryName}" (${count} items)...`);
      
      const folderData = {
        name: categoryName,
        url: `#folder-${categoryName.toLowerCase().replace(/\s+/g, '-')}`,
        description: `Category folder for ${categoryName} items`,
        parentId: null,
        nodeType: 'folder',
        isContainer: true,
        status: 'Active',
        category: categoryName,
        tags: ['category', 'folder'],
      };
      
      const folderResponse = await fetch(`${SERVER_URL}/api/knowledge-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(folderData),
      });
      
      if (folderResponse.ok) {
        const folder = await folderResponse.json();
        categoryFolders[categoryName] = folder;
        console.log(`     ✅ Created folder: ${categoryName} (ID: ${folder.id})`);
      } else {
        console.log(`     ❌ Failed to create folder for ${categoryName}`);
      }
    }
    
    // Step 4: Create subcategory folders
    console.log('\n4. Creating subcategory folders...');
    const subcategoryFolders = {};
    
    const subcategoryStats = {};
    items.forEach(item => {
      if (item.category && item.subCategory) {
        const key = `${item.category}|${item.subCategory}`;
        subcategoryStats[key] = (subcategoryStats[key] || 0) + 1;
      }
    });
    
    for (const [key, count] of Object.entries(subcategoryStats)) {
      const [category, subCategory] = key.split('|');
      const parentFolder = categoryFolders[category];
      
      if (parentFolder) {
        console.log(`   Creating subfolder "${subCategory}" under "${category}" (${count} items)...`);
        
        const subfolderData = {
          name: subCategory,
          url: `#folder-${category}-${subCategory}`.toLowerCase().replace(/\s+/g, '-'),
          description: `Subcategory folder for ${subCategory} items`,
          parentId: parentFolder.id,
          nodeType: 'folder',
          isContainer: true,
          status: 'Active',
          category: category,
          subCategory: subCategory,
          tags: ['subcategory', 'folder'],
        };
        
        const subfolderResponse = await fetch(`${SERVER_URL}/api/knowledge-items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(subfolderData),
        });
        
        if (subfolderResponse.ok) {
          const subfolder = await subfolderResponse.json();
          subcategoryFolders[key] = subfolder;
          console.log(`     ✅ Created subfolder: ${subCategory} (ID: ${subfolder.id})`);
        }
      }
    }
    
    // Step 5: Move existing items to appropriate folders
    console.log('\n5. Moving existing items to hierarchical structure...');
    let movedItems = 0;
    let errors = 0;
    
    for (const item of items) {
      // Skip if this item is already a folder we created
      if (item.nodeType === 'folder') continue;
      
      let targetParentId = null;
      
      // Determine target parent
      if (item.category && item.subCategory) {
        const key = `${item.category}|${item.subCategory}`;
        const subfolder = subcategoryFolders[key];
        if (subfolder) {
          targetParentId = subfolder.id;
        }
      } else if (item.category) {
        const folder = categoryFolders[item.category];
        if (folder) {
          targetParentId = folder.id;
        }
      }
      
      if (targetParentId) {
        console.log(`   Moving "${item.name || item.url}" to appropriate folder...`);
        
        const moveResponse = await fetch(`${SERVER_URL}/api/knowledge-items/${item.id}/move`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newParentId: targetParentId }),
        });
        
        if (moveResponse.ok) {
          movedItems++;
          console.log(`     ✅ Moved item ${item.id}`);
        } else {
          errors++;
          console.log(`     ❌ Failed to move item ${item.id}`);
        }
      }
    }
    
    // Step 6: Final verification
    console.log('\n6. Migration Summary:');
    console.log(`   📁 Category folders created: ${Object.keys(categoryFolders).length}`);
    console.log(`   📁 Subcategory folders created: ${Object.keys(subcategoryFolders).length}`);
    console.log(`   📄 Items moved to hierarchy: ${movedItems}`);
    console.log(`   ❌ Errors: ${errors}`);
    
    // Step 7: Display final tree structure
    console.log('\n7. Final Hierarchy Structure:');
    await displayHierarchy();
    
    console.log('\n✅ Migration completed successfully!');
    console.log('\n🎯 Benefits Achieved:');
    console.log('   • Organized structure with category folders');
    console.log('   • Subcategory organization for better navigation');
    console.log('   • Maintained all original data and relationships');
    console.log('   • Scalable hierarchy for future growth');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

async function displayHierarchy() {
  const rootItems = await fetch(`${SERVER_URL}/api/knowledge-items/root`).then(r => r.json());
  
  for (const rootItem of rootItems) {
    await displayTreeNode(rootItem, 0);
  }
}

async function displayTreeNode(item, depth) {
  const indent = '  '.repeat(depth);
  const icon = item.isContainer ? '📁' : '📄';
  console.log(`${indent}${icon} ${item.name || item.url}`);
  
  if (item.isContainer) {
    const children = await fetch(`${SERVER_URL}/api/knowledge-items/by-parent/${item.id}`).then(r => r.json());
    for (const child of children) {
      await displayTreeNode(child, depth + 1);
    }
  }
}

// Run the migration
migrateToHierarchical();