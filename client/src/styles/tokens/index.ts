/**
 * Design Tokens Index
 * Central export for all design tokens from Figma MCP integration
 */

export { colors, type ColorTokens } from './colors';
export { spacing, type SpacingTokens } from './spacing';

// Re-export commonly used token combinations
export const tokens = {
  colors: {
    primary: '#487FFF',
    text: {
      primary: '#111827',
      secondary: '#4B5563'
    },
    background: {
      primary: '#F5F6FA',
      secondary: '#FFFFFF'
    },
    border: {
      primary: '#EBECEF',
      accent: '#487FFF'
    }
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px'
  }
} as const;