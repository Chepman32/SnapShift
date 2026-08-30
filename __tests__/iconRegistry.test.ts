import glyphMap from 'react-native-vector-icons/glyphmaps/Feather.json';
import { icons } from '../src/utils/icons';

describe('icon registry', () => {
  it('contains only glyphs shipped by Feather', () => {
    Object.values(icons).forEach(name => {
      expect(glyphMap).toHaveProperty(name);
    });
  });

  it('uses a supported icon for viewing output files', () => {
    expect(icons.viewResults).toBe('image');
  });
});
