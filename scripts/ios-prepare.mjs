// Applies the app's iOS customisations after `npx cap add ios` (ios/ is generated, not committed).
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), app = join(root, 'ios/App/App');
if (!existsSync(app)) { console.error('ios/App/App not found. Run: npx cap add ios'); process.exit(1); }

const iconSet = join(app, 'Assets.xcassets/AppIcon.appiconset'), cj = join(iconSet, 'Contents.json');
copyFileSync(join(root, 'assets/ios/AppIcon-1024.png'), join(iconSet, 'AppIcon-1024.png'));
writeFileSync(cj, JSON.stringify({ images: [{ filename: 'AppIcon-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }], info: { author: 'xcode', version: 1 } }, null, 2));
const splash = join(app, 'Assets.xcassets/Splash.imageset');
if (existsSync(splash)) for (const f of readdirSync(splash).filter((x) => x.endsWith('.png'))) copyFileSync(join(root, 'assets/ios/splash-2732.png'), join(splash, f));

const file = join(app, 'Info.plist');
let plist = readFileSync(file, 'utf8');
const set = (key, xml) => {
  const re = new RegExp(`<key>${key}</key>\\s*(<(true|false)/>|<string>[^<]*</string>|<array>[\\s\\S]*?</array>)`);
  const entry = `<key>${key}</key>\n\t${xml}`;
  plist = re.test(plist) ? plist.replace(re, entry) : plist.replace('<dict>', `<dict>\n\t${entry}`);
};
const arr = (a) => `<array>${a.map((x) => `<string>${x}</string>`).join('')}</array>`;
const why = '<string>نستخدم موقعك داخل جهازك فقط لحساب مسافة المشي والجري أثناء التسجيل.</string>';
set('CFBundleDisplayName', '<string>Race Coach</string>');
set('CFBundleDevelopmentRegion', '<string>ar</string>');
set('CFBundleLocalizations', arr(['ar', 'en']));
set('ITSAppUsesNonExemptEncryption', '<false/>');
set('NSLocationWhenInUseUsageDescription', why);
set('NSLocationAlwaysAndWhenInUseUsageDescription', why);
set('UIBackgroundModes', arr(['location']));
set('UISupportedInterfaceOrientations', arr(['UIInterfaceOrientationPortrait']));
writeFileSync(file, plist);
console.log('iOS project prepared');
