import { useState } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  Home,
  CheckSquare,
  Inbox,
  Star,
  FolderOpen,
  Settings,
  Search,
  Plus,
  MoreHorizontal,
  Brain,
  BarChart3,
  Users,
  Calendar,
  FileText,
  Target,
  Briefcase,
  Database,
  Globe,
  Zap,
  MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  path: string;
  badge?: number;
  color?: string;
}

function SidebarItem({ icon, label, path, badge, color }: SidebarItemProps) {
  const [location] = useLocation();
  const isActive = location === path;

  return (
    <Link href={path}>
      <div
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors",
          "hover:bg-gray-100 dark:hover:bg-gray-800",
          isActive && "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
        )}
      >
        <div className={cn("flex-shrink-0", color)}>
          {icon}
        </div>
        <span className="text-sm font-medium truncate">{label}</span>
        {badge && (
          <Badge variant="secondary" className="ml-auto h-5 px-2 text-xs">
            {badge}
          </Badge>
        )}
      </div>
    </Link>
  );
}

interface SidebarSectionProps {
  title: string;
  children: React.ReactNode;
  collapsible?: boolean;
}

function SidebarSection({ title, children, collapsible = false }: SidebarSectionProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
          {title}
        </h3>
        {collapsible && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={() => setCollapsed(!collapsed)}
          >
            <MoreHorizontal className="h-3 w-3" />
          </Button>
        )}
      </div>
      {!collapsed && (
        <div className="space-y-1">
          {children}
        </div>
      )}
    </div>
  );
}

export function AsanaSidebar() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="w-64 h-full bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
            <Brain className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold text-gray-900 dark:text-gray-100">TagTeam Hub</span>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white dark:bg-gray-800"
          />
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Main Navigation */}
        <SidebarSection title="Main">
          <SidebarItem
            icon={<Home className="h-4 w-4" />}
            label="Home"
            path="/"
            color="text-blue-600"
          />
          <SidebarItem
            icon={<CheckSquare className="h-4 w-4" />}
            label="Knowledge Base"
            path="/knowledge-base"
            color="text-green-600"
          />
          <SidebarItem
            icon={<Inbox className="h-4 w-4" />}
            label="Inbox"
            path="/inbox"
            badge={3}
            color="text-orange-600"
          />
        </SidebarSection>

        {/* Starred */}
        <SidebarSection title="Starred">
          <SidebarItem
            icon={<div className="w-3 h-3 bg-red-500 rounded" />}
            label="AI Tools"
            path="/category/ai-tools"
            color="text-red-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-purple-500 rounded" />}
            label="Machine Learning"
            path="/category/machine-learning"
            color="text-purple-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-green-500 rounded" />}
            label="Development"
            path="/category/development"
            color="text-green-500"
          />
          <SidebarItem
            icon={<Users className="h-4 w-4" />}
            label="Team Resources"
            path="/team"
            color="text-gray-600"
          />
        </SidebarSection>

        {/* Projects */}
        <SidebarSection title="Projects" collapsible>
          <SidebarItem
            icon={<div className="w-3 h-3 bg-teal-500 rounded" />}
            label="API Documentation"
            path="/project/api-docs"
            color="text-teal-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-blue-500 rounded" />}
            label="UI Components"
            path="/project/ui-components"
            color="text-blue-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-pink-500 rounded" />}
            label="Design System"
            path="/project/design-system"
            color="text-pink-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-purple-500 rounded" />}
            label="Analytics"
            path="/project/analytics"
            color="text-purple-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-orange-500 rounded" />}
            label="Research Q3"
            path="/project/research-q3"
            color="text-orange-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-yellow-500 rounded" />}
            label="Knowledge Maps"
            path="/project/knowledge-maps"
            color="text-yellow-600"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-teal-500 rounded" />}
            label="Content Updates"
            path="/project/content-updates"
            color="text-teal-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-pink-500 rounded" />}
            label="User Research"
            path="/project/user-research"
            color="text-pink-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-red-500 rounded" />}
            label="Bug Reports"
            path="/project/bug-reports"
            color="text-red-500"
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-green-500 rounded" />}
            label="Q4 Planning"
            path="/project/q4-planning"
            color="text-green-500"
          />
        </SidebarSection>

        {/* Analytics & Insights */}
        <SidebarSection title="Insights">
          <SidebarItem
            icon={<BarChart3 className="h-4 w-4" />}
            label="Analytics"
            path="/analytics"
            color="text-indigo-600"
          />
          <SidebarItem
            icon={<Target className="h-4 w-4" />}
            label="Goals"
            path="/goals"
            color="text-emerald-600"
          />
          <SidebarItem
            icon={<Brain className="h-4 w-4" />}
            label="Knowledge Maps"
            path="/knowledge-maps"
            color="text-violet-600"
          />
        </SidebarSection>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-800">
        <SidebarItem
          icon={<Settings className="h-4 w-4" />}
          label="Settings"
          path="/settings"
          color="text-gray-600"
        />
      </div>
    </div>
  );
}