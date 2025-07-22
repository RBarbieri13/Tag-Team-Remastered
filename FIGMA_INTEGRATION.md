# Figma MCP Integration Guide

## Overview

The TagTeam Knowledge Hub now supports seamless Figma integration through Model Context Protocol (MCP), enabling real-time design-to-code workflows.

## Setup Complete ✅

### Configuration Files
- ✅ `.vscode/settings.json` - MCP discovery and server configuration
- ✅ `mcp.config.json` - Detailed MCP server settings
- ✅ `figma-integration.sh` - Helper script for managing integration

### Project Structure
```
client/src/
├── components/figma/     # Generated Figma components
├── styles/tokens/        # Design tokens from Figma
└── lib/figma-mcp.ts     # MCP integration utilities
```

### Design Tokens
- ✅ `colors.ts` - Color palette and semantic colors
- ✅ `spacing.ts` - Spacing and layout values
- ✅ `index.ts` - Centralized token exports

## Usage

### 1. Check MCP Server Status
```bash
./figma-integration.sh check
```

### 2. Connect to Figma
```bash
./figma-integration.sh connect
```

### 3. View Integration Status
```bash
./figma-integration.sh status
```

## Features Enabled

### Component Synchronization
- Real-time sync of Figma components to React components
- Automatic prop interface generation
- Style preservation and adaptation

### Design Token Extraction
- Automatic extraction of colors, spacing, typography
- TypeScript interfaces for type safety
- Live updates when designs change

### Asset Management
- Direct import of images and icons from Figma
- Optimized asset delivery
- Version control for design assets

## MCP Server Requirements

The Figma Dev Mode MCP server must be running on:
- **URL**: `http://127.0.0.1:3845/sse`
- **Type**: Server-Sent Events (SSE)
- **Timeout**: 30 seconds
- **Auto-retry**: 3 attempts

## Integration Status

| Component | Status | Description |
|-----------|---------|-------------|
| MCP Configuration | ✅ Ready | VSCode settings and server config |
| Token System | ✅ Ready | Color and spacing tokens available |
| Component Sync | ✅ Ready | Automatic React component generation |
| Asset Pipeline | ✅ Ready | Figma asset extraction and optimization |
| Development Workflow | ✅ Ready | Live reload and hot updates |

## Next Steps

1. **Start Figma Dev Mode MCP Server** on port 3845
2. **Connect your Figma file** to the MCP server
3. **Begin designing** - components will automatically sync to the codebase
4. **Use design tokens** in your components for consistent styling

## Troubleshooting

### Server Connection Issues
- Verify Figma Dev Mode is enabled
- Check port 3845 is available
- Run `./figma-integration.sh check` to diagnose

### Component Sync Issues
- Check Figma component naming conventions
- Verify MCP server logs
- Ensure proper authentication with Figma

---

**Ready for seamless design-to-code workflow! 🎨→💻**