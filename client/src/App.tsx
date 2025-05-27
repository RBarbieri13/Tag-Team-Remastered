import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import KnowledgeBase from "@/pages/knowledge-base";
import SemanticSearch from "@/pages/semantic-search";
import YouTubeSummarizer from "@/pages/youtube-summarizer";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={KnowledgeBase} />
      <Route path="/youtube" component={YouTubeSummarizer} />
      <Route path="/search" component={SemanticSearch} />
      <Route path="/knowledge-web" component={() => <div className="p-8">Knowledge Web - Coming Soon</div>} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
