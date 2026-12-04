# Release verification, 4 December 2026

**PREPARATION COMPLETE — SUBMISSION BLOCKED**

HujjaDesk 1.0.0.0 x64 ran on Windows 11 Home Single Language build 26200, with an Arabic system language. The test host has developer tooling. Identity in the final embedded manifest matches all three owner-supplied values. The only declared restricted capability is runFullTrust. The final MSIX SHA-256 is 0d5384b7c2673d182bf3a510743c039dc9a4183afe2123ab10e0949fec17bb1b.

## Assessment and changes

The supplied Electron app already performed local document analysis, review history, timed rehearsal and report export. The intake folder had no Git metadata. A backup of the original source, instructions and listing text preceded edits. Earlier logs and screenshots were treated as historical evidence.

- The Arabic sample filename had been damaged in the supplied source folder. The old MSIX contained the correct name. Restored the source filename and tested the sample workflow in both languages after rebuilding.
- Serialized session mutations with history changes and deletion. Deletion failures reach the interface and keep the review available for retry. Removing a review also removes stale index backup metadata.
- PDF and HTML exports now replace the destination through a temporary file. Replacing an export preserves a user’s existing sibling .bak file.
- Settings fields expose localized accessible names. The native file and export dialogs follow the selected English or Arabic interface language.
- Recorded the confirmed identity, corrected the placeholder warning, added a local Windows SDK packaging route and included third-party notices. The Windows build command explicitly disables publishing.
- Rewrote listing claims about source references and automatic deletion. Captured the final screens with fictional English and Arabic documents. Replaced the unsupported post-uninstall deletion guarantee in the privacy draft.

## Checks executed

| Check | Result |
| --- | --- |
| Original Windows MSIX payload | 14 of 39 original GUI assertions passed. English-only assertions failed on the Arabic host and some later steps depended on earlier steps. The original app did open and analyze files and export reports. |
| Unit and integration | 44 of 44 passed on Node 24.21.0. Includes concurrent saves, history deletion, backup recovery, locked or invalid deletion targets, document readers and user-owned export backups. |
| Damaged input | 2,640 cases completed. 1,413 were readable and 1,227 returned recognized rejection codes. Zero unexpected failures. |
| Final Windows workflow suite | 39 of 39 passed using the executable extracted by MakeAppx from the final MSIX. Scripted native file selections used isolated profiles. Includes onboarding, both languages, matching notes after re-check and restart, moved files, cancellation, timeout, 400-slide input, HTML/PDF export, history changes and keyboard navigation. |
| Layout | All eight English/Arabic and 100/125/150/200% combinations passed. Electron forced each device scale factor at the 900×620 minimum window. Six main views had no horizontal main-panel overflow. Settings controls had accessible names. |
| Screenshots and listing | Twenty final Windows captures, ten per language, 1440×900. Contact-sheet review covered all screens. 96 local identity, asset and listing checks passed. |
| Local packaging | Windows SDK MakeAppx 10.0.26100.0 packed and unpacked the final MSIX. The local-test ZIP was built from its extracted app and verified by ZIP CRC. |
| Native Windows activation | Development registration returned Ok. Start-menu activation under the HujjaDesk package identity displayed the Arabic welcome screen. Windows UI Automation exposed navigation, file, sample and onboarding controls. The test registration was removed with application data preservation requested. |
| Runtime dependencies | npm production audit reported zero known vulnerabilities at test time. The app embeds Electron, Chromium, IBM Plex Sans Arabic and the local document readers. Their notices are in Store/Notices. |

A separate recovery test forcibly terminated an isolated app after its autosave indicator appeared. The same English/Arabic answer reopened in History after relaunch. See Evidence/recovery.log. All 27 portable files also matched the corresponding final MSIX entries byte for byte.

The baseline suite assumed the OS used English. The final harness sets an English preference for language-specific English assertions, exercises a separate Arabic path, and runs with Electron's normal sandbox configuration. The scale suite uses both bundled samples. Test durations include harness overhead and are not performance benchmarks.

## Windows App Certification Kit

The exact final MSIX completed the local Centennial workflow in WACK 10.0.28000.2957 with overall PASS, 23 passing tests and one optional failure. The optional Blocked executables test detected CreateProcessW and executable-name strings in Electron, Chromium resources, graphics libraries and app.asar. Source inspection identified the fixed document-reader utility process and external browser or email links. No application code invoking a command interpreter was found. Keep the finding for reviewer questions. Evidence/final-wack-results.xml retains the complete requirements section.

## Clean Windows VM verification, 4 December 2026

