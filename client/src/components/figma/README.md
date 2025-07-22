# Figma Integration Components

This directory contains components generated or synchronized from Figma Dev Mode through the MCP integration.

## Features

- **Component Sync**: Automatically sync Figma components to React components
- **Design Tokens**: Extract and apply design tokens from Figma
- **Asset Extraction**: Import assets directly from Figma designs
- **Code Generation**: Generate React code from Figma components

## Usage

Components in this directory are automatically maintained through the Figma Dev Mode MCP server.

## Generated Components

Components generated from Figma will appear here with the following structure:
- `{ComponentName}.tsx` - Main React component
- `{ComponentName}.types.ts` - TypeScript interfaces
- `{ComponentName}.stories.tsx` - Storybook stories (if enabled)

## Integration Status

The Figma Dev Mode MCP server should be running on `http://127.0.0.1:3845/sse` for real-time synchronization.