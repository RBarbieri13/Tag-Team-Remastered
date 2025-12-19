import OpenAI from "openai";
import { contentParsingService, ParsedContent } from './contentParsingService';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface MindMapNode {
  id: string;
  label: string;
  description: string;
  level: number;
  parentId?: string;
  children: string[];
  position?: { x: number; y: number };
}

export interface MindMapEdge {
  id: string;
  source: string;
  target: string;
  type: 'hierarchy' | 'relation';
}

export interface KnowledgeMap {
  nodes: MindMapNode[];
  edges: MindMapEdge[];
  metadata: {
    title: string;
    summary: string;
    totalNodes: number;
    maxDepth: number;
    contentType: string;
    source: string;
  };
}

export interface OutlineNode {
  id: string;
  title: string;
  description: string;
  level: number;
  children: OutlineNode[];
}

export class KnowledgeMappingService {

  /**
   * Generate knowledge map from content source
   */
  async generateKnowledgeMap(source: string, contentType?: string): Promise<KnowledgeMap> {
    // Parse content first
    const parsedContent = await contentParsingService.parseContent(source, contentType);
    
    // Generate outline using AI
    const outline = await this.generateOutline(parsedContent);
    
    // Convert outline to mind map structure
    const knowledgeMap = this.convertOutlineToMindMap(outline, parsedContent);
    
    return knowledgeMap;
  }

  /**
   * Generate hierarchical outline using GPT-4
   */
  async generateOutline(content: ParsedContent): Promise<OutlineNode[]> {
    try {
      // Handle long content by chunking if necessary
      const chunks = this.chunkContent(content.text, 8000); // Leave room for prompt
      
      if (chunks.length === 1) {
        return await this.generateOutlineFromText(content.text, content.metadata.title || '');
      } else {
        return await this.generateOutlineFromChunks(chunks, content.metadata.title || '');
      }
    } catch (error) {
      throw new Error(`Failed to generate outline: ${(error as Error).message}`);
    }
  }

