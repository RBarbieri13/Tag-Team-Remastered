import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { NotificationProvider } from "@/components/notification-provider";
import { WorkspaceNavigator } from "@/components/workspace-navigator";
import KnowledgeBase from "@/pages/knowledge-base-v2";
import SemanticSearch from "@/pages/semantic-search";
import YouTubeSummarizer from "@/pages/youtube-summarizer";
import KnowledgeWeb from "@/pages/knowledge-web";
import ContentAnalyzer from "@/pages/content-analyzer";
import TagCreator from "@/pages/tag-creator";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={KnowledgeBase} />
      <Route path="/dashboard" component={KnowledgeBase} />
      <Route path="/knowledge-base" component={KnowledgeBase} />
      <Route path="/inbox" component={KnowledgeBase} />
      <Route path="/projects" component={KnowledgeBase} />
      <Route path="/insights" component={ContentAnalyzer} />
      <Route path="/settings" component={KnowledgeBase} />
      <Route path="/youtube" component={YouTubeSummarizer} />
      <Route path="/search" component={SemanticSearch} />
      <Route path="/knowledge-web" component={KnowledgeWeb} />
      <Route path="/content-analyzer" component={ContentAnalyzer} />
      <Route path="/tag-creator" component={TagCreator} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <NotificationProvider>
          <div className="min-h-screen bg-background flex">
            <WorkspaceNavigator />
            <div className="flex-1 overflow-auto">
              <Router />
            </div>
          </div>
          <Toaster />
        </NotificationProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
