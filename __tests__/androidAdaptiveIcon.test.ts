import fs from 'node:fs';
import path from 'node:path';

const resourceRoot = path.resolve(__dirname, '../android/app/src/main/res');

function readResource(...parts: string[]) {
  return fs.readFileSync(path.join(resourceRoot, ...parts), 'utf8');
}

function readPngSize(...parts: string[]) {
  const image = fs.readFileSync(path.join(resourceRoot, ...parts));

  expect(image.subarray(1, 4).toString('ascii')).toBe('PNG');

  return {
    width: image.readUInt32BE(16),
    height: image.readUInt32BE(20),
    colorType: image.readUInt8(25),
  };
}

describe('Android launcher icon resources', () => {
  it.each(['ic_launcher.xml', 'ic_launcher_round.xml'])(
    'defines %s as an adaptive icon on Android 8+',
    fileName => {
      const definition = readResource('mipmap-anydpi-v26', fileName);

      expect(definition).toContain('<adaptive-icon');
      expect(definition).toContain('android:drawable="@color/ic_launcher_background"');
      expect(definition).toContain('android:drawable="@mipmap/ic_launcher_foreground"');
    },
  );

  it('uses an opaque branded background instead of the launcher fallback', () => {
    const colors = readResource('values', 'colors.xml');
    const match = colors.match(
      /<color name="ic_launcher_background">(#[0-9a-f]{6,8})<\/color>/i,
    );

    expect(match).not.toBeNull();
    expect(match?.[1].toLowerCase()).not.toMatch(/^#(?:ff)?f{6}$/);
  });

  it.each([
    ['mdpi', 108],
    ['hdpi', 162],
    ['xhdpi', 216],
    ['xxhdpi', 324],
    ['xxxhdpi', 432],
  ])('provides a transparent %s foreground layer at the adaptive-icon size', (density, size) => {
    const foreground = readPngSize(
      `mipmap-${density}`,
      'ic_launcher_foreground.png',
    );

    expect(foreground).toEqual({
      width: size,
      height: size,
      colorType: 6,
    });
  });
});
