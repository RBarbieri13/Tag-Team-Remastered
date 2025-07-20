import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { NotificationProvider } from "@/components/notification-provider";
import KnowledgeBase from "@/pages/knowledge-base";
import SemanticSearch from "@/pages/semantic-search";
import YouTubeSummarizer from "@/pages/youtube-summarizer";
import KnowledgeWeb from "@/pages/knowledge-web";
import KnowledgeTreeGrid from "@/pages/knowledge-treegrid";
import DevExpressKnowledgeBase from "@/pages/devexpress-knowledge-base";
import TableStructure from "@/pages/table-structure";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={DevExpressKnowledgeBase} />
      <Route path="/youtube" component={YouTubeSummarizer} />
      <Route path="/search" component={SemanticSearch} />
      <Route path="/knowledge-web" component={KnowledgeWeb} />
      <Route path="/knowledge-treegrid" component={KnowledgeTreeGrid} />
      <Route path="/devexpress" component={DevExpressKnowledgeBase} />
      <Route path="/table-structure" component={TableStructure} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <NotificationProvider>
          <Toaster />
          <Router />
        </NotificationProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
