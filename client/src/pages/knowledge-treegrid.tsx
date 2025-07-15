import { KnowledgeTreeGrid } from '@/components/KnowledgeTreeGrid';

export default function KnowledgeTreeGridPage() {
  return (
    <div className="flex flex-col h-screen">
      <div className="p-4 border-b">
        <h1 className="text-2xl font-bold">Knowledge Base - TreeGrid View</h1>
        <p className="text-gray-600">Hierarchical view with 5% rule compliance - Maximum Information Density</p>
      </div>
      <div className="flex-1 p-4">
        <KnowledgeTreeGrid />
      </div>
    </div>
  );
}