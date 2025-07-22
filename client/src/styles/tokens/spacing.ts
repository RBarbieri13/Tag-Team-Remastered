/**
 * Spacing Design Tokens
 * Extracted from Figma via MCP integration
 */

export const spacing = {
  // Base spacing units (px)
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '24px',
  '2xl': '32px',
  '3xl': '48px',
  '4xl': '64px',
  '5xl': '96px',

  // Component-specific spacing
  component: {
    padding: {
      xs: '8px',
      sm: '12px',
      md: '16px',
      lg: '24px',
      xl: '32px'
    },
    margin: {
      xs: '4px',
      sm: '8px',
      md: '16px',
      lg: '24px',
      xl: '32px'
    },
    gap: {
      xs: '4px',
      sm: '8px',
      md: '12px',
      lg: '16px',
      xl: '24px'
    }
  },

  // Layout spacing
  layout: {
    sidebarWidth: '312px',
    containerPadding: '24px',
    sectionSpacing: '48px',
    headerHeight: '64px',
    footerHeight: '96px'
  }
} as const;

export type SpacingTokens = typeof spacing;