import { KnowledgeTreeGrid } from '@/components/KnowledgeTreeGrid';

export default function KnowledgeTreeGridPage() {
  return (
    <div className="flex flex-col h-screen">
      <div className="p-4 border-b bg-gradient-to-r from-purple-50 to-indigo-50">
        <h1 className="text-2xl font-bold text-gray-800">Knowledge Base - TreeGrid View</h1>
        <p className="text-gray-600">Hierarchical view with 5% rule compliance - Maximum Information Density</p>
        <div className="mt-2 text-sm text-purple-600">
          📊 Displaying rebalanced categories with subcategories and all 173 items
        </div>
      </div>
      <div className="flex-1 p-4 bg-gray-50">
        <div className="bg-white rounded-lg shadow-sm border h-full">
          <KnowledgeTreeGrid />
        </div>
      </div>
    </div>
  );
}