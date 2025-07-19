import { useState } from "react";
import { ChevronDown, ChevronRight, Database, FileText, Code, BookOpen, Beaker, Settings, Home, Grid3X3, BarChart3, Network, Layers, FolderTree } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DualSidebarLayoutProps {
  children: React.ReactNode;
  onSectionChange: (section: string) => void;
  onNodeSelect: (nodeId: string, nodePath: string[]) => void;
}

interface TreeNode {
  id: string;
  name: string;
  type: 'Implementation' | 'Dataset' | 'Code Repository' | 'Research Paper' | 'Documentation' | 'Technical Guide';
  children?: TreeNode[];
  count?: number;
}

const MAIN_SECTIONS = [
  { id: 'knowledge-base', label: 'Knowledge Base', icon: Database },
  { id: 'research-hub', label: 'Research Hub', icon: BookOpen },
  { id: 'code-repository', label: 'Code Repository', icon: Code },
  { id: 'datasets', label: 'Datasets', icon: Grid3X3 },
  { id: 'implementation', label: 'Implementation', icon: Settings },
  { id: 'documentation', label: 'Documentation', icon: FileText },
  { id: 'technical-guide', label: 'Technical Guide', icon: Beaker },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'network-graph', label: 'Network Graph', icon: Network },
];

// Generate deep tree structure (5+ levels)
const generateDeepTree = (): TreeNode[] => {
  const categories = [
    'AI Tools', 'SaaS', 'Development', 'E-commerce', 'Data & Analytics', 
    'Productivity', 'Marketing', 'Security', 'Finance', 'Healthcare'
  ];
  
  const subCategories = {
    'AI Tools': ['Language Models', 'Computer Vision', 'Voice & Audio', 'Data Analysis', 'Code Generation'],
    'Development': ['Frontend', 'Backend', 'DevOps', 'Testing', 'Mobile'],
    'SaaS': ['CRM', 'Project Management', 'Analytics', 'Communication', 'HR Tools'],
  };
  
  const tools = {
    'Language Models': ['GPT-4', 'Claude', 'Gemini', 'LLaMA', 'Mistral'],
    'Frontend': ['React', 'Vue', 'Angular', 'Svelte', 'Next.js'],
    'Backend': ['Node.js', 'Python', 'Java', 'Go', 'Rust'],
  };
  
  const versions = ['v1.0', 'v2.0', 'v3.0', 'Latest', 'Beta'];
  const features = ['Core', 'Pro', 'Enterprise', 'Community', 'Premium'];
  
  return categories.map(cat => ({
    id: `cat-${cat}`,
    name: cat,
    type: 'Implementation' as const,
    count: Math.floor(Math.random() * 50) + 10,
    children: (subCategories[cat] || ['General', 'Specialized', 'Advanced']).map(sub => ({
      id: `sub-${cat}-${sub}`,
      name: sub,
      type: 'Code Repository' as const,
      count: Math.floor(Math.random() * 20) + 5,
      children: (tools[sub] || ['Tool A', 'Tool B', 'Tool C']).map(tool => ({
        id: `tool-${cat}-${sub}-${tool}`,
        name: tool,
        type: 'Technical Guide' as const,
        count: Math.floor(Math.random() * 10) + 2,
        children: versions.map(ver => ({
          id: `ver-${cat}-${sub}-${tool}-${ver}`,
          name: ver,
          type: 'Documentation' as const,
          count: Math.floor(Math.random() * 5) + 1,
          children: features.map(feat => ({
            id: `feat-${cat}-${sub}-${tool}-${ver}-${feat}`,
            name: feat,
            type: 'Dataset' as const,
            count: 1
          }))
        }))
      }))
    }))
  }));
};

export function DualSidebarLayout({ children, onSectionChange, onNodeSelect }: DualSidebarLayoutProps) {
  const [activeSection, setActiveSection] = useState('knowledge-base');
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['cat-AI Tools']));
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [treeData] = useState<TreeNode[]>(generateDeepTree());
  const [isDragging, setIsDragging] = useState(false);

  const handleSectionClick = (sectionId: string) => {
    setActiveSection(sectionId);
    onSectionChange(sectionId);
  };

  const toggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const handleNodeClick = (node: TreeNode, path: string[]) => {
    setSelectedNode(node.id);
    onNodeSelect(node.id, [...path, node.name]);
  };

  const renderTreeNode = (node: TreeNode, level: number = 0, path: string[] = []): JSX.Element => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);
    const isSelected = selectedNode === node.id;
    const paddingLeft = level * 12 + 8;

    const getTypeColor = (type: string) => {
      switch (type) {
        case 'Implementation': return 'text-blue-600';
        case 'Dataset': return 'text-green-600';
        case 'Code Repository': return 'text-purple-600';
        case 'Research Paper': return 'text-orange-600';
        case 'Documentation': return 'text-gray-600';
        case 'Technical Guide': return 'text-indigo-600';
        default: return 'text-gray-600';
      }
    };

    return (
      <div key={node.id}>
        <div
          className={cn(
            "flex items-center py-0.5 px-1 hover:bg-gray-100 cursor-pointer text-xs",
            isSelected && "bg-blue-50 hover:bg-blue-100"
          )}
          style={{ paddingLeft }}
          onClick={() => {
            if (hasChildren) toggleNode(node.id);
            handleNodeClick(node, path);
          }}
        >
          {hasChildren && (
            <div className="w-4 h-4 flex items-center justify-center mr-0.5">
              {isExpanded ? 
                <ChevronDown className="w-3 h-3" /> : 
                <ChevronRight className="w-3 h-3" />
              }
            </div>
          )}
          {!hasChildren && <div className="w-4 mr-0.5" />}
          
          <span className={cn("flex-1 truncate", getTypeColor(node.type))}>
            {node.name}
          </span>
          
          {node.count !== undefined && (
            <span className="text-gray-400 text-[10px] ml-1">({node.count})</span>
          )}
        </div>
        
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map(child => 
              renderTreeNode(child, level + 1, [...path, node.name])
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* First Sidebar - Main Sections */}
      <div className="w-48 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-3 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-700">Categories</h2>
        </div>
        <ScrollArea className="flex-1">
          <div className="py-1">
            {MAIN_SECTIONS.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.id}
                  onClick={() => handleSectionClick(section.id)}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-gray-100 transition-colors",
                    activeSection === section.id && "bg-blue-50 text-blue-700 hover:bg-blue-100"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span className="flex-1 text-left">{section.label}</span>
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </div>

      {/* Second Sidebar - Tree View */}
      <div className="w-64 bg-gray-50 border-r border-gray-200 flex flex-col">
        <div className="p-3 border-b border-gray-200 bg-white">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">Knowledge Tree</h2>
            <FolderTree className="w-4 h-4 text-gray-400" />
          </div>
        </div>
        <ScrollArea className="flex-1 bg-white">
          <div className="py-1 tree-menu">
            {treeData.map(node => renderTreeNode(node))}
          </div>
        </ScrollArea>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}