export const palettes = {
  fantasy: {
    light: [
      '#f6efdd',
      '#fffaf0',
      '#163e32',
      '#476254',
      '#165540',
      '#eac26c',
      '#dfd4b9',
    ],
    dark: [
      '#0d211d',
      '#16332c',
      '#ffefd2',
      '#c1d2c7',
      '#194838',
      '#f2c777',
      '#375248',
    ],
  },
  modern: {
    light: [
      '#f1f4fa',
      '#ffffff',
      '#17223a',
      '#505e73',
      '#2346aa',
      '#bed7ff',
      '#dee5ef',
    ],
    dark: [
      '#101522',
      '#1c2436',
      '#f4f7ff',
      '#bcc8da',
      '#253e85',
      '#bbd8ff',
      '#334057',
    ],
  },
} as const;
export const spacing = { small: 8, medium: 16, large: 24, touch: 48 };
export function layoutFor(width: number) {
  if (width >= 1024) return 'sidebar';
  return width >= 700 ? 'rail' : 'bottom';
}

export const actions = {
  edit: { background: '#FFDB69', foreground: '#422C00' },
  danger: { background: '#A61C32', foreground: '#FFFFFF' },
  success: { background: '#07613B', foreground: '#FFFFFF' },
  error: { light: '#A4132D', dark: '#FF9FA9' },
};