  /**
   * Generate outline from single text
   */
  private async generateOutlineFromText(text: string, title: string): Promise<OutlineNode[]> {
    const prompt = `You are an expert content analyzer. Read the following content and create a comprehensive hierarchical outline of the key ideas.

Requirements:
1. Create a tree structure with main topics and subtopics (max 4 levels deep)
2. Each node should have a concise title (5-8 words) and a descriptive explanation (1-2 sentences)
3. Focus on the most important concepts, relationships, and insights
4. Return the outline as a JSON array following this exact structure:

[
  {
    "id": "1",
    "title": "Main Topic Title",
    "description": "Brief explanation of this main topic and its significance.",
    "level": 1,
    "children": [
      {
        "id": "1.1",
        "title": "Subtopic Title",
        "description": "Explanation of this subtopic and how it relates to the main topic.",
        "level": 2,
        "children": []
      }
    ]
  }
]

Content Title: ${title}

Content:
${text}

Return only the JSON array, no additional text:`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "You are a knowledge mapping expert. Analyze content and create structured hierarchical outlines in JSON format."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 4000
    });

    const result = JSON.parse(response.choices[0].message.content);
    return Array.isArray(result) ? result : result.outline || [];
  }

  /**
   * Generate outline from multiple chunks using map-reduce approach
   */
  private async generateOutlineFromChunks(chunks: string[], title: string): Promise<OutlineNode[]> {
    // First, generate outline for each chunk
    const chunkOutlines: OutlineNode[][] = [];
    
    for (let i = 0; i < chunks.length; i++) {
      const chunkTitle = `${title} - Part ${i + 1}`;
      const outline = await this.generateOutlineFromText(chunks[i], chunkTitle);
      chunkOutlines.push(outline);
    }

    // Then combine all chunk outlines into a master outline
    return await this.combineOutlines(chunkOutlines, title);
  }

  /**
   * Combine multiple outlines into a master outline
   */
  private async combineOutlines(outlines: OutlineNode[][], title: string): Promise<OutlineNode[]> {
    const combinedText = outlines
      .map((outline, index) => {
        return `Section ${index + 1}:\n${this.outlineToText(outline)}`;
      })
      .join('\n\n');

    const prompt = `You are combining multiple section outlines into a master hierarchical outline. 

Task: Analyze these section outlines and create a unified, coherent outline that:
1. Identifies common themes across sections
2. Organizes content logically from general to specific
3. Eliminates redundancy while preserving important details
4. Creates a clear hierarchy (max 4 levels)

Return the combined outline in the same JSON format as before.

Document Title: ${title}

Section Outlines:
${combinedText}

Return only the JSON array:`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a knowledge synthesis expert. Combine multiple outlines into coherent hierarchical structures."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 4000
    });

    const result = JSON.parse(response.choices[0].message.content);
    return Array.isArray(result) ? result : result.outline || [];
  }

  /**
   * Convert outline structure to mind map nodes and edges
   */
  private convertOutlineToMindMap(outline: OutlineNode[], content: ParsedContent): KnowledgeMap {
    const nodes: MindMapNode[] = [];
    const edges: MindMapEdge[] = [];
    let nodeCounter = 0;

    // Create root node for the document
    const rootNode: MindMapNode = {
      id: 'root',
      label: content.metadata.title || 'Document',
      description: this.generateDocumentSummary(content),
      level: 0,
      children: [],
      position: { x: 0, y: 0 }
    };
    nodes.push(rootNode);

    // Recursively process outline nodes
    const processNode = (outlineNode: OutlineNode, parentId: string, level: number) => {
      nodeCounter++;
      const nodeId = `node-${nodeCounter}`;
      
      const mindMapNode: MindMapNode = {
        id: nodeId,
        label: outlineNode.title,
        description: outlineNode.description,
        level: level,
        parentId: parentId,
        children: []
      };

      nodes.push(mindMapNode);

      // Add edge from parent to this node
      edges.push({
        id: `edge-${parentId}-${nodeId}`,
        source: parentId,
        target: nodeId,
        type: 'hierarchy'
      });

      // Update parent's children
      const parent = nodes.find(n => n.id === parentId);
      if (parent) {
        parent.children.push(nodeId);
      }

      // Process children
      if (outlineNode.children && outlineNode.children.length > 0) {
        outlineNode.children.forEach(child => {
          processNode(child, nodeId, level + 1);
        });
      }
    };

    // Process all top-level outline nodes
    outline.forEach(node => {
      processNode(node, 'root', 1);
    });

    // Calculate positions for nodes using a simple tree layout
    this.calculateNodePositions(nodes, edges);

    // Calculate metadata
    const maxDepth = Math.max(...nodes.map(n => n.level));
    const summary = this.generateMapSummary(nodes);

    return {
      nodes,
      edges,
      metadata: {
        title: content.metadata.title || 'Knowledge Map',
        summary,
        totalNodes: nodes.length,
        maxDepth,
        contentType: content.metadata.contentType,
        source: content.metadata.source
      }
    };
  }

  /**
   * Calculate positions for mind map nodes using hierarchical layout
   */
  private calculateNodePositions(nodes: MindMapNode[], edges: MindMapEdge[]) {
    const levelNodes: { [level: number]: MindMapNode[] } = {};
    
    // Group nodes by level
    nodes.forEach(node => {
      if (!levelNodes[node.level]) {
        levelNodes[node.level] = [];
      }
      levelNodes[node.level].push(node);
    });

    const levelHeight = 150;
    const nodeWidth = 200;

    // Position nodes level by level
    Object.keys(levelNodes).forEach(levelStr => {
      const level = parseInt(levelStr);
      const levelNodeList = levelNodes[level];
      const totalWidth = levelNodeList.length * nodeWidth;
      const startX = -totalWidth / 2;

      levelNodeList.forEach((node, index) => {
        node.position = {
          x: startX + (index * nodeWidth) + (nodeWidth / 2),
          y: level * levelHeight
        };
      });
    });
  }

  /**
   * Generate document summary
   */
  private generateDocumentSummary(content: ParsedContent): string {
    const { wordCount, contentType } = content.metadata;
    return `${contentType.toUpperCase()} document with ${wordCount} words. Contains structured knowledge ready for exploration.`;
  }

  /**
   * Generate mind map summary
   */
  private generateMapSummary(nodes: MindMapNode[]): string {
    const mainTopics = nodes.filter(n => n.level === 1).length;
    const totalConcepts = nodes.length - 1; // Exclude root
    return `Knowledge map with ${mainTopics} main topics and ${totalConcepts} total concepts organized hierarchically.`;
  }

  /**
   * Convert outline to plain text for processing
   */
  private outlineToText(outline: OutlineNode[]): string {
    const convertNode = (node: OutlineNode, indent: string = ''): string => {
      let text = `${indent}• ${node.title}: ${node.description}\n`;
      node.children.forEach(child => {
        text += convertNode(child, indent + '  ');
      });
      return text;
    };

    return outline.map(node => convertNode(node)).join('');
  }

  /**
   * Chunk content for processing large texts
   */
  private chunkContent(text: string, maxChunkSize: number): string[] {
    if (text.length <= maxChunkSize) {
      return [text];
    }

    const chunks: string[] = [];
    const paragraphs = text.split('\n\n');
    let currentChunk = '';

    for (const paragraph of paragraphs) {
      if (currentChunk.length + paragraph.length > maxChunkSize) {
        if (currentChunk) {
          chunks.push(currentChunk.trim());
          currentChunk = '';
        }
        
        // If single paragraph is too long, split by sentences
        if (paragraph.length > maxChunkSize) {
          const sentences = paragraph.split('. ');
          for (const sentence of sentences) {
            if (currentChunk.length + sentence.length > maxChunkSize) {
              if (currentChunk) {
                chunks.push(currentChunk.trim());
                currentChunk = '';
              }
            }
            currentChunk += sentence + '. ';
          }
        } else {
          currentChunk = paragraph;
        }
      } else {
        currentChunk += '\n\n' + paragraph;
      }
    }

    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }

  /**
   * Generate semantic clusters from multiple knowledge items
   */
  async generateSemanticClusters(items: any[]): Promise<any> {
    // This would use the existing embedding vectors to cluster related items
    // Implementation would involve vector similarity computation and clustering algorithms
    // For now, return a placeholder structure
    return {
      clusters: [],
      relationships: [],
      globalMap: null
    };
  }
}

export const knowledgeMappingService = new KnowledgeMappingService();