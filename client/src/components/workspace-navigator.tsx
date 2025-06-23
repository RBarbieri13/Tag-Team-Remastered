import { Link, useLocation } from 'wouter';
import { 
  LayoutDashboard, 
  Database, 
  Inbox, 
  FolderOpen, 
  Lightbulb, 
  Settings 
} from 'lucide-react';

interface WorkspaceItem {
  id: string;
  name: string;
  icon: any;
  path: string;
  description: string;
}

const workspaceItems: WorkspaceItem[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    icon: LayoutDashboard,
    path: '/dashboard',
    description: 'High-level overview'
  },
  {
    id: 'knowledge-base',
    name: 'Knowledge Base',
    icon: Database,
    path: '/knowledge-base',
    description: 'Your knowledge items'
  },
  {
    id: 'inbox',
    name: 'Inbox',
    icon: Inbox,
    path: '/inbox',
    description: 'Uncategorized items'
  },
  {
    id: 'projects',
    name: 'Projects',
    icon: FolderOpen,
    path: '/projects',
    description: 'Project groups'
  },
  {
    id: 'insights',
    name: 'Insights',
    icon: Lightbulb,
    path: '/insights',
    description: 'Content analysis'
  },
  {
    id: 'settings',
    name: 'Settings',
    icon: Settings,
    path: '/settings',
    description: 'App configuration'
  }
];

export function WorkspaceNavigator() {
  const [location] = useLocation();

  return (
    <div className="w-16 bg-gray-900 flex flex-col items-center py-4 space-y-1">
      {/* Logo/Brand */}
      <div className="mb-6">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-sm">TT</span>
        </div>
      </div>

      {/* Navigation Items */}
      {workspaceItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.startsWith(item.path);
        
        return (
          <Link
            key={item.id}
            href={item.path}
            className={`
              w-10 h-10 rounded-lg flex items-center justify-center
              transition-all duration-200 group relative
              ${isActive 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }
            `}
          >
            <Icon className="w-5 h-5" />
            
            {/* Tooltip */}
            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded
                          opacity-0 group-hover:opacity-100 transition-opacity duration-200
                          pointer-events-none whitespace-nowrap z-50">
              {item.name}
            </div>
          </Link>
        );
      })}
    </div>
  );
}