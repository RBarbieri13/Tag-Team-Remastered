import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FileText, Upload, Link, Brain, TreePine, Zap, Clock, Target, Map } from 'lucide-react';
import { InteractiveMindMapWrapper } from '@/components/interactive-mind-map';

interface ParsedContent {
  text: string;
  metadata: {
    title?: string;
    pages?: number;
    wordCount: number;
    contentType: string;
    source: string;
    extractionMethod?: string;
    confidence?: number;
  };
}

interface OutlineNode {
  id: string;
  title: string;
  description: string;
  level: number;
  children: OutlineNode[];
}

interface OutlineTree {
  root: OutlineNode;
  metadata: {
    totalNodes: number;
    maxDepth: number;
    generatedAt: string;
    sourceType: string;
    processingTime?: number;
  };
}

export default function ContentAnalyzer() {
  const [activeTab, setActiveTab] = useState('url');
  const [urlInput, setUrlInput] = useState('');
  const [textInput, setTextInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingOutline, setIsGeneratingOutline] = useState(false);
  const [parsedContent, setParsedContent] = useState<ParsedContent | null>(null);
  const [outlineTree, setOutlineTree] = useState<OutlineTree | null>(null);
  const [error, setError] = useState<string | null>(null);

  const analyzeContent = async (source: string, contentType?: string) => {
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const response = await fetch('/api/content/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ source, contentType }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      setParsedContent(result.content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze content');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateOutline = async (source: string, contentType?: string) => {
    setIsGeneratingOutline(true);
    setError(null);
    
    try {
      const response = await fetch('/api/content/outline', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ source, contentType }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      setOutlineTree(result.outline);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate outline');
    } finally {
      setIsGeneratingOutline(false);
    }
  };

  const handleAnalyzeUrl = () => {
    if (!urlInput.trim()) return;
    analyzeContent(urlInput, 'url');
  };

  const handleAnalyzeText = () => {
    if (!textInput.trim()) return;
    analyzeContent(textInput, 'text');
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setIsAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/content/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      setParsedContent(result.content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process file');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateOutline = () => {
    if (!parsedContent) return;
    
    const source = activeTab === 'url' ? urlInput : 
                   activeTab === 'text' ? textInput : 
                   selectedFile?.name || '';
    
    generateOutline(source, parsedContent.metadata.contentType);
  };

  const renderOutlineNode = (node: OutlineNode, depth = 0) => {
    const indentClass = `ml-${depth * 4}`;
    
    return (
      <div key={node.id} className={`${indentClass} mb-3`}>
        <div className="flex items-start gap-2">
          <Badge variant={depth === 0 ? "default" : depth === 1 ? "secondary" : "outline"}>
            L{node.level}
          </Badge>
          <div className="flex-1">
            <h4 className="font-medium text-sm">{node.title}</h4>
            <p className="text-xs text-muted-foreground mt-1">{node.description}</p>
          </div>
        </div>
        {node.children.length > 0 && (
          <div className="mt-2">
            {node.children.map(child => renderOutlineNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Enhanced Content Analyzer</h1>
        <p className="text-muted-foreground">
          Advanced content processing with GPT-powered outline generation and hierarchical structure analysis.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-blue-500" />
                Content Input
              </CardTitle>
              <CardDescription>
                Analyze content from URLs, text, or uploaded files
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="url" className="flex items-center gap-2">
                    <Link className="h-4 w-4" />
                    URL
                  </TabsTrigger>
                  <TabsTrigger value="text" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Text
                  </TabsTrigger>
                  <TabsTrigger value="file" className="flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    File
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="url" className="space-y-4">
                  <Input
                    placeholder="Enter URL to analyze..."
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                  />
                  <Button 
                    onClick={handleAnalyzeUrl} 
                    disabled={isAnalyzing || !urlInput.trim()}
                    className="w-full"
                  >
                    {isAnalyzing ? 'Analyzing...' : 'Analyze URL'}
                  </Button>
                </TabsContent>
                
                <TabsContent value="text" className="space-y-4">
                  <Textarea
                    placeholder="Paste your text content here..."
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    rows={8}
                  />
                  <Button 
                    onClick={handleAnalyzeText} 
                    disabled={isAnalyzing || !textInput.trim()}
                    className="w-full"
                  >
                    {isAnalyzing ? 'Analyzing...' : 'Analyze Text'}
                  </Button>
                </TabsContent>
                
                <TabsContent value="file" className="space-y-4">
                  <Input
                    type="file"
                    accept=".pdf,.docx,.txt,.csv,.html"
                    onChange={handleFileUpload}
                  />
                  {selectedFile && (
                    <div className="text-sm text-muted-foreground">
                      Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Analysis Results */}
          {parsedContent && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-green-500" />
                  Content Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Content Type</label>
                    <Badge variant="outline" className="mt-1">
                      {parsedContent.metadata.contentType.toUpperCase()}
                    </Badge>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Word Count</label>
                    <p className="text-2xl font-bold text-blue-600">
                      {parsedContent.metadata.wordCount.toLocaleString()}
                    </p>
                  </div>
                </div>
                
                {parsedContent.metadata.confidence && (
                  <div>
                    <label className="text-sm font-medium">Extraction Confidence</label>
                    <Progress value={parsedContent.metadata.confidence * 100} className="mt-1" />
                  </div>
                )}
                
                <div>
                  <label className="text-sm font-medium">Content Preview</label>
                  <ScrollArea className="h-32 mt-1 p-3 border rounded-md bg-muted/50">
                    <p className="text-sm whitespace-pre-wrap">
                      {parsedContent.text.substring(0, 500)}...
                    </p>
                  </ScrollArea>
                </div>
                
                <Button 
                  onClick={handleGenerateOutline}
                  disabled={isGeneratingOutline}
                  className="w-full"
                  variant="default"
                >
                  {isGeneratingOutline ? (
                    <>
                      <Zap className="h-4 w-4 mr-2 animate-spin" />
                      Generating GPT-Powered Outline...
                    </>
                  ) : (
                    <>
                      <TreePine className="h-4 w-4 mr-2" />
                      Generate Hierarchical Outline
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Outline Results */}
        <div className="space-y-6">
          {outlineTree && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TreePine className="h-5 w-5 text-purple-500" />
                    GPT-Generated Outline
                  </CardTitle>
                  <CardDescription>
                    Hierarchical structure analysis powered by GPT-4o
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-purple-600">
                        {outlineTree.metadata.totalNodes}
                      </p>
                      <p className="text-sm text-muted-foreground">Total Nodes</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-purple-600">
                        {outlineTree.metadata.maxDepth}
                      </p>
                      <p className="text-sm text-muted-foreground">Max Depth</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-purple-600">
                        {outlineTree.metadata.processingTime || 0}ms
                      </p>
                      <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                        <Clock className="h-3 w-3" />
                        Processing
                      </p>
                    </div>
                  </div>
                  
                  <Separator className="my-4" />
                  
                  <ScrollArea className="h-64">
                    <div className="space-y-2">
                      {renderOutlineNode(outlineTree.root)}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Interactive Mind Map */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Map className="h-5 w-5 text-blue-500" />
                    Interactive Knowledge Map
                  </CardTitle>
                  <CardDescription>
                    Visual mind map representation with interactive navigation
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <InteractiveMindMapWrapper 
                    outlineTree={outlineTree}
                    className="h-[500px]"
                  />
                </CardContent>
              </Card>
            </>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertDescription>
                {error}
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
}