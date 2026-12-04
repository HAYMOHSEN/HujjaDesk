# HujjaDesk release handover

**PREPARATION COMPLETE — SUBMISSION BLOCKED**

HujjaDesk 1.0.0 is an English and Arabic desktop rehearsal app. The x64 MSIX is in Package. The application, both language listings, screenshots and local verification evidence are here. The supplied identity is confirmed. Clean Windows 11 testing verified installation, a bundled sample and uninstall. At the first sign-in of a newly installed Windows guest, the optimized build reached the usable welcome screen on the first request in 76.6 seconds, compared with 130.8 seconds on the earlier build. In two matched clean-VM runs, the optimized MSIX opened on the first attempt. The median responding-window time fell from 46.5 to 39.0 seconds. The welcome control took 49.3 seconds before and 48.8 seconds after. The optimized build passed local WACK validation with one optional blocked-executable finding. See the [readiness report](QA.md) for the launch timings and remaining acceptance checks. The owner is handling privacy-policy hosting.

## Files

| Path | Use |
| --- | --- |
| Package/HujjaDesk_1.0.0.0_x64.msix | Unsigned Store candidate, version 1.0.0.0 |
| Local-test/HujjaDesk-Windows-x64.zip | Extract the whole ZIP to a writable folder and run HujjaDesk.exe for a portable smoke test |
| HujjaDesk-source.zip | Updated source, lockfile, notices, sample files, regression tests and build scripts |
| Store/en, Store/ar | Listing fields and captions for each language |
| Store/Screenshots | Ten genuine Windows captures per language |
| Store/Promotional, Store/ManifestAssets | Optional Store artwork and package tiles |
| Store/privacy.html, Store/Notices | Bilingual policy draft and redistribution notices |
| Store/partner-center-properties.md | Support, category, identity and owner inputs |
| Evidence | Build, test, manifest and packaging evidence |
| QA.md, SHA256SUMS.txt | Results, unresolved checks and deliverable hashes |

## Reproduce the build

Extract the source archive to an empty directory. From Source on Windows x64, use PowerShell, Node 24.21.0, npm 11.19.0 and the Windows SDK 10.0.26100.0 x64 tools. The first build needs access to npm and the Electron tooling downloads. The lockfile pins Electron 45.5.0 and electron-builder 26.18.0. Run:

~~~powershell
.\scripts\build-windows.ps1
~~~

The script runs dependency installation, unit and malformed-input tests, then builds dist/win-unpacked and dist/HujjaDesk_1.0.0.0_x64.msix. To test the resulting payload from Source, choose a fresh output directory:

~~~powershell
$kit = "${env:ProgramFiles(x86)}\Windows Kits\10\bin\10.0.26100.0\x64"
& "$kit\makeappx.exe" unpack /p dist/HujjaDesk_1.0.0.0_x64.msix /d dist/verification
node test/e2e/e2e.mjs dist/verification/app/HujjaDesk.exe
node test/e2e/scaling.mjs dist/verification/app/HujjaDesk.exe
node test/e2e/recovery.mjs dist/verification/app/HujjaDesk.exe
~~~

To regenerate the screenshots, install python-pptx and python-docx in a Python environment, run the following from Source and examine the images at full size.

~~~powershell
python test/fixtures/make_demo.py dist/demo
node test/e2e/screenshots.mjs dist/verification/app/HujjaDesk.exe dist/demo dist/screenshots/en en
node test/e2e/screenshots.mjs dist/verification/app/HujjaDesk.exe dist/demo dist/screenshots/ar ar
~~~

## Installed-package acceptance

Use a disposable x64 Windows machine or VM snapshot. Put the original MSIX aside. For normal sideloading, sign a copy with SHA-256 and a code-signing certificate whose subject exactly matches CN=73B709AB-BF94-4318-AE43-BAAA136F59D9. Trust only its public certificate in the test machine’s Trusted People store. Keep the private key on the test machine. The Store signs the distributed package. A local testing certificate is unnecessary for the unsigned upload candidate.

Install the signed test copy with Add-AppxPackage. Under a normal user, launch from Start, open each sample, edit an answer, re-check a changed file, restart, reopen history and export PDF and HTML. Exercise offline, keyboard-only and Narrator workflows, native file dialogs and Windows contrast themes. Disable history, restart, and check the data folder shown in Settings. Uninstall through Windows Settings, then inspect the recorded data location and the exported reports. If an earlier shipped package exists, install it first and check settings and saved reviews after an upgrade. Repeat on the declared Windows 10 minimum or adjust the supported range and retest.

In an elevated interactive Windows test session, run the Windows App Certification Kit against the test-signed package and keep the XML report. Use a fresh VM so resetting the kit cannot affect someone else's test.

~~~powershell
$wack = "${env:ProgramFiles(x86)}\Windows Kits\10\App Certification Kit\appcert.exe"
& $wack reset
& $wack test -appxpackagepath C:\Test\HujjaDesk-test-signed.msix -reportoutputpath C:\Test\HujjaDesk-WACK.xml
~~~

## Manual Partner Center submission

1. Approve the bilingual privacy draft and serve it at the app’s configured privacy address. Open the link from Settings and verify the public page shows the HujjaDesk policy. That URL returned HTTP 404 during this review.
2. Complete the clean-machine acceptance steps and retain the local WACK evidence. Check the package digest in SHA256SUMS.txt and confirm 1.0.0.0 remains eligible for this product.
3. In your HujjaDesk product, use the MSIX submission route and select the file in Package for the Packages section. Keep your chosen pricing, trial, markets and publishing schedule.
4. In Store listings, use the description, optional feature lines, search terms and release notes in Store/en and Store/ar. Add the matching PNGs and captions in numeric order. The 300×300 tile is optional listing artwork. The package carries the manifest icons.
5. In Properties, enter the approved privacy URL and the owner-confirmed support email haymohsen@gmail.com. Review accessibility and age-rating answers. Paste the restricted-capability explanation and reviewer walkthrough from Store into their respective fields. Review and submit when you choose.

Microsoft references: [MSIX packages](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/upload-app-packages), [listing fields](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/add-and-edit-store-listing-info), [screenshots](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/screenshots-and-images), [local WACK validation](https://learn.microsoft.com/en-us/windows/uwp/debug-test-perf/windows-app-certification-kit).
