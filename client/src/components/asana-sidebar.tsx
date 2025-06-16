import { useState, useRef, useEffect } from "react";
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
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Hash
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
  isCollapsed?: boolean;
}

function SidebarItem({ icon, label, path, badge, color, isCollapsed }: SidebarItemProps) {
  const [location] = useLocation();
  const isActive = location === path;

  return (
    <Link href={path}>
      <div
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all duration-200",
          "hover:bg-gray-100 dark:hover:bg-gray-800 group",
          isActive && "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300",
          isCollapsed && "justify-center px-2"
        )}
        title={isCollapsed ? label : undefined}
      >
        <div className={cn("flex-shrink-0 transition-transform group-hover:scale-110", color)}>
          {icon}
        </div>
        <span 
          className={cn(
            "text-sm font-medium transition-all duration-300",
            isCollapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
          )}
        >
          {label}
        </span>
        {badge && !isCollapsed && (
          <Badge 
            variant="secondary" 
            className={cn(
              "ml-auto h-5 px-2 text-xs transition-all duration-300",
              isCollapsed && "opacity-0 w-0"
            )}
          >
            {badge}
          </Badge>
        )}
        {badge && isCollapsed && (
          <div className="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full"></div>
        )}
      </div>
    </Link>
  );
}

interface SidebarSectionProps {
  title: string;
  children: React.ReactNode;
  collapsible?: boolean;
  isMainCollapsed?: boolean;
}

function SidebarSection({ title, children, collapsible = false, isMainCollapsed }: SidebarSectionProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="mb-6">
      <div className={cn(
        "flex items-center justify-between mb-2 transition-all duration-300",
        isMainCollapsed && "opacity-0 pointer-events-none"
      )}>
        <h3 className={cn(
          "text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide transition-all duration-300",
          isMainCollapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
        )}>
          {title}
        </h3>
        {collapsible && !isMainCollapsed && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 hover:bg-gray-200 dark:hover:bg-gray-700"
            onClick={() => setCollapsed(!collapsed)}
          >
            <MoreHorizontal className="h-3 w-3" />
          </Button>
        )}
      </div>
      <div className={cn(
        "space-y-1 transition-all duration-300 ease-in-out overflow-hidden",
        collapsed && !isMainCollapsed ? "max-h-0 opacity-50" : "max-h-[1000px] opacity-100"
      )}>
        {children}
      </div>
    </div>
  );
}

