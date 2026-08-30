import glyphMap from 'react-native-vector-icons/glyphmaps/Feather.json';

export type FeatherIconName = keyof typeof glyphMap;

export const icons = {
  viewResults: 'image',
  share: 'share-2',
  close: 'x',
  previous: 'chevron-left',
  next: 'chevron-right',
  retry: 'repeat',
  add: 'plus',
  success: 'check-circle',
  warning: 'alert-triangle',
  failure: 'x-circle',
  delete: 'trash-2',
  folder: 'folder',
} as const satisfies Record<string, FeatherIconName>;
