import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle, AlertCircle, Sparkles, Plus, X } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const addItemSchema = z.object({
  url: z.string().url({ message: "Please enter a valid URL" }),
  name: z.string().optional(),
  category: z.string().optional(),
  subCategory: z.string().optional(),
  description: z.string().optional(),
  company: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

type AddItemForm = z.infer<typeof addItemSchema>;

interface EnhancedAddItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: AddItemForm) => Promise<void>;
  isLoading: boolean;
  categories?: string[];
}

export function EnhancedAddItemModal({
  open,
  onOpenChange,
  onSubmit,
  isLoading,
  categories = []
}: EnhancedAddItemModalProps) {
  const [manualOverride, setManualOverride] = useState(false);
  const [currentTag, setCurrentTag] = useState('');
  const [validationError, setValidationError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const form = useForm<AddItemForm>({
    resolver: zodResolver(addItemSchema),
    defaultValues: {
      url: '',
      name: '',
      category: '',
      subCategory: '',
      description: '',
      company: '',
      tags: [],
    },
  });

  const watchedUrl = form.watch('url');
  const watchedTags = form.watch('tags') || [];

  const validateUrl = (url: string) => {
    try {
      new URL(url);
      setValidationError('');
      return true;
    } catch {
      setValidationError('Please enter a valid URL');
      return false;
    }
  };

  const addTag = () => {
    if (currentTag.trim() && !watchedTags.includes(currentTag.trim())) {
      form.setValue('tags', [...watchedTags, currentTag.trim()]);
      setCurrentTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    form.setValue('tags', watchedTags.filter(tag => tag !== tagToRemove));
  };

  const handleSubmit = async (data: AddItemForm) => {
    setValidationError('');
    setSubmitSuccess(false);

    if (!validateUrl(data.url)) return;

    try {
      await onSubmit(data);
      setSubmitSuccess(true);
      
      // Auto-close modal after success with a delay
      setTimeout(() => {
        onOpenChange(false);
        setSubmitSuccess(false);
        form.reset();
        setManualOverride(false);
      }, 2000);
    } catch (error) {
      setValidationError(error instanceof Error ? error.message : 'Failed to add item');
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    form.reset();
    setManualOverride(false);
    setValidationError('');
    setSubmitSuccess(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Add Knowledge Item
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          {/* URL Input with Validation */}
          <div className="space-y-2">
            <Label htmlFor="url" className="text-sm font-medium">
              URL <span className="text-red-500">*</span>
            </Label>
            <Input
              id="url"
              {...form.register('url', {
                onChange: (e) => validateUrl(e.target.value)
              })}
              placeholder="https://example.com"
              className={validationError ? 'border-red-300' : ''}
            />
            {validationError && (
              <Alert className="border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700 text-sm">
                  {validationError}
                </AlertDescription>
              </Alert>
            )}
            {watchedUrl && !validationError && (
              <div className="text-sm text-green-600 flex items-center gap-1">
                <CheckCircle className="h-3 w-3" />
                Valid URL detected
              </div>
            )}
          </div>

          {/* AI Processing Notice */}
          {!manualOverride && (
            <Alert className="border-blue-200 bg-blue-50">
              <Sparkles className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-700 text-sm">
                AI will automatically analyze the URL to extract title, description, category, and tags.
                Enable manual override below to customize these fields.
              </AlertDescription>
            </Alert>
          )}

          {/* Manual Override Toggle */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <Label htmlFor="manual-override" className="text-sm font-medium">
                Manual Override
              </Label>
              <p className="text-sm text-gray-600">
                Manually specify item details instead of using AI analysis
              </p>
            </div>
            <Switch
              id="manual-override"
              checked={manualOverride}
              onCheckedChange={setManualOverride}
            />
          </div>

          {/* Manual Override Fields */}
          <Collapsible open={manualOverride}>
            <CollapsibleContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name" className="text-sm font-medium">Title</Label>
                  <Input
                    id="name"
                    {...form.register('name')}
                    placeholder="Item title"
                  />
                </div>
                <div>
                  <Label htmlFor="company" className="text-sm font-medium">Company</Label>
                  <Input
                    id="company"
                    {...form.register('company')}
                    placeholder="Company name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category" className="text-sm font-medium">Category</Label>
                  <Select
                    value={form.watch('category') || ''}
                    onValueChange={(value) => form.setValue('category', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="subCategory" className="text-sm font-medium">Sub Category</Label>
                  <Input
                    id="subCategory"
                    {...form.register('subCategory')}
                    placeholder="Sub category"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description" className="text-sm font-medium">Description</Label>
                <Textarea
                  id="description"
                  {...form.register('description')}
                  placeholder="Brief description of the item"
                  rows={3}
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Tags</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={currentTag}
                    onChange={(e) => setCurrentTag(e.target.value)}
                    placeholder="Add a tag"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                  />
                  <Button type="button" onClick={addTag} size="sm">
                    Add
                  </Button>
                </div>
                {watchedTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {watchedTags.map((tag, index) => (
                      <Badge key={index} variant="secondary" className="gap-1">
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="hover:bg-gray-300 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Success Message */}
          {submitSuccess && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-700 text-sm">
                Item added successfully! Processing started in background. Modal will close automatically.
              </AlertDescription>
            </Alert>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || submitSuccess}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : submitSuccess ? (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Added!
                </>
              ) : (
                'Add Item'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}