export function AsanaSidebar() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(264); // Default width
  const [isResizing, setIsResizing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const resizeRef = useRef<HTMLDivElement>(null);

  const minWidth = 60;
  const maxWidth = 400;
  const defaultWidth = 264;

  // Mouse resize functionality
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      
      const newWidth = Math.min(Math.max(e.clientX, minWidth), maxWidth);
      setSidebarWidth(newWidth);
      
      // Auto-collapse when dragged to minimum width
      if (newWidth <= 80) {
        setIsCollapsed(true);
        setSidebarWidth(60);
      } else if (newWidth > 80 && isCollapsed) {
        setIsCollapsed(false);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, isCollapsed]);

  const handleToggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
    setSidebarWidth(isCollapsed ? defaultWidth : 60);
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const dynamicWidth = isCollapsed ? 60 : sidebarWidth;

  return (
    <div 
      ref={sidebarRef}
      className={cn(
        "h-full bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col relative",
        "transition-all duration-300 ease-out",
        isResizing && "transition-none"
      )}
      style={{ width: `${dynamicWidth}px` }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Resize Handle */}
      <div
        ref={resizeRef}
        className={cn(
          "absolute top-0 right-0 w-1 h-full cursor-col-resize bg-transparent hover:bg-purple-300 transition-colors",
          "group flex items-center justify-center",
          isHovered && "bg-purple-200"
        )}
        onMouseDown={handleResizeStart}
      >
        <div className={cn(
          "w-1 h-8 bg-gray-300 rounded-full opacity-0 group-hover:opacity-100 transition-opacity",
          isHovered && "opacity-60"
        )} />
      </div>

      {/* Collapse/Expand Button */}
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "absolute top-4 -right-3 z-10 h-6 w-6 p-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700",
          "rounded-full shadow-sm hover:shadow-md transition-all duration-200",
          "hover:bg-purple-50 dark:hover:bg-purple-900/20"
        )}
        onClick={handleToggleCollapse}
      >
        {isCollapsed ? (
          <ChevronRight className="h-3 w-3" />
        ) : (
          <ChevronLeft className="h-3 w-3" />
        )}
      </Button>

      {/* Header */}
      <div className={cn(
        "border-b border-gray-200 dark:border-gray-800 transition-all duration-300",
        isCollapsed ? "p-2" : "p-4"
      )}>
        <div className={cn(
          "flex items-center gap-2 transition-all duration-300",
          isCollapsed ? "justify-center mb-2" : "mb-4"
        )}>
          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <Brain className="h-4 w-4 text-white" />
          </div>
          <span className={cn(
            "font-semibold text-gray-900 dark:text-gray-100 transition-all duration-300",
            isCollapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
          )}>
            TagTeam Hub
          </span>
        </div>
        
        {/* Search */}
        {!isCollapsed && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white dark:bg-gray-800"
            />
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className={cn(
        "flex-1 overflow-y-auto transition-all duration-300",
        isCollapsed ? "p-2" : "p-4"
      )}>
        {/* Main Navigation */}
        <SidebarSection title="Main" isMainCollapsed={isCollapsed}>
          <SidebarItem
            icon={<Home className="h-4 w-4" />}
            label="Home"
            path="/"
            color="text-blue-600"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<CheckSquare className="h-4 w-4" />}
            label="Knowledge Base"
            path="/knowledge-base"
            color="text-green-600"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<Inbox className="h-4 w-4" />}
            label="Inbox"
            path="/inbox"
            badge={3}
            color="text-orange-600"
            isCollapsed={isCollapsed}
          />
        </SidebarSection>

        {/* Starred */}
        <SidebarSection title="Starred" isMainCollapsed={isCollapsed}>
          <SidebarItem
            icon={<div className="w-3 h-3 bg-red-500 rounded" />}
            label="AI Tools"
            path="/category/ai-tools"
            color="text-red-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-purple-500 rounded" />}
            label="Machine Learning"
            path="/category/machine-learning"
            color="text-purple-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-green-500 rounded" />}
            label="Development"
            path="/category/development"
            color="text-green-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<Users className="h-4 w-4" />}
            label="Team Resources"
            path="/team"
            color="text-gray-600"
            isCollapsed={isCollapsed}
          />
        </SidebarSection>

        {/* Projects */}
        <SidebarSection title="Projects" collapsible isMainCollapsed={isCollapsed}>
          <SidebarItem
            icon={<div className="w-3 h-3 bg-teal-500 rounded" />}
            label="API Documentation"
            path="/project/api-docs"
            color="text-teal-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-blue-500 rounded" />}
            label="UI Components"
            path="/project/ui-components"
            color="text-blue-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-pink-500 rounded" />}
            label="Design System"
            path="/project/design-system"
            color="text-pink-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-purple-500 rounded" />}
            label="Analytics"
            path="/project/analytics"
            color="text-purple-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-orange-500 rounded" />}
            label="Research Q3"
            path="/project/research-q3"
            color="text-orange-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-yellow-500 rounded" />}
            label="Knowledge Maps"
            path="/project/knowledge-maps"
            color="text-yellow-600"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-teal-500 rounded" />}
            label="Content Updates"
            path="/project/content-updates"
            color="text-teal-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-pink-500 rounded" />}
            label="User Research"
            path="/project/user-research"
            color="text-pink-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-red-500 rounded" />}
            label="Bug Reports"
            path="/project/bug-reports"
            color="text-red-500"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<div className="w-3 h-3 bg-green-500 rounded" />}
            label="Q4 Planning"
            path="/project/q4-planning"
            color="text-green-500"
            isCollapsed={isCollapsed}
          />
        </SidebarSection>

        {/* Analytics & Insights */}
        <SidebarSection title="Insights" isMainCollapsed={isCollapsed}>
          <SidebarItem
            icon={<BarChart3 className="h-4 w-4" />}
            label="Analytics"
            path="/analytics"
            color="text-indigo-600"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<Target className="h-4 w-4" />}
            label="Goals"
            path="/goals"
            color="text-emerald-600"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<Brain className="h-4 w-4" />}
            label="Knowledge Maps"
            path="/knowledge-web"
            color="text-violet-600"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<Zap className="h-4 w-4" />}
            label="Content Analyzer"
            path="/content-analyzer"
            color="text-purple-600"
            isCollapsed={isCollapsed}
          />
          <SidebarItem
            icon={<Hash className="h-4 w-4" />}
            label="Tag Creator"
            path="/tag-creator"
            color="text-pink-600"
            isCollapsed={isCollapsed}
          />
        </SidebarSection>
      </div>

      {/* Footer */}
      <div className={cn(
        "border-t border-gray-200 dark:border-gray-800 transition-all duration-300",
        isCollapsed ? "p-2" : "p-4"
      )}>
        <SidebarItem
          icon={<Settings className="h-4 w-4" />}
          label="Settings"
          path="/settings"
          color="text-gray-600"
          isCollapsed={isCollapsed}
        />
      </div>
    </div>
  );
}