import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { NotificationProvider } from "@/components/notification-provider";
import { AsanaSidebar } from "@/components/asana-sidebar";
import KnowledgeBase from "@/pages/knowledge-base";
import SemanticSearch from "@/pages/semantic-search";
import YouTubeSummarizer from "@/pages/youtube-summarizer";
import KnowledgeWeb from "@/pages/knowledge-web";
import ContentAnalyzer from "@/pages/content-analyzer";
import AiToolsDashboard from "@/pages/ai-tools-dashboard";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={AiToolsDashboard} />
      <Route path="/ai-tools" component={AiToolsDashboard} />
      <Route path="/knowledge-base" component={KnowledgeBase} />
      <Route path="/youtube" component={YouTubeSummarizer} />
      <Route path="/search" component={SemanticSearch} />
      <Route path="/knowledge-web" component={KnowledgeWeb} />
      <Route path="/content-analyzer" component={ContentAnalyzer} />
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
            <AsanaSidebar />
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
