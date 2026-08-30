import fs from 'node:fs';
import path from 'node:path';

describe('Reanimated postinstall patch', () => {
  it('injects real line breaks into the Ruby source', () => {
    const patchScript = fs.readFileSync(
      path.resolve(__dirname, '../scripts/patch-reanimated-version-check.js'),
      'utf8',
    );

    expect(patchScript).not.toContain('\\\\n"');
  });
});
