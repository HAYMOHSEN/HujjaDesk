'use strict';
/**
 * Builds the Store package (MSIX) from dist/win-unpacked on any OS:
 *   1. stage  <out>/msix-stage/{AppxManifest.xml, app/…, assets/…}
 *   2. pack   with makemsix (Microsoft's cross-platform MSIX SDK tool)
 * Usage: node scripts/make-msix.js <path-to-makemsix> [outDir]
 * The package is unsigned: Partner Center signs Store packages.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const pkg = require(path.join(ROOT, 'package.json'));
const id = JSON.parse(fs.readFileSync(path.join(ROOT, 'store', 'identity.json'), 'utf8'));
const makemsix = process.argv[2];
const out = path.resolve(process.argv[3] || path.join(ROOT, 'dist'));
const src = path.join(ROOT, 'dist', 'win-unpacked');
if (!makemsix || !fs.existsSync(makemsix)) { console.error('usage: node scripts/make-msix.js <makemsix> [outDir]'); process.exit(2); }
if (!fs.existsSync(path.join(src, `${pkg.productName}.exe`))) { console.error('build dist/win-unpacked first (npm run dist:dir)'); process.exit(2); }

const version = `${pkg.version.split('-')[0]}.0`;
if (!/^\d+\.\d+\.\d+\.0$/.test(version)) throw new Error(`bad version ${version}`);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const manifest = `<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
         xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
         xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
         IgnorableNamespaces="uap rescap">
  <Identity Name="${esc(id.identityName)}" ProcessorArchitecture="x64" Publisher="${esc(id.publisher)}" Version="${version}" />
  <Properties>
    <DisplayName>${esc(id.displayName)}</DisplayName>
    <PublisherDisplayName>${esc(id.publisherDisplayName)}</PublisherDisplayName>
    <Description>${esc(id.description)}</Description>
    <Logo>assets\\StoreLogo.png</Logo>
  </Properties>
  <Resources>
${id.languages.map((l) => `    <Resource Language="${esc(l)}" />`).join('\n')}
  </Resources>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="${esc(id.minVersion)}" MaxVersionTested="${esc(id.maxVersionTested)}" />
  </Dependencies>
  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
  <Applications>
    <Application Id="${esc(id.applicationId)}" Executable="app\\${esc(pkg.productName)}.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="${esc(id.displayName)}" Description="${esc(id.description)}" BackgroundColor="transparent"
                          Square150x150Logo="assets\\Square150x150Logo.png" Square44x44Logo="assets\\Square44x44Logo.png">
        <uap:DefaultTile Wide310x150Logo="assets\\Wide310x150Logo.png" Square310x310Logo="assets\\LargeTile.png" Square71x71Logo="assets\\SmallTile.png" />
      </uap:VisualElements>
    </Application>
  </Applications>
</Package>
`;

const stage = path.join(out, 'msix-stage');
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(path.join(stage, 'assets'), { recursive: true });
fs.cpSync(src, path.join(stage, 'app'), { recursive: true });
fs.cpSync(path.join(ROOT, 'notices'), path.join(stage, 'app', 'resources', 'notices'), { recursive: true });
for (const f of ['StoreLogo.png', 'Square44x44Logo.png', 'SmallTile.png', 'Square150x150Logo.png', 'Wide310x150Logo.png', 'LargeTile.png']) {
  fs.copyFileSync(path.join(ROOT, 'build', 'appx', f), path.join(stage, 'assets', f));
}
fs.writeFileSync(path.join(stage, 'AppxManifest.xml'), manifest, 'utf8');
const name = `${pkg.productName}_${version}_x64.msix`;
const target = path.join(out, name);
fs.rmSync(target, { force: true });
if (path.basename(makemsix).toLowerCase() === 'makeappx.exe') {
  execFileSync(makemsix, ['pack', '/d', stage, '/p', target], { stdio: 'inherit' });
} else {
  execFileSync(makemsix, ['pack', '-d', stage, '-p', target], { stdio: 'inherit', env: { ...process.env, LD_LIBRARY_PATH: path.join(path.dirname(makemsix), '..', 'lib') } });
}
fs.writeFileSync(path.join(out, 'AppxManifest.xml'), manifest, 'utf8');
console.log(`packed ${target} (${(fs.statSync(target).size / 1048576).toFixed(1)} MB)`);
