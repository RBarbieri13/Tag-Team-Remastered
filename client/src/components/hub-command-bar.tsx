import { useState, useRef, useEffect } from 'react';
import { Search, Plus, Command, Zap, Clock, Star, ArrowRight, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface HubCommandBarProps {
  onNavigate?: (path: string) => void;
  onCreateItem?: (data: any) => void;
  onSearch?: (query: string) => void;
}

export function HubCommandBar({ onNavigate, onCreateItem, onSearch }: HubCommandBarProps) {
  const [input, setInput] = useState('');
  const [isCommandMode, setIsCommandMode] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Quick capture mutation
  const captureUrlMutation = useMutation({
    mutationFn: async (url: string) => {
      return apiRequest('/api/knowledge-items', 'POST', { url, source: 'quick-capture' });
    },
    onSuccess: () => {
      toast({ title: 'Added to Knowledge Base', description: 'Item captured successfully' });
      setInput('');
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
    }
  });

  // Detect URL pattern
  const isUrl = (text: string) => {
    try {
      new URL(text);
      return true;
    } catch {
      return /^https?:\/\//.test(text) || /^www\./.test(text);
    }
  };

  // Handle command processing
  const processCommand = async (command: string) => {
    const parts = command.slice(1).split(' ');
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1).join(' ');

    switch (cmd) {
      case 'find':
      case 'search':
        if (onSearch) onSearch(args);
        toast({ title: 'Searching...', description: `Looking for: ${args}` });
        break;
      
      case 'create':
        const match = args.match(/^(.+?)\s+in\s+(.+)$/);
        if (match && onCreateItem) {
          onCreateItem({ name: match[1], category: match[2] });
        }
        break;
      
      case 'goto':
        if (onNavigate) {
          const route = args.toLowerCase().includes('knowledge') ? '/knowledge-base' : 
                       args.toLowerCase().includes('dashboard') ? '/' : 
                       `/search?q=${encodeURIComponent(args)}`;
          onNavigate(route);
        }
        break;
      
      case 'summarize':
        toast({ title: 'AI Summary', description: 'Generating summary...' });
        break;
      
      default:
        toast({ title: 'Unknown Command', description: `Command "/${cmd}" not recognized` });
    }
    
    setInput('');
    setIsCommandMode(false);
  };

  // Handle input submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    if (isCommandMode) {
      await processCommand(input);
    } else if (isUrl(input)) {
      captureUrlMutation.mutate(input);
    } else {
      // Create quick note
      if (onCreateItem) {
        onCreateItem({ name: input, category: 'Quick Notes', type: 'note' });
      }
      setInput('');
    }
  };

  // Handle input changes
  const handleInputChange = (value: string) => {
    setInput(value);
    setIsCommandMode(value.startsWith('/'));
    setShowSuggestions(value.length > 0);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsExpanded(true);
      }
      if (e.key === 'Escape') {
        setShowSuggestions(false);
        setIsExpanded(false);
        inputRef.current?.blur();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const suggestions = [
    { icon: Search, text: '/find high priority items', desc: 'Search high priority' },
    { icon: Plus, text: '/create New Project in Development', desc: 'Quick create' },
    { icon: ArrowRight, text: '/goto Knowledge Base', desc: 'Navigate to page' },
    { icon: Zap, text: '/summarize https://...', desc: 'AI summarize URL' }
  ];

  const quickActions = [
    { icon: Star, text: 'Show Favorites', action: () => onSearch?.('favorite:true') },
    { icon: Clock, text: 'Recent Items', action: () => onSearch?.('recent:7d') },
    { icon: Activity, text: 'Pending Review', action: () => onSearch?.('status:pending') }
  ];

  return (
    <div className={`fixed left-0 top-0 h-full bg-[#F7F7F5] border-r border-[#EAEAEA] transition-all duration-300 z-40 ${
      isExpanded ? 'w-80' : 'w-16'
    }`}>
      <div className="p-3">
        {/* Collapse/Expand Toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full mb-3 justify-center"
        >
          <Command className="h-4 w-4" />
        </Button>

        {isExpanded && (
          <>
            {/* Quick Capture Input */}
            <form onSubmit={handleSubmit} className="mb-4">
              <div className="relative">
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Capture link, note, or /command..."
                  className="pr-10 text-sm"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                  {isCommandMode ? (
                    <Command className="h-4 w-4 text-[#585076]" />
                  ) : isUrl(input) ? (
                    <Plus className="h-4 w-4 text-[#9DB19B]" />
                  ) : input ? (
                    <Plus className="h-4 w-4 text-[#585076]" />
                  ) : (
                    <Search className="h-4 w-4 text-[#888888]" />
                  )}
                </div>
              </div>
            </form>

            {/* Command Suggestions */}
            {showSuggestions && isCommandMode && (
              <Card className="mb-4 p-2 border-[#EAEAEA] bg-white">
                <div className="text-xs font-medium text-[#888888] mb-2">Commands</div>
                {suggestions.map((suggestion, i) => (
                  <Button
                    key={i}
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start text-xs h-8 mb-1"
                    onClick={() => {
                      setInput(suggestion.text);
                      inputRef.current?.focus();
                    }}
                  >
                    <suggestion.icon className="h-3 w-3 mr-2" />
                    <span className="truncate">{suggestion.desc}</span>
                  </Button>
                ))}
              </Card>
            )}

            {/* Quick Actions */}
            {!showSuggestions && (
              <Card className="mb-4 p-2 border-[#EAEAEA] bg-white">
                <div className="text-xs font-medium text-[#888888] mb-2">Quick Actions</div>
                {quickActions.map((action, i) => (
                  <Button
                    key={i}
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start text-xs h-8 mb-1"
                    onClick={action.action}
                  >
                    <action.icon className="h-3 w-3 mr-2" />
                    {action.text}
                  </Button>
                ))}
              </Card>
            )}

            {/* Activity Feed */}
            <Card className="p-2 border-[#EAEAEA] bg-white">
              <div className="text-xs font-medium text-[#888888] mb-2">Recent Activity</div>
              <div className="space-y-2">
                <div className="text-xs text-[#888888] border-l-2 border-[#9DB19B] pl-2">
                  <div className="font-medium text-[#1A1A1A]">New item added</div>
                  <div>2 minutes ago</div>
                </div>
                <div className="text-xs text-[#888888] border-l-2 border-[#8AA1B1] pl-2">
                  <div className="font-medium text-[#1A1A1A]">Category updated</div>
                  <div>5 minutes ago</div>
                </div>
                <div className="text-xs text-[#888888] border-l-2 border-[#585076] pl-2">
                  <div className="font-medium text-[#1A1A1A]">AI processing complete</div>
                  <div>8 minutes ago</div>
                </div>
              </div>
            </Card>
          </>
        )}
      </div>

      {/* Keyboard Shortcut Hint */}
      {!isExpanded && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
          <Badge variant="outline" className="text-xs rotate-90 whitespace-nowrap">
            ⌘K
          </Badge>
        </div>
      )}
    </div>
  );
}