A fresh x64 guest installed Windows 11 Enterprise Evaluation from the official US English ISO. Its SHA-256 matched Microsoft's published value, `BC3F24086EBADC94489066B5AD78089E2CF5C3491E90E790BB81A2B199C10E38`. The guest reported build 26300.9457. VirtualBox 7.2.22 provided two vCPUs, 6 GiB of RAM, an 80 GiB virtual disk, Secure Boot and TPM 2.0. The test ran as the standard local Reviewer user with no Node.js executable on PATH. [Microsoft evaluation media](https://www.microsoft.com/en-us/evalcenter/download-windows-11-enterprise) · [Microsoft verification values](https://support.microsoft.com/en-us/servicing/os/windows/docs/2026/09/verify-the-authenticity-of-a-windows-11-enterprise-evaluation-iso-file)

For sideloading, the guest trusted a temporary public certificate in its machine Trusted People store. The signed copy had SHA-256 `9e87d418777314f82044270a37904283ff414f13f100374e2d07273baaafb27a`. Its application files, manifest and block map matched the unsigned Store candidate. Signing updated the content types and added the catalog and signature.

| Original guest check | Result | Observed behavior |
| --- | --- | --- |
| Install | Pass | Add-AppxPackage registered Jotech.HujjaDesk 1.0.0.0 x64 for Reviewer. Windows reported Ok and development mode was off. |
| Launch | Pass on retry | The first check timed out after 120 seconds and removed the package. After reinstalling the same file, Explorer activated the registered app ID. Windows recorded the packaged process launch. The HujjaDesk window responded and UI Automation found the Skip button on the welcome screen. |
| Bundled sample | Pass | UI Automation dismissed onboarding, opened the sample, started the review and found its Export button. |
| Uninstall | Pass | After the sample, the app closed cleanly and Remove-AppxPackage completed. Both registration and the Start entry disappeared. Before removal the package profile contained 74 files, including two session JSON files. The package profile and the checked HujjaDesk roaming and local data directories were all absent afterward. |

The [guest event log](Evidence/clean-vm-lifecycle.jsonl) retains both attempts in order. The [guest screenshot](Evidence/clean-vm-launch.png) shows the installed app's welcome screen.

## First launch on a second clean Windows installation, 4 December 2026

**Pass on the first attempt.** At first sign-in on a fresh virtual disk, the standard Reviewer account had no HujjaDesk registration, package profile or running process. The same test-signed MSIX installed on Windows 11 Enterprise Evaluation build 26300.9457. The test sent one Explorer activation request and continued observing the same process beyond the original 120-second cutoff.

| First observed after activation | Guest observation |
| --- | --- |
| 43.0 seconds | The packaged HujjaDesk process appeared. |
| 120.4 seconds | The process was running. The test still found no main window. |
| 128.5 seconds | The process had a responding window titled HujjaDesk. |
| 130.8 seconds | Windows UI Automation found the visible, enabled Skip button on the welcome screen. |

The original guest's shell recorded a successful activation at 11:21:04.997 UTC. Windows recorded creation of HujjaDesk.exe at 11:21:46.352 UTC, about 41 seconds later. The original test stopped watching at its deadline and removed the package. A virtual-disk controller reset also occurred during that launch interval. Its contribution to startup time is unknown. [Original Windows events](Evidence/first-launch-original-events.json) · [Original test log](Evidence/clean-vm-lifecycle.jsonl)

The rerun reproduced the timeout and showed that the same activation reached the welcome screen 10.8 seconds beyond the original deadline. This verifies first-attempt opening in the clean guest. The exact delay on the original guest and typical startup time on physical hardware remain unmeasured. [Rerun timings and Windows events](Evidence/first-launch-rerun.jsonl) · [First-launch screenshot](Evidence/first-launch-welcome.png)

## Remaining acceptance work

- The owner is handling privacy-policy hosting. The previous URL check returned HTTP 404. Verify the public page after hosting.
- The clean Windows 11 run covered the lifecycle and one bundled sample. The extended installed-app workflow checklist in START_HERE.md, the declared Windows 10 minimum and an upgrade from a prior release (if one exists) remain open.
- A live Narrator listening session, real multi-monitor DPI changes, forced Windows contrast themes and system-level power-loss recovery were not exercised. No formal accessibility or crash-recovery certification is claimed.
- The final package remains unsigned for Store delivery. Raw machine-wide WACK inventory stays local. The handover includes only HujjaDesk test results.

## Evidence

See Evidence/final-e2e.json, unit.log, fuzz.log, scaling.log, registration.log, store-check.log and the package manifest. Build commands and clean-machine acceptance steps are in START_HERE.md.
