import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AITagCreator } from '@/components/ai-tag-creator';
import { Sparkles, FileText, Link, Upload, Hash, Brain } from 'lucide-react';

export default function TagCreatorPage() {
  const [contentSource, setContentSource] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState('text');

  const handleLoadFromUrl = async () => {
    if (!urlInput.trim()) return;
    
    try {
      const response = await fetch('/api/content/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          source: urlInput, 
          contentType: 'url' 
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setContentSource(data.content.text);
        setActiveTab('text');
      }
    } catch (error) {
      console.error('Failed to load content from URL:', error);
    }
  };

  const sampleContent = `Artificial Intelligence (AI) is revolutionizing industries worldwide. Machine learning algorithms enable computers to learn from data without explicit programming. Deep learning, a subset of machine learning, uses neural networks with multiple layers to process complex patterns. Natural Language Processing (NLP) allows machines to understand and generate human language. Computer vision enables AI systems to interpret visual information. Robotics combines AI with mechanical engineering to create autonomous systems. AI applications include healthcare diagnostics, autonomous vehicles, financial trading, and smart home devices. Ethical considerations around AI include privacy, bias, and job displacement. The future of AI promises even more advanced capabilities in reasoning, creativity, and human-AI collaboration.`;

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <div className="p-3 bg-purple-100 rounded-full">
              <Hash className="h-8 w-8 text-purple-600" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900">AI Tag Creator</h1>
          </div>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Generate intelligent, categorized tags for your content using advanced AI analysis. 
            Create organized, discoverable knowledge with playful chip-based interactions.
          </p>
        </div>

        {/* Content Input Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-500" />
              Content Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="text" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Direct Text
                </TabsTrigger>
                <TabsTrigger value="url" className="flex items-center gap-2">
                  <Link className="h-4 w-4" />
                  From URL
                </TabsTrigger>
                <TabsTrigger value="sample" className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Sample Content
                </TabsTrigger>
              </TabsList>

              <TabsContent value="text" className="space-y-4">
                <Label htmlFor="content-text">Enter your content for AI tag analysis</Label>
                <Textarea
                  id="content-text"
                  placeholder="Paste your article, document, or any text content here..."
                  value={contentSource}
                  onChange={(e) => setContentSource(e.target.value)}
                  className="min-h-[200px] resize-y"
                />
              </TabsContent>

              <TabsContent value="url" className="space-y-4">
                <Label htmlFor="url-input">Load content from URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="url-input"
                    placeholder="https://example.com/article"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="flex-1"
                  />
                  <Button onClick={handleLoadFromUrl} variant="outline">
                    <Link className="h-4 w-4 mr-2" />
                    Load Content
                  </Button>
                </div>
                {contentSource && (
                  <div className="mt-4">
                    <Label>Loaded Content Preview</Label>
                    <div className="p-3 bg-gray-50 rounded-md max-h-32 overflow-y-auto text-sm">
                      {contentSource.slice(0, 500)}...
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="sample" className="space-y-4">
                <Label>Try AI tag generation with sample content</Label>
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800 mb-3">
                    Click below to load sample AI content and see the tag creator in action:
                  </p>
                  <Button 
                    onClick={() => {
                      setContentSource(sampleContent);
                      setActiveTab('text');
                    }}
                    variant="outline"
                    className="w-full"
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    Load Sample AI Content
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* AI Tag Creator Component */}
        <AITagCreator
          contentSource={contentSource}
          onTagsChange={setTags}
          placeholder="Enter custom tags..."
          maxTags={25}
          className="w-full"
        />

        {/* Generated Tags Summary */}
        {tags.length > 0 && (
          <Card className="bg-gradient-to-r from-purple-50 to-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Hash className="h-5 w-5 text-purple-500" />
                Generated Tag Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold text-gray-700 mb-2">Tag List ({tags.length})</h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    {tags.map((tag, index) => (
                      <div key={tag} className="flex items-center gap-2">
                        <span className="text-gray-400">{index + 1}.</span>
                        <span className="font-mono">{tag}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-700 mb-2">Export Options</h4>
                  <div className="space-y-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => navigator.clipboard.writeText(tags.join(', '))}
                      className="w-full justify-start"
                    >
                      <Hash className="h-4 w-4 mr-2" />
                      Copy as Comma-Separated
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => navigator.clipboard.writeText(JSON.stringify(tags, null, 2))}
                      className="w-full justify-start"
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      Copy as JSON Array
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Feature Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="text-center">
            <CardContent className="pt-6">
              <Brain className="h-12 w-12 text-purple-500 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">AI-Powered Analysis</h3>
              <p className="text-gray-600 text-sm">
                Advanced GPT-4o analysis identifies relevant tags with confidence scoring and category classification.
              </p>
            </CardContent>
          </Card>
          
          <Card className="text-center">
            <CardContent className="pt-6">
              <Hash className="h-12 w-12 text-blue-500 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">Smart Categorization</h3>
              <p className="text-gray-600 text-sm">
                Automatically categorizes tags into AI, Topic, Domain, Skill, and Tool classifications.
              </p>
            </CardContent>
          </Card>
          
          <Card className="text-center">
            <CardContent className="pt-6">
              <Sparkles className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">Interactive Design</h3>
              <p className="text-gray-600 text-sm">
                Playful chip-based interface with animations, drag-and-drop, and instant feedback.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}