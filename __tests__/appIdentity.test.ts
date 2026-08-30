import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
const read = (relativePath: string): string =>
  fs.readFileSync(path.join(root, relativePath), 'utf8');

describe('Ужиматор app identity', () => {
  it('uses the branded display name and a safe runtime component name', () => {
    expect(JSON.parse(read('app.json'))).toEqual({
      name: 'Uzhimator',
      displayName: 'Ужиматор',
    });
    expect(JSON.parse(read('src/locales/en-US/common.json')).appName).toBe(
      'Ужиматор',
    );
    expect(JSON.parse(read('src/locales/ru/common.json')).appName).toBe(
      'Ужиматор',
    );
  });

  it('uses the new Android identity throughout the native shell', () => {
    expect(read('android/settings.gradle')).toContain(
      "rootProject.name = 'Uzhimator'",
    );
    expect(read('android/app/build.gradle')).toContain(
      'namespace "com.uzhimator"',
    );
    expect(read('android/app/build.gradle')).toContain(
      'applicationId "com.uzhimator"',
    );
    expect(read('android/app/src/main/res/values/strings.xml')).toContain(
      '<string name="app_name">Ужиматор</string>',
    );
    expect(
      read('android/app/src/main/java/com/uzhimator/MainActivity.kt'),
    ).toContain('getMainComponentName(): String = "Uzhimator"');
  });

  it('uses the new iOS target, project, and display name', () => {
    expect(fs.existsSync(path.join(root, 'ios/Uzhimator.xcodeproj'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'ios/Uzhimator'))).toBe(true);
    expect(read('ios/Podfile')).toContain("target 'Uzhimator' do");
    expect(read('ios/Uzhimator/AppDelegate.swift')).toContain(
      'withModuleName: "Uzhimator"',
    );
    expect(read('ios/Uzhimator/Info.plist')).toContain(
      '<string>Ужиматор</string>',
    );
    expect(read('ios/Uzhimator.xcodeproj/project.pbxproj')).toContain(
      'PRODUCT_BUNDLE_IDENTIFIER = com.uzhimator;',
    );
  });
});
