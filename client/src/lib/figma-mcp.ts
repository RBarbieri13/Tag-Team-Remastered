/**
 * Figma MCP Integration Utilities
 * Handles communication with the Figma Dev Mode MCP server
 */

interface MCPConnection {
  url: string;
  connected: boolean;
  lastSync: Date | null;
}

interface FigmaComponent {
  id: string;
  name: string;
  type: string;
  props: Record<string, any>;
  styles: Record<string, any>;
  lastModified: Date;
}

interface DesignToken {
  name: string;
  value: string | number;
  type: 'color' | 'typography' | 'spacing' | 'shadow' | 'border';
  category: string;
}

class FigmaMCP {
  private connection: MCPConnection = {
    url: 'http://127.0.0.1:3845/sse',
    connected: false,
    lastSync: null
  };

  private eventSource: EventSource | null = null;

  /**
   * Initialize connection to Figma MCP server
   */
  async connect(): Promise<boolean> {
    try {
      this.eventSource = new EventSource(this.connection.url);
      
      this.eventSource.onopen = () => {
        this.connection.connected = true;
        console.log('✅ Connected to Figma MCP server');
      };

      this.eventSource.onerror = (error) => {
        this.connection.connected = false;
        console.error('❌ Figma MCP connection error:', error);
      };

      this.eventSource.onmessage = (event) => {
        this.handleMCPMessage(event);
      };

      return true;
    } catch (error) {
      console.error('Failed to connect to Figma MCP server:', error);
      return false;
    }
  }

  /**
   * Handle incoming messages from MCP server
   */
  private handleMCPMessage(event: MessageEvent) {
    try {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'component_update':
          this.handleComponentUpdate(data.payload);
          break;
        case 'token_update':
          this.handleTokenUpdate(data.payload);
          break;
        case 'asset_update':
          this.handleAssetUpdate(data.payload);
          break;
        default:
          console.log('Unknown MCP message type:', data.type);
      }
    } catch (error) {
      console.error('Error parsing MCP message:', error);
    }
  }

  /**
   * Handle component updates from Figma
   */
  private async handleComponentUpdate(component: FigmaComponent) {
    console.log('🔄 Component update received:', component.name);
    
    // Here we would generate/update React components
    // This is a placeholder for the actual implementation
    const componentCode = this.generateReactComponent(component);
    
    // Save to figma components directory
    await this.saveComponent(component.name, componentCode);
  }

  /**
   * Handle design token updates
   */
  private async handleTokenUpdate(tokens: DesignToken[]) {
    console.log('🎨 Design tokens updated:', tokens.length);
    
    // Group tokens by type
    const tokensByType = tokens.reduce((acc, token) => {
      if (!acc[token.type]) {
        acc[token.type] = [];
      }
      acc[token.type].push(token);
      return acc;
    }, {} as Record<string, DesignToken[]>);

    // Save token files
    for (const [type, typeTokens] of Object.entries(tokensByType)) {
      await this.saveTokens(type, typeTokens);
    }
  }

  /**
   * Handle asset updates
   */
  private async handleAssetUpdate(assets: any[]) {
    console.log('📁 Assets updated:', assets.length);
    // Implementation for asset handling
  }

  /**
   * Generate React component code from Figma component
   */
  private generateReactComponent(component: FigmaComponent): string {
    return `import React from 'react';
import { cn } from '@/lib/utils';

interface ${component.name}Props {
  className?: string;
  ${Object.keys(component.props).map(prop => `${prop}?: any;`).join('\n  ')}
}

export function ${component.name}({ className, ...props }: ${component.name}Props) {
  return (
    <div className={cn("${component.styles.className || ''}", className)}>
      {/* Component implementation */}
    </div>
  );
}
`;
  }

  /**
   * Save component to file system
   */
  private async saveComponent(name: string, code: string): Promise<void> {
    // In a real implementation, this would write to the file system
    console.log(`💾 Saving component: ${name}`);
  }

  /**
   * Save design tokens to file system
   */
  private async saveTokens(type: string, tokens: DesignToken[]): Promise<void> {
    const tokenCode = this.generateTokensCode(tokens);
    console.log(`💾 Saving ${type} tokens:`, tokens.length);
  }

  /**
   * Generate TypeScript code for design tokens
   */
  private generateTokensCode(tokens: DesignToken[]): string {
    const tokenObject = tokens.reduce((acc, token) => {
      acc[token.name] = token.value;
      return acc;
    }, {} as Record<string, any>);

    return `export const tokens = ${JSON.stringify(tokenObject, null, 2)};`;
  }

  /**
   * Check connection status
   */
  isConnected(): boolean {
    return this.connection.connected;
  }

  /**
   * Get last sync time
   */
  getLastSync(): Date | null {
    return this.connection.lastSync;
  }

  /**
   * Disconnect from MCP server
   */
  disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.connection.connected = false;
  }
}

// Export singleton instance
export const figmaMCP = new FigmaMCP();

// Auto-connect when in development mode
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  figmaMCP.connect();
}