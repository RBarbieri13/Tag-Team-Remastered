import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { VideoCameraIcon, PlusIcon, TrashIcon, SparklesIcon } from "@heroicons/react/24/outline";
import { PlayIcon } from "@heroicons/react/24/solid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useWebSocket, type WebSocketMessage } from "@/hooks/use-websocket";

interface ProcessingVideo {
  url: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  name?: string;
  error?: string;
}

export default function YouTubeSummarizer() {
  const [videoUrls, setVideoUrls] = useState<string[]>(['']);
  const [processingVideos, setProcessingVideos] = useState<ProcessingVideo[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Handle WebSocket messages for real-time updates
  const handleWebSocketMessage = (message: WebSocketMessage) => {
    if (message.type === 'youtube_processing_started') {
      const video = message.data;
      setProcessingVideos(prev => 
        prev.map(v => 
          v.url === video.url 
            ? { ...v, status: 'processing', name: video.name }
            : v
        )
      );
    } else if (message.type === 'knowledge_item_updated') {
      const item = message.data;
      if (item.category === 'YouTube' || item.url?.includes('youtube.com') || item.url?.includes('youtu.be')) {
        setProcessingVideos(prev => 
          prev.map(v => 
            v.url === item.url 
              ? { ...v, status: item.status === 'Active' ? 'completed' : 'error', name: item.name }
              : v
          )
        );
        
        if (item.status === 'Active') {
          toast({
            title: "Video Processed Successfully!",
            description: `"${item.name}" has been analyzed and added to your knowledge base.`,
          });
        }
      }
    }
  };

  useWebSocket(handleWebSocketMessage);

  // Process single YouTube video
  const processSingleVideo = useMutation({
    mutationFn: async (url: string) => {
      return apiRequest('/api/youtube/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
    },
    onError: (error) => {
      toast({
        title: "Processing Failed",
        description: "Failed to process YouTube video. Please check the URL and try again.",
        variant: "destructive",
      });
    }
  });

  // Process multiple videos in batch
  const processBatchVideos = useMutation({
    mutationFn: async (urls: string[]) => {
      return apiRequest('/api/youtube/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-items'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
    },
    onError: (error) => {
      toast({
        title: "Batch Processing Failed",
        description: "Failed to process some YouTube videos. Please check the URLs and try again.",
        variant: "destructive",
      });
    }
  });

  const addUrlField = () => {
    setVideoUrls([...videoUrls, '']);
  };

  const removeUrlField = (index: number) => {
    setVideoUrls(videoUrls.filter((_, i) => i !== index));
  };

  const updateUrl = (index: number, value: string) => {
    const newUrls = [...videoUrls];
    newUrls[index] = value;
    setVideoUrls(newUrls);
  };

  const isValidYouTubeUrl = (url: string) => {
    const pattern = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/;
    return pattern.test(url);
  };

  const handleProcessVideos = async () => {
    const validUrls = videoUrls.filter(url => url.trim() && isValidYouTubeUrl(url.trim()));
    
    if (validUrls.length === 0) {
      toast({
        title: "No Valid URLs",
        description: "Please enter at least one valid YouTube URL.",
        variant: "destructive",
      });
      return;
    }

    // Set up processing state
    const processingItems = validUrls.map(url => ({
      url,
      status: 'pending' as const
    }));
    setProcessingVideos(processingItems);

    try {
      if (validUrls.length === 1) {
        await processSingleVideo.mutateAsync(validUrls[0]);
      } else {
        await processBatchVideos.mutateAsync(validUrls);
      }

      toast({
        title: "Processing Started!",
        description: `Started processing ${validUrls.length} YouTube video${validUrls.length > 1 ? 's' : ''}. You'll see real-time updates below.`,
      });

      // Clear the input fields
      setVideoUrls(['']);
    } catch (error) {
      setProcessingVideos([]);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      case 'processing': return 'bg-blue-100 text-blue-700';
      case 'completed': return 'bg-green-100 text-green-700';
      case 'error': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <div className="w-4 h-4 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin" />;
      case 'processing':
        return <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />;
      case 'completed':
        return <SparklesIcon className="w-4 h-4 text-green-600" />;
      case 'error':
        return <TrashIcon className="w-4 h-4 text-red-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto px-6 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-gradient-to-br from-red-500 to-pink-600 rounded-lg shadow-lg">
            <VideoCameraIcon className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">YouTube Summarizer</h1>
        </div>
        <p className="text-gray-600 text-lg">
          Transform YouTube videos into structured knowledge items with AI-powered summaries, 
          keyword extraction, and automatic categorization.
        </p>
      </div>

      {/* URL Input Section */}
      <Card className="mb-8 shadow-lg border-0 bg-gradient-to-br from-white to-gray-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PlayIcon className="w-5 h-5 text-red-500" />
            Process YouTube Videos
          </CardTitle>
          <CardDescription>
            Enter YouTube URLs to automatically extract transcripts, generate summaries, and add to your knowledge base
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {videoUrls.map((url, index) => (
              <div key={index} className="flex gap-3">
                <div className="flex-1">
                  <Input
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={url}
                    onChange={(e) => updateUrl(index, e.target.value)}
                    className="shadow-md border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 transition-all duration-200"
                  />
                </div>
                {videoUrls.length > 1 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeUrlField(index)}
                    className="px-3 hover:bg-red-50 hover:border-red-300 hover:shadow-md transition-all duration-200"
                  >
                    <TrashIcon className="w-4 h-4 text-red-500" />
                  </Button>
                )}
              </div>
            ))}

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={addUrlField}
                className="flex items-center gap-2 hover:bg-blue-50 hover:border-blue-300 hover:shadow-md transition-all duration-200"
              >
                <PlusIcon className="w-4 h-4" />
                Add Another URL
              </Button>

              <Button
                onClick={handleProcessVideos}
                disabled={processSingleVideo.isPending || processBatchVideos.isPending}
                className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 text-white font-semibold"
              >
                {(processSingleVideo.isPending || processBatchVideos.isPending) ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <VideoCameraIcon className="w-4 h-4" />
                    Process Videos
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Processing Status */}
      {processingVideos.length > 0 && (
        <Card className="shadow-lg border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SparklesIcon className="w-5 h-5 text-indigo-500" />
              Processing Status
            </CardTitle>
            <CardDescription>
              Real-time updates on your YouTube video processing
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {processingVideos.map((video, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="font-medium text-sm text-gray-900 mb-1">
                      {video.name || 'YouTube Video'}
                    </div>
                    <div className="text-xs text-gray-600 truncate">
                      {video.url}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {getStatusIcon(video.status)}
                    <Badge variant="secondary" className={getStatusColor(video.status)}>
                      {video.status.charAt(0).toUpperCase() + video.status.slice(1)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}