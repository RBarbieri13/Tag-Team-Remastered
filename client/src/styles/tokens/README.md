# Design Tokens

This directory contains design tokens extracted from Figma through the MCP integration.

## Token Structure

Design tokens are organized by category:
- `colors.ts` - Color palette and semantic colors
- `typography.ts` - Font sizes, weights, and line heights  
- `spacing.ts` - Padding, margin, and layout spacing values
- `shadows.ts` - Box shadow definitions
- `borders.ts` - Border radius, width, and style values

## Usage

```typescript
import { colors, typography, spacing } from '@/styles/tokens';

const StyledComponent = styled.div`
  color: ${colors.primary.main};
  font-size: ${typography.body.large.fontSize};
  padding: ${spacing.medium};
`;
```

## Synchronization

Tokens are automatically synchronized from Figma when design changes are published.