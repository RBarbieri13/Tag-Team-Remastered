import { useState, useCallback, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sparkles, X, Plus, Wand2, Brain, Zap, Hash, Check, Copy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface AITagCreatorProps {
  initialTags?: string[];
  onTagsChange?: (tags: string[]) => void;
  contentSource?: string;
  placeholder?: string;
  maxTags?: number;
  className?: string;
}

interface TagSuggestion {
  tag: string;
  confidence: number;
  category: 'ai' | 'topic' | 'domain' | 'skill' | 'tool';
  reasoning?: string;
}

const tagCategoryColors = {
  ai: 'bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-200',
  topic: 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200',
  domain: 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200',
  skill: 'bg-orange-100 text-orange-800 border-orange-300 hover:bg-orange-200',
  tool: 'bg-pink-100 text-pink-800 border-pink-300 hover:bg-pink-200',
};

const tagCategoryIcons = {
  ai: Brain,
  topic: Hash,
  domain: Wand2,
  skill: Zap,
  tool: Plus,
};

export function AITagCreator({
  initialTags = [],
  onTagsChange,
  contentSource = '',
  placeholder = 'Enter a tag...',
  maxTags = 20,
  className = ''
}: AITagCreatorProps) {
  const [tags, setTags] = useState<string[]>(initialTags);
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState<TagSuggestion[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isManualMode, setIsManualMode] = useState(false);
  const [selectedSuggestions, setSelectedSuggestions] = useState<Set<string>>(new Set());

  // Generate AI-powered tag suggestions
  const generateAITags = useCallback(async () => {
    if (!contentSource.trim()) return;
    
    setIsGenerating(true);
    try {
      const response = await fetch('/api/ai/generate-tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: contentSource,
          existingTags: tags,
          maxSuggestions: 15
        })
      });

      if (response.ok) {
        const data = await response.json();
        setSuggestions(data.suggestions || []);
      }
    } catch (error) {
      console.error('Failed to generate AI tags:', error);
      // Fallback to manual mode
      setIsManualMode(true);
    } finally {
      setIsGenerating(false);
    }
  }, [contentSource, tags]);

  // Add a new tag
  const addTag = useCallback((tag: string) => {
    const cleanTag = tag.trim().toLowerCase();
    if (cleanTag && !tags.includes(cleanTag) && tags.length < maxTags) {
      const newTags = [...tags, cleanTag];
      setTags(newTags);
      onTagsChange?.(newTags);
      setInputValue('');
    }
  }, [tags, maxTags, onTagsChange]);

  // Remove a tag
  const removeTag = useCallback((tagToRemove: string) => {
    const newTags = tags.filter(tag => tag !== tagToRemove);
    setTags(newTags);
    onTagsChange?.(newTags);
  }, [tags, onTagsChange]);

  // Add suggestion to tags
  const addSuggestion = useCallback((suggestion: TagSuggestion) => {
    addTag(suggestion.tag);
    setSelectedSuggestions(prev => new Set([...Array.from(prev), suggestion.tag]));
  }, [addTag]);

  // Handle input key events
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      e.preventDefault();
      addTag(inputValue);
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  }, [inputValue, addTag, removeTag, tags]);

  // Auto-generate suggestions when content changes
  useEffect(() => {
    if (contentSource && !isManualMode) {
      const debounceTimer = setTimeout(generateAITags, 1000);
      return () => clearTimeout(debounceTimer);
    }
  }, [contentSource, generateAITags, isManualMode]);

  // Tag chip animation variants
  const chipVariants = {
    initial: { scale: 0, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: 0, opacity: 0 },
  };

  const suggestionVariants = {
    initial: { y: 20, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: -20, opacity: 0 },
  };

  return (
    <div className={cn('space-y-6', className)}>
      {/* Current Tags */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Hash className="h-5 w-5 text-purple-500" />
            Knowledge Tags
            <Badge variant="secondary" className="ml-2">
              {tags.length}/{maxTags}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 min-h-[60px] p-3 border-2 border-dashed border-gray-200 rounded-lg">
            <AnimatePresence mode="popLayout">
              {tags.map((tag, index) => {
                const TagIcon = tagCategoryIcons.topic;
                return (
                  <motion.div
                    key={tag}
                    variants={chipVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ duration: 0.2, delay: index * 0.05 }}
                  >
                    <Badge
                      variant="outline"
                      className={cn(
                        'px-3 py-1 text-sm font-medium cursor-pointer transition-all duration-200',
                        'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100',
                        'flex items-center gap-1 group'
                      )}
                    >
                      <TagIcon className="h-3 w-3" />
                      {tag}
                      <button
                        onClick={() => removeTag(tag)}
                        className="ml-1 opacity-0 group-hover:opacity-100 hover:bg-red-100 hover:text-red-600 rounded-full p-0.5 transition-all duration-200"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            
            {/* Add Tag Input */}
            {tags.length < maxTags && (
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <Plus className="h-4 w-4 text-gray-400" />
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={placeholder}
                  className="border-none bg-transparent px-0 py-1 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* AI Tag Suggestions */}
      {contentSource && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sparkles className="h-5 w-5 text-purple-500" />
                AI Tag Suggestions
                {isGenerating && (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  >
                    <Brain className="h-4 w-4 text-purple-500" />
                  </motion.div>
                )}
              </CardTitle>
              <Button
                onClick={generateAITags}
                disabled={isGenerating}
                size="sm"
                variant="outline"
                className="gap-2"
              >
                <Wand2 className="h-4 w-4" />
                {isGenerating ? 'Generating...' : 'Regenerate'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {suggestions.length > 0 ? (
              <ScrollArea className="h-32">
                <div className="flex flex-wrap gap-2">
                  <AnimatePresence mode="popLayout">
                    {suggestions.map((suggestion, index) => {
                      const isSelected = selectedSuggestions.has(suggestion.tag);
                      const isAlreadyAdded = tags.includes(suggestion.tag);
                      const CategoryIcon = tagCategoryIcons[suggestion.category];
                      
                      return (
                        <motion.div
                          key={suggestion.tag}
                          variants={suggestionVariants}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          transition={{ duration: 0.3, delay: index * 0.05 }}
                        >
                          <Badge
                            variant="outline"
                            className={cn(
                              'px-3 py-1 text-sm font-medium cursor-pointer transition-all duration-200',
                              tagCategoryColors[suggestion.category],
                              'flex items-center gap-1.5 group relative',
                              isAlreadyAdded && 'opacity-50 cursor-not-allowed',
                              isSelected && 'ring-2 ring-purple-300'
                            )}
                            onClick={() => !isAlreadyAdded && addSuggestion(suggestion)}
                          >
                            <CategoryIcon className="h-3 w-3" />
                            {suggestion.tag}
                            <div className="flex items-center gap-1 ml-1">
                              <div className="text-xs opacity-70">
                                {Math.round(suggestion.confidence * 100)}%
                              </div>
                              {isAlreadyAdded ? (
                                <Check className="h-3 w-3 text-green-600" />
                              ) : (
                                <Plus className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              )}
                            </div>
                          </Badge>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-gray-500">
                {isGenerating ? (
                  <div className="flex items-center justify-center gap-2">
                    <Brain className="h-5 w-5 animate-pulse" />
                    Analyzing content and generating smart tags...
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Sparkles className="h-8 w-8 mx-auto text-gray-400" />
                    <p>No AI suggestions available</p>
                    <p className="text-sm">Add content to generate intelligent tag suggestions</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tag Categories Legend */}
      <Card className="bg-gray-50/50">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4 text-xs text-gray-600">
            <span className="font-medium">Categories:</span>
            {Object.entries(tagCategoryColors).map(([category, colorClass]) => {
              const CategoryIcon = tagCategoryIcons[category as keyof typeof tagCategoryIcons];
              return (
                <div key={category} className="flex items-center gap-1">
                  <CategoryIcon className="h-3 w-3" />
                  <Badge variant="outline" className={cn('text-xs', colorClass)}>
                    {category.toUpperCase()}
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}