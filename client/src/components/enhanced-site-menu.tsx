import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { 
  Home, Database, Brain, Code, Zap, BarChart3, Settings, 
  Users, FileText, MessageSquare, Calendar, ShoppingCart,
  Layers, Package, Monitor, Globe, Search, Filter,
  ChevronRight, ChevronDown, Plus, Minus, Star,
  Bot, Cpu, Network, Cloud, Shield, Workflow,
  Boxes, PieChart, TrendingUp, Target, Lightbulb
} from 'lucide-react';
import { KnowledgeItem } from '@shared/schema';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import logoPath from '../assets/tagteam-logo.jpg';

interface EnhancedSiteMenuProps {
  knowledgeTreeData?: any;
  selectedCategory: string;
  onCategorySelect?: (category: string, path: string[]) => void;
  items?: KnowledgeItem[];
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ElementType;
  path?: string;
  children?: MenuItem[];
  isActive?: boolean;
  hasSubitems?: boolean;
  category?: string;
  level?: number;
}

export function EnhancedSiteMenu({ 
  knowledgeTreeData, 
  selectedCategory, 
  onCategorySelect,
  items 
}: EnhancedSiteMenuProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['knowledge-base']));
  const [activeItem, setActiveItem] = useState<string>('ai-tools');

  const toggleMenu = () => {
    setIsExpanded(!isExpanded);
  };

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const handleItemClick = (itemId: string, category?: string, path?: string[]) => {
    setActiveItem(itemId);
    if (category && onCategorySelect) {
      onCategorySelect(category, path || [category]);
    }
  };

  // Enhanced granular menu structure
  const menuStructure = [
    {
      section: 'Knowledge Base',
      id: 'knowledge-base',
      icon: Database,
      items: [
        { 
          id: 'ai-tools', 
          label: 'AI Tools', 
          icon: Bot,
          category: 'AI Tools',
          hasSubitems: true,
          children: [
            { id: 'language-models', label: 'Language Models', icon: MessageSquare, category: 'Language Models', level: 1 },
            { id: 'code-generation', label: 'Code Generation', icon: Code, category: 'Code Generation', level: 1 },
            { id: 'computer-vision', label: 'Computer Vision', icon: Monitor, category: 'Computer Vision', level: 1 },
            { id: 'voice-audio', label: 'Voice & Audio', icon: Cpu, category: 'Voice & Audio', level: 1 },
            { id: 'data-analysis', label: 'Data Analysis', icon: BarChart3, category: 'Data Analysis', level: 1 },
            { id: 'content-creation', label: 'Content Creation', icon: FileText, category: 'Content Creation', level: 1 },
            { id: 'automation-tools', label: 'Automation Tools', icon: Workflow, category: 'Automation Tools', level: 1 },
            { id: 'research-tools', label: 'Research Tools', icon: Search, category: 'Research Tools', level: 1 },
            { id: 'design-tools', label: 'Design Tools', icon: Lightbulb, category: 'Design Tools', level: 1 }
          ]
        },
        { 
          id: 'saas', 
          label: 'SaaS Platforms', 
          icon: Cloud,
          category: 'SaaS',
          hasSubitems: true,
          children: [
            { id: 'productivity', label: 'Productivity', icon: Target, category: 'Productivity', level: 1 },
            { id: 'analytics', label: 'Analytics', icon: PieChart, category: 'Analytics', level: 1 },
            { id: 'marketing', label: 'Marketing', icon: TrendingUp, category: 'Marketing', level: 1 },
            { id: 'communication', label: 'Communication', icon: MessageSquare, category: 'Communication', level: 1 },
            { id: 'business-tools', label: 'Business Tools', icon: Boxes, category: 'Business Tools', level: 1 }
          ]
        },
        { 
          id: 'development', 
          label: 'Development', 
          icon: Code,
          category: 'Development',
          hasSubitems: true,
          children: [
            { id: 'frontend', label: 'Frontend', icon: Monitor, category: 'Frontend', level: 1 },
            { id: 'backend', label: 'Backend', icon: Database, category: 'Backend', level: 1 },
            { id: 'devops', label: 'DevOps', icon: Settings, category: 'DevOps', level: 1 },
            { id: 'testing', label: 'Testing', icon: Shield, category: 'Testing', level: 1 }
          ]
        },
        { 
          id: 'e-commerce', 
          label: 'E-commerce', 
          icon: ShoppingCart,
          category: 'E-commerce',
          hasSubitems: true,
          children: [
            { id: 'platforms', label: 'Platforms', icon: Globe, category: 'Platforms', level: 1 },
            { id: 'payment', label: 'Payment', icon: Package, category: 'Payment', level: 1 }
          ]
        },
        { 
          id: 'education', 
          label: 'Education', 
          icon: FileText,
          category: 'Education',
          hasSubitems: true,
          children: [
            { id: 'online-courses', label: 'Online Courses', icon: Monitor, category: 'Online Courses', level: 1 },
            { id: 'tutorials', label: 'Tutorials', icon: FileText, category: 'Tutorials', level: 1 },
            { id: 'documentation', label: 'Documentation', icon: FileText, category: 'Documentation', level: 1 }
          ]
        }
      ]
    },
    {
      section: 'Analytics',
      id: 'analytics', 
      icon: BarChart3,
      items: [
        { id: 'overview', label: 'Overview', icon: Home },
        { id: 'reports', label: 'Reports', icon: FileText },
        { id: 'insights', label: 'Insights', icon: Lightbulb }
      ]
    },
    {
      section: 'Management',
      id: 'management',
      icon: Settings,
      items: [
        { id: 'users', label: 'Users', icon: Users },
        { id: 'categories', label: 'Categories', icon: Layers },
        { id: 'tags', label: 'Tags', icon: Filter }
      ]
    }
  ];

  const renderMenuItem = (item: MenuItem, level: number = 0, parentExpanded: boolean = true) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedSections.has(item.id);
    const Icon = item.icon;
    const isActive = activeItem === item.id || selectedCategory === item.category;
    const indentLevel = level * 24;

    if (!parentExpanded && level > 0) return null;

    return (
      <div key={item.id}>
        <TooltipProvider>
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                onClick={() => {
                  if (hasChildren || item.hasSubitems) {
                    toggleSection(item.id);
                  }
                  handleItemClick(item.id, item.category, item.category ? [item.category] : undefined);
                }}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 w-full text-left group hover:bg-[#3a4553]",
                  isActive && "bg-[#4f46e5] text-white shadow-sm",
                  !isActive && "text-gray-300 hover:text-white",
                  level === 0 && "font-medium",
                  level > 0 && "text-sm ml-4"
                )}
                style={{ paddingLeft: isExpanded ? `${12 + indentLevel}px` : '12px' }}
              >
                <Icon className={cn(
                  "flex-shrink-0 transition-colors",
                  isExpanded ? "h-4 w-4" : "h-5 w-5",
                  isActive ? "text-white" : "text-gray-400 group-hover:text-gray-200"
                )} />
                
                {isExpanded && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {hasChildren && (
                      <ChevronRight className={cn(
                        "h-3 w-3 transition-transform flex-shrink-0",
                        isExpanded && expandedSections.has(item.id) && "rotate-90"
                      )} />
                    )}
                  </>
                )}
              </button>
            </TooltipTrigger>
            {!isExpanded && (
              <TooltipContent side="right" className="ml-2">
                <p>{item.label}</p>
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>

        {hasChildren && isExpanded && expandedSections.has(item.id) && (
          <div className="mt-1 space-y-1">
            {item.children!.map(child => renderMenuItem(child, level + 1, true))}
          </div>
        )}
      </div>
    );
  };

  const renderSection = (section: any) => {
    const SectionIcon = section.icon;
    const sectionExpanded = expandedSections.has(section.id);

    return (
      <div key={section.id} className="mb-4">
        {isExpanded && (
          <button
            onClick={() => toggleSection(section.id)}
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider hover:text-gray-200 transition-colors w-full text-left"
          >
            <SectionIcon className="h-3 w-3" />
            <span className="flex-1">{section.section}</span>
            <ChevronRight className={cn(
              "h-3 w-3 transition-transform",
              sectionExpanded && "rotate-90"
            )} />
          </button>
        )}
        
        {(!isExpanded || sectionExpanded) && (
          <div className={cn("space-y-1", isExpanded && "mt-2")}>
            {section.items.map((item: MenuItem) => renderMenuItem(item, 0, sectionExpanded))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={cn(
      "h-full bg-[#2d3748] border-r border-[#4a5568] flex flex-col transition-all duration-300",
      isExpanded ? "w-72" : "w-16"
    )}>
      {/* Header with Logo */}
      <div className={cn(
        "flex items-center gap-3 p-4 border-b border-[#4a5568]",
        !isExpanded && "justify-center"
      )}>
        <div className="flex-shrink-0 w-8 h-8 rounded-lg overflow-hidden bg-gradient-to-r from-orange-400 to-purple-600">
          <img 
            src={logoPath} 
            alt="TagTeam Logo" 
            className="w-full h-full object-cover"
          />
        </div>
        {isExpanded && (
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-white truncate">TagTeam</h1>
            <p className="text-xs text-gray-400 truncate">Knowledge Hub</p>
          </div>
        )}
        <button
          onClick={toggleMenu}
          className="flex-shrink-0 p-1 rounded-md hover:bg-[#4a5568] text-gray-400 hover:text-white transition-colors"
        >
          {isExpanded ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </button>
      </div>

      {/* Menu Items */}
      <div className="flex-1 overflow-y-auto py-4 px-2 space-y-2">
        {menuStructure.map(section => renderSection(section))}
      </div>

      {/* Footer */}
      <div className="border-t border-[#4a5568] p-4">
        <TooltipProvider>
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button className="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors w-full text-left text-gray-300 hover:text-white hover:bg-[#3a4553]">
                <Settings className={cn(
                  "flex-shrink-0",
                  isExpanded ? "h-4 w-4" : "h-5 w-5"
                )} />
                {isExpanded && <span>Settings</span>}
              </button>
            </TooltipTrigger>
            {!isExpanded && (
              <TooltipContent side="right" className="ml-2">
                <p>Settings</p>
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}