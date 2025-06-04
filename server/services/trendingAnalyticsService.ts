import OpenAI from "openai";
import fetch from 'node-fetch';
import { db } from "../db";
import { trendingTools, trendingMetrics, trendingCategories } from "@shared/schema";
import { eq, desc, and, gte } from "drizzle-orm";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface TrendingAnalysis {
  trendingScore: number;
  growthRate: number;
  sentiment: number;
  category: string;
  reasoning: string;
}

interface GitHubMetrics {
  stars: number;
  forks: number;
  issues: number;
  recentCommits: number;
  contributors: number;
}

interface TrafficMetrics {
  monthlyVisits: number;
  growthRate: number;
  bounceRate: number;
  avgSessionDuration: number;
}

export class TrendingAnalyticsService {
  
  async fetchGitHubMetrics(githubUrl: string): Promise<GitHubMetrics | null> {
    try {
      // Extract owner and repo from GitHub URL
      const match = githubUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);
      if (!match) return null;
      
      const [, owner, repo] = match;
      
      // Fetch repository data from GitHub API
      const repoResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
        headers: {
          'User-Agent': 'TagTeam-TrendingAnalytics/1.0',
          'Accept': 'application/vnd.github.v3+json'
        }
      });
      
      if (!repoResponse.ok) {
        console.error(`GitHub API failed for ${owner}/${repo}: ${repoResponse.status}`);
        return null;
      }
      
      const repoData = await repoResponse.json() as any;
      
      // Fetch recent commits
      const commitsResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}/commits?since=${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()}`, {
        headers: {
          'User-Agent': 'TagTeam-TrendingAnalytics/1.0',
          'Accept': 'application/vnd.github.v3+json'
        }
      });
      
      const commitsData = commitsResponse.ok ? await commitsResponse.json() as any[] : [];
      
      // Fetch contributors
      const contributorsResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}/contributors`, {
        headers: {
          'User-Agent': 'TagTeam-TrendingAnalytics/1.0',
          'Accept': 'application/vnd.github.v3+json'
        }
      });
      
      const contributorsData = contributorsResponse.ok ? await contributorsResponse.json() as any[] : [];
      
      return {
        stars: repoData.stargazers_count || 0,
        forks: repoData.forks_count || 0,
        issues: repoData.open_issues_count || 0,
        recentCommits: commitsData.length,
        contributors: contributorsData.length
      };
      
    } catch (error) {
      console.error('GitHub metrics fetch failed:', error);
      return null;
    }
  }

  async analyzeToolTrending(toolName: string, description: string, metrics: any): Promise<TrendingAnalysis> {
    try {
      const prompt = `Analyze this AI tool's trending potential and provide structured analysis in JSON format:

Tool Name: ${toolName}
Description: ${description}
Metrics: ${JSON.stringify(metrics, null, 2)}

Based on the provided metrics and tool information, calculate a trending score using this methodology:
- Growth Metrics (40%): Website traffic acceleration, GitHub star growth, social mentions velocity
- Engagement Quality (30%): Developer community activity, sentiment, user retention
- Market Indicators (20%): Recent funding, partnerships, media coverage
- Innovation Factors (10%): Technology breakthrough potential, unique features

Provide analysis in this exact JSON format:
{
  "trendingScore": number from 1-100 (overall trending potential),
  "growthRate": percentage growth rate based on available metrics,
  "sentiment": percentage from 0-100 (positive sentiment),
  "category": specific category like "AI Workflow Automation" | "Code Editor/Developer Tools" | "Custom AI Agent Builder" | "Voice AI Platform" | "Enterprise Automation",
  "reasoning": "detailed explanation of scoring factors"
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.3
      });

      const analysis = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        trendingScore: Math.max(1, Math.min(100, analysis.trendingScore || 50)),
        growthRate: Math.max(0, analysis.growthRate || 0),
        sentiment: Math.max(0, Math.min(100, analysis.sentiment || 50)),
        category: analysis.category || 'AI Tools',
        reasoning: analysis.reasoning || 'Analysis based on available metrics'
      };
      
    } catch (error) {
      console.error('Trending analysis failed:', error);
      
      // Fallback analysis based on simple metrics
      return {
        trendingScore: 50,
        growthRate: 0,
        sentiment: 50,
        category: 'AI Tools',
        reasoning: 'Fallback analysis due to AI service unavailability'
      };
    }
  }

  async updateToolMetrics(toolId: number): Promise<void> {
    try {
      const tool = await db
        .select()
        .from(trendingTools)
        .where(eq(trendingTools.id, toolId))
        .limit(1);
      
      if (tool.length === 0) return;
      
      const toolData = tool[0];
      const metrics: any = {};
      
      // Fetch GitHub metrics if available
      if (toolData.githubUrl) {
        const githubMetrics = await this.fetchGitHubMetrics(toolData.githubUrl);
        if (githubMetrics) {
          metrics.github = githubMetrics;
          
          // Record GitHub metrics
          await db.insert(trendingMetrics).values({
            toolId,
            metricType: 'github_stars',
            value: githubMetrics.stars,
            source: 'github_api'
          });
          
          await db.insert(trendingMetrics).values({
            toolId,
            metricType: 'github_commits',
            value: githubMetrics.recentCommits,
            source: 'github_api'
          });
        }
      }
      
      // Analyze trending potential
      const analysis = await this.analyzeToolTrending(
        toolData.name,
        toolData.description || '',
        metrics
      );
      
      // Update tool with new analysis
      await db
        .update(trendingTools)
        .set({
          trendingScore: analysis.trendingScore,
          growthRate: analysis.growthRate,
          sentiment: analysis.sentiment,
          category: analysis.category,
          githubStars: metrics.github?.stars || toolData.githubStars,
          metrics: { ...toolData.metrics, ...metrics, analysis: analysis.reasoning },
          lastUpdated: new Date()
        })
        .where(eq(trendingTools.id, toolId));
        
    } catch (error) {
      console.error(`Failed to update metrics for tool ${toolId}:`, error);
    }
  }

  async refreshAllToolMetrics(): Promise<{ toolsProcessed: number; toolsUpdated: number }> {
    try {
      const tools = await db
        .select()
        .from(trendingTools)
        .orderBy(desc(trendingTools.lastUpdated));

      let toolsProcessed = 0;
      let toolsUpdated = 0;

      for (const tool of tools) {
        try {
          await this.updateToolMetrics(tool.id);
          toolsUpdated++;
          
          // Add delay to respect API rate limits
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.error(`Failed to process tool ${tool.name}:`, error);
        }
        toolsProcessed++;
      }

      return { toolsProcessed, toolsUpdated };
    } catch (error) {
      console.error('Failed to refresh all tool metrics:', error);
      return { toolsProcessed: 0, toolsUpdated: 0 };
    }
  }

  async calculateTrendingScore(metrics: any): Promise<number> {
    // Weighted algorithm as described in the specification
    const weights = {
      growth: 0.40,      // Growth Metrics (40%)
      engagement: 0.30,  // Engagement Quality (30%)  
      market: 0.20,      // Market Indicators (20%)
      innovation: 0.10   // Innovation Factors (10%)
    };
    
    let score = 0;
    
    // Growth Metrics (40%)
    const trafficGrowth = Math.min(100, (metrics.trafficGrowth || 0) * 2);
    const githubGrowth = Math.min(100, (metrics.githubGrowth || 0) * 1.5);
    const socialGrowth = Math.min(100, (metrics.socialGrowth || 0) * 1.2);
    const growthScore = (trafficGrowth + githubGrowth + socialGrowth) / 3;
    score += growthScore * weights.growth;
    
    // Engagement Quality (30%)
    const communityActivity = Math.min(100, metrics.communityActivity || 30);
    const sentiment = Math.min(100, metrics.sentiment || 50);
    const retention = Math.min(100, metrics.retention || 40);
    const engagementScore = (communityActivity + sentiment + retention) / 3;
    score += engagementScore * weights.engagement;
    
    // Market Indicators (20%)
    const fundingScore = metrics.recentFunding ? 80 : 20;
    const partnershipScore = metrics.partnerships ? 70 : 30;
    const mediaScore = Math.min(100, metrics.mediaCoverage || 25);
    const marketScore = (fundingScore + partnershipScore + mediaScore) / 3;
    score += marketScore * weights.market;
    
    // Innovation Factors (10%)
    const technologyScore = metrics.technologyBreakthrough ? 90 : 50;
    const uniquenessScore = Math.min(100, metrics.uniqueFeatures || 60);
    const innovationScore = (technologyScore + uniquenessScore) / 2;
    score += innovationScore * weights.innovation;
    
    return Math.round(Math.max(1, Math.min(100, score)));
  }

  async initializeDefaultTools(): Promise<number> {
    try {
      const defaultTools = [
        {
          name: 'Gumloop',
          description: 'AI-powered business automation platform with drag-and-drop workflow builder and Chrome extension',
          category: 'AI Workflow Automation',
          website: 'https://gumloop.com',
          githubUrl: null,
          trendingScore: 95,
          growthRate: 156.7,
          monthlyVisits: 45000,
          sentiment: 79,
          funding: '$20M',
          teamSize: 25,
          useCases: ['Web scraping', 'Document processing', 'Lead analysis', 'Content automation'],
          metrics: {
            trafficGrowth: 156.7,
            socialMentions: 1900,
            githubActivity: 0,
            reviewScore: 79,
            recentFunding: true,
            partnerships: true,
            mediaCoverage: 85
          }
        },
        {
          name: 'Agent.ai',
          description: 'No-code, low-code, and Python platform for building custom AI agents for various tasks',
          category: 'Custom AI Agent Builder',
          website: 'https://agent.ai',
          githubUrl: null,
          trendingScore: 93,
          growthRate: 234.7,
          monthlyVisits: 34000,
          sentiment: 81,
          funding: '$8M',
          teamSize: 18,
          useCases: ['Custom AI agents', 'Text processing', 'Vision tasks', 'Multi-modal workflows'],
          metrics: {
            trafficGrowth: 234.7,
            socialMentions: 987,
            githubActivity: 0,
            reviewScore: 81,
            recentFunding: true,
            partnerships: false,
            mediaCoverage: 60
          }
        },
        {
          name: 'Cursor',
          description: 'AI-powered code editor that revolutionizes software development with intelligent code suggestions and completions',
          category: 'Code Editor/Developer Tools',
          website: 'https://cursor.sh',
          githubUrl: 'https://github.com/getcursor/cursor',
          trendingScore: 92,
          growthRate: 45.2,
          monthlyVisits: 528000,
          githubStars: 15400,
          sentiment: 87,
          funding: '$2.5B',
          teamSize: 45,
          useCases: ['Code completion', 'Refactoring', 'Bug fixing', 'Documentation'],
          metrics: {
            trafficGrowth: 45.2,
            socialMentions: 3200,
            githubActivity: 245,
            reviewScore: 87,
            recentFunding: true,
            partnerships: true,
            mediaCoverage: 95
          }
        },
        {
          name: 'Vapi',
          description: 'Voice AI platform for developers to build, test and deploy voice bots quickly',
          category: 'Voice AI Platform',
          website: 'https://vapi.ai',
          githubUrl: 'https://github.com/VapiAI/vapi',
          trendingScore: 91,
          growthRate: 112.4,
          monthlyVisits: 92000,
          githubStars: 2100,
          sentiment: 86,
          funding: null,
          teamSize: 12,
          useCases: ['Voice assistants', 'Customer service bots', 'Phone automation', 'Voice interfaces'],
          metrics: {
            trafficGrowth: 112.4,
            socialMentions: 1450,
            githubActivity: 89,
            reviewScore: 86,
            recentFunding: false,
            partnerships: true,
            mediaCoverage: 70
          }
        },
        {
          name: 'Lindy.ai',
          description: 'No-code platform for creating custom AI agents that automate business workflows and tasks',
          category: 'AI Agents/Automation',
          website: 'https://lindy.ai',
          githubUrl: null,
          trendingScore: 89,
          growthRate: 78.9,
          monthlyVisits: 89000,
          sentiment: 82,
          funding: '$3.5M',
          teamSize: 15,
          useCases: ['Email management', 'Scheduling', 'Data entry', 'Customer support'],
          metrics: {
            trafficGrowth: 78.9,
            socialMentions: 2800,
            githubActivity: 0,
            reviewScore: 82,
            recentFunding: true,
            partnerships: false,
            mediaCoverage: 75
          }
        },
        {
          name: 'VectorShift',
          description: 'Enterprise-grade AI automation platform for building custom AI workflows and applications',
          category: 'AI Workflow Builder',
          website: 'https://vectorshift.ai',
          githubUrl: null,
          trendingScore: 86,
          growthRate: 89.3,
          monthlyVisits: 67000,
          sentiment: 84,
          funding: null,
          teamSize: 20,
          useCases: ['Document analysis', 'Data processing', 'Custom AI apps', 'Enterprise automation'],
          metrics: {
            trafficGrowth: 89.3,
            socialMentions: 3200,
            githubActivity: 0,
            reviewScore: 84,
            recentFunding: false,
            partnerships: true,
            mediaCoverage: 65
          }
        }
      ];

      let toolsAdded = 0;
      for (const toolData of defaultTools) {
        const existing = await db
          .select()
          .from(trendingTools)
          .where(eq(trendingTools.website, toolData.website))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(trendingTools).values(toolData);
          toolsAdded++;
        }
      }

      // Initialize default categories
      const defaultCategories = [
        { name: 'AI Workflow Automation', description: 'Tools for automating business processes with AI', color: '#8B5CF6' },
        { name: 'Code Editor/Developer Tools', description: 'AI-powered development environments and coding tools', color: '#3B82F6' },
        { name: 'Custom AI Agent Builder', description: 'Platforms for building custom AI agents and workflows', color: '#10B981' },
        { name: 'Voice AI Platform', description: 'Voice-enabled AI tools and platforms', color: '#F59E0B' },
        { name: 'AI Agents/Automation', description: 'Autonomous AI agents for task automation', color: '#EF4444' },
        { name: 'AI Workflow Builder', description: 'Visual workflow builders with AI capabilities', color: '#06B6D4' },
        { name: 'Enterprise Automation', description: 'Enterprise-grade AI automation solutions', color: '#84CC16' }
      ];

      for (const categoryData of defaultCategories) {
        const existing = await db
          .select()
          .from(trendingCategories)
          .where(eq(trendingCategories.name, categoryData.name))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(trendingCategories).values(categoryData);
        }
      }

      return toolsAdded;
    } catch (error) {
      console.error('Failed to initialize default tools:', error);
      return 0;
    }
  }
}

export const trendingAnalyticsService = new TrendingAnalyticsService();