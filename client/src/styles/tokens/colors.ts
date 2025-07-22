/**
 * Color Design Tokens
 * Extracted from Figma via MCP integration
 */

export const colors = {
  // Primary Colors
  primary: {
    main: '#487FFF',
    light: '#E4F1FF',
    dark: '#2563EB',
    contrast: '#FFFFFF'
  },

  // Text Colors
  text: {
    primary: '#111827',
    secondary: '#4B5563',
    tertiary: '#9CA3AF',
    white: '#FFFFFF'
  },

  // Background Colors
  background: {
    primary: '#F5F6FA',
    secondary: '#FFFFFF',
    tertiary: '#F5F7FA'
  },

  // Border Colors
  border: {
    primary: '#EBECEF',
    secondary: '#D1D5DB',
    accent: '#487FFF'
  },

  // Neutral Colors
  neutral: {
    100: '#F5F7FA',
    200: '#EBECEF',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827'
  },

  // Status Colors
  status: {
    success: '#45B369',
    successLight: 'rgba(69, 179, 105, 0.15)',
    warning: '#FF9F29',
    warningLight: 'rgba(255, 159, 41, 0.15)',
    error: '#EF4A00',
    errorLight: 'rgba(239, 74, 0, 0.15)',
    info: '#487FFF',
    infoLight: 'rgba(72, 127, 255, 0.15)'
  }
} as const;

export type ColorTokens = typeof colors;