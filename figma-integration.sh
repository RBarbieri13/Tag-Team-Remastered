#!/bin/bash

# Figma MCP Integration Helper Script
# This script provides commands for managing Figma Dev Mode MCP integration

case "$1" in
  check)
    echo "🔍 Checking Figma MCP server status..."
    node scripts/figma-mcp-check.js
    ;;
  connect)
    echo "🔗 Connecting to Figma MCP server..."
    node scripts/figma-mcp-check.js && echo "✅ Ready for Figma integration"
    ;;
  status)
    echo "📊 Figma MCP Integration Status:"
    echo "   Server URL: http://127.0.0.1:3845/sse"
    echo "   Configuration: .vscode/settings.json"
    echo "   Components Directory: client/src/components/figma/"
    echo "   Design Tokens: client/src/styles/tokens/"
    echo "   Assets Directory: client/src/assets/figma/"
    ;;
  help|*)
    echo "Figma MCP Integration Commands:"
    echo "  ./figma-integration.sh check    - Check if MCP server is running"
    echo "  ./figma-integration.sh connect  - Test connection to MCP server"
    echo "  ./figma-integration.sh status   - Show integration status"
    echo "  ./figma-integration.sh help     - Show this help message"
    ;;
esac