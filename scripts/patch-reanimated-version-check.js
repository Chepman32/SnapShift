/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');

const targetPath = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-reanimated',
  'scripts',
  'reanimated_utils.rb',
);

if (!fs.existsSync(targetPath)) {
  console.log('[SnapShift] Reanimated patch skipped (file not found).');
  process.exit(0);
}

const source = fs.readFileSync(targetPath, 'utf8');
const marker = "ENV['REANIMATED_SKIP_VERSION_CHECK'] == '1'";

if (source.includes(marker)) {
  console.log('[SnapShift] Reanimated version-check patch already applied.');
  process.exit(0);
}

const pattern = /def assert_minimal_react_native_version\(config\)\n/;

if (!pattern.test(source)) {
  console.error('[SnapShift] Unable to patch Reanimated: function signature not found.');
  process.exit(1);
}

const injection =
  "def assert_minimal_react_native_version(config)\\n" +
  "  if ENV['REANIMATED_SKIP_VERSION_CHECK'] == '1'\\n" +
  "    Pod::UI.puts('[Reanimated] Skipping React Native version compatibility check because REANIMATED_SKIP_VERSION_CHECK=1.')\\n" +
  "    return\\n" +
  "  end\\n\\n";

const patched = source.replace(pattern, injection);
fs.writeFileSync(targetPath, patched, 'utf8');
console.log('[SnapShift] Reanimated version-check patch applied.');
