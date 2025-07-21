import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { 
  Home, Mail, MessageSquare, Calendar, Map, FileText, 
  User, Users, Target, Settings, Layers, Image, DollarSign,
  HelpCircle, Meh, AlertCircle, ShoppingCart, Monitor, Bitcoin,
  HandCoins, ChartBar, ChevronRight, ChevronDown, Circle
} from 'lucide-react';
import { KnowledgeItem } from '@shared/schema';

interface SiteMenuProps {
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
}

export function SiteMenu({ 
  knowledgeTreeData, 
  selectedCategory, 
  onCategorySelect,
  items 
}: SiteMenuProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['dashboard']));
  const [activeItem, setActiveItem] = useState<string>('basic-table');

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

  const menuStructure = [
    {
      section: 'Dashboard',
      items: [
        { 
          id: 'dashboard', 
          label: 'Dashboard', 
          icon: Home,
          hasSubitems: true,
          children: []
        }
      ]
    },
    {
      section: 'Application',
      items: [
        { id: 'email', label: 'Email', icon: Mail },
        { id: 'chat', label: 'Chat', icon: MessageSquare },
        { id: 'calendar', label: 'Calendar', icon: Calendar },
        { id: 'kanban', label: 'Kanban', icon: Map },
        { 
          id: 'invoice', 
          label: 'Invoice', 
          icon: FileText,
          hasSubitems: true,
          children: [
            { id: 'invoice-list', label: 'List', icon: FileText },
            { id: 'invoice-preview', label: 'Preview', icon: FileText },
            { id: 'invoice-add', label: 'Add New', icon: FileText },
            { id: 'invoice-edit', label: 'Edit', icon: FileText }
          ]
        },
        { id: 'ai-application', label: 'AI Application', icon: Layers },
        { id: 'file-manager', label: 'File Manager', icon: FileText },
        { id: 'chat-message', label: 'Chat Message', icon: MessageSquare },
        { id: 'crypto', label: 'Crypto', icon: Bitcoin },
        { id: 'wallet', label: 'Wallet', icon: HandCoins }
      ]
    },
    {
      section: 'UI Elements',
      items: [
        { 
          id: 'components', 
          label: 'Components', 
          icon: Layers,
          hasSubitems: true,
          children: []
        },
        { 
          id: 'forms', 
          label: 'Forms', 
          icon: FileText,
          hasSubitems: true,
          children: []
        },
        { 
          id: 'table', 
          label: 'Table', 
          icon: FileText,
          hasSubitems: true,
          children: [
            { id: 'basic-table', label: 'Basic Table', icon: Circle, isActive: true },
            { id: 'data-table', label: 'Data Table', icon: Circle }
          ]
        },
        { 
          id: 'chart', 
          label: 'Chart', 
          icon: ChartBar,
          hasSubitems: true,
          children: []
        },
        { 
          id: 'users', 
          label: 'Users', 
          icon: Users,
          hasSubitems: true,
          children: [
            { id: 'users-list', label: 'List', icon: Users },
            { id: 'users-grid', label: 'Grid', icon: Users },
            { id: 'add-user', label: 'Add User', icon: Users },
            { id: 'view-profile', label: 'View Profile', icon: Users }
          ]
        },
        {
          id: 'role-access',
          label: 'Role & Access',
          icon: User,
          hasSubitems: true,
          children: []
        },
        {
          id: 'assign-role',
          label: 'Assign Role',
          icon: User,
          hasSubitems: true,
          children: []
        },
        {
          id: 'map',
          label: 'Map',
          icon: Map,
          hasSubitems: true,
          children: []
        },
        {
          id: 'icons',
          label: 'Icons',
          icon: Target,
          hasSubitems: true,
          children: []
        }
      ]
    },
    {
      section: 'Pages',
      items: [
        { 
          id: 'authentication', 
          label: 'Authentication', 
          icon: Users,
          hasSubitems: true,
          children: []
        },
        { 
          id: 'gallery', 
          label: 'Gallery', 
          icon: Image,
          hasSubitems: true,
          children: []
        },
        { 
          id: 'pricing', 
          label: 'Pricing', 
          icon: DollarSign,
          hasSubitems: true,
          children: []
        },
        { id: 'faqs', label: 'FAQs', icon: HelpCircle },
        { id: 'error', label: '404', icon: Meh },
        { id: 'terms', label: 'Terms & Conditions', icon: AlertCircle },
        {
          id: 'settings',
          label: 'Settings',
          icon: Settings,
          hasSubitems: true,
          children: [
            { id: 'company', label: 'Company', icon: Settings },
            { id: 'notification', label: 'Notification', icon: Settings },
            { id: 'theme', label: 'Theme', icon: Settings },
            { id: 'currencies', label: 'Currencies', icon: Settings },
            { id: 'languages', label: 'Languages', icon: Settings },
            { id: 'payment-gateway', label: 'Payment Gateway', icon: Settings }
          ]
        }
      ]
    }
  ];

  const renderMenuItem = (item: MenuItem, level: number = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedSections.has(item.id);
    const Icon = item.icon;
    const isActive = activeItem === item.id || item.isActive;

    return (
      <div key={item.id}>
        <button
          onClick={() => {
            if (hasChildren || item.hasSubitems) {
              toggleSection(item.id);
            }
            handleItemClick(item.id);
          }}
          className={cn(
            "w-full rounded-lg transition-all duration-200 hover:bg-gray-50",
            isActive && level > 0 && "bg-[#487fff]"
          )}
        >
          <div className={cn(
            "flex items-center justify-between px-3 py-2.5",
            level > 0 && isActive && "bg-[#e4f1ff] rounded-lg"
          )}>
            <div className="flex items-center gap-3 flex-1">
              {level > 0 && item.icon === Circle ? (
                <Circle 
                  size={8} 
                  className={cn(
                    "fill-current",
                    isActive ? "text-[#487fff]" : "text-[#ff9f29]"
                  )} 
                />
              ) : (
                <Icon size={24} className="text-[#4b5563]" />
              )}
              <span className={cn(
                "font-medium",
                level === 0 ? "text-base" : "text-sm",
                isActive && level > 0 ? "text-[#111827]" : "text-[#4b5563]"
              )}>
                {item.label}
              </span>
            </div>
            {(hasChildren || item.hasSubitems) && (
              <ChevronRight 
                size={20} 
                className={cn(
                  "text-[#4b5563] transition-transform",
                  isExpanded && "rotate-90"
                )}
              />
            )}
          </div>
        </button>

        {hasChildren && isExpanded && (
          <div className="mt-1 ml-9 space-y-1">
            {item.children!.map(child => renderMenuItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white w-[312px] h-full flex flex-col border-r border-[#ebecef]">
      {/* Logo Section */}
      <div className="h-[72px] px-4 py-4 flex items-center gap-2 border-b border-[#ebecef]">
        <div className="w-[35px] h-[35px] bg-[#487fff] rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-lg">W</span>
        </div>
        <span className="text-2xl font-semibold text-[#111827]">TagTeam Hub</span>
      </div>

      {/* Menu Content */}
      <div className="flex-1 overflow-y-auto py-3 px-4">
        <div className="space-y-6">
          {menuStructure.map((section) => (
            <div key={section.section}>
              <h3 className="text-base font-semibold text-[#4b5563] uppercase tracking-wider mb-3">
                {section.section}
              </h3>
              <div className="space-y-1">
                {section.items.map(item => renderMenuItem(item))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}