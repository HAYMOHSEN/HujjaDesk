# Release verification, 3 December 2026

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

## Clean Windows VM verification, 3 December 2026

The owner completed Microsoft evaluation registration. The official US English x64 Windows 11 Enterprise Evaluation ISO (build 26300.9457, 8,225,329,152 bytes) downloaded successfully. Its SHA-256 matched Microsoft's published value, BC3F24086EBADC94489066B5AD78089E2CF5C3491E90E790BB81A2B199C10E38. [Microsoft evaluation media](https://www.microsoft.com/en-us/evalcenter/download-windows-11-enterprise) · [Microsoft verification values](https://support.microsoft.com/en-us/servicing/os/windows/docs/2026/09/verify-the-authenticity-of-a-windows-11-enterprise-evaluation-iso-file)

The disposable VirtualBox 7.2.22 guest uses two vCPUs, 6 GiB RAM, an 80 GiB dynamic disk, UEFI Secure Boot and TPM 2.0. Windows Setup booted after applying the guest-specific ExitOptimizationEnabled setting and reached at least 51%. VirtualBox subsequently saved the execution state. Host free physical memory measured 2.74 GiB and free virtual memory 4.75 GiB while the guest was saved. [VirtualBox firmware issue](https://github.com/VirtualBox/virtualbox/issues/643)

A separate local test copy was signed with the confirmed publisher subject. Its SHA-256 is 9e87d418777314f82044270a37904283ff414f13f100374e2d07273baaafb27a. Entry comparison found identical application payloads, manifest and block map. Signing updated the content types and added a code integrity catalog and package signature. The temporary non-exportable private key was deleted after signing. The public certificate and signed copy are staged for guest testing. The test certificate is valid for seven days from generation.

| Guest check | Result |
| --- | --- |
| Install the test-signed copy of the final MSIX | Not run. Windows Setup is checkpointed before the guest desktop and MSIX deployment. |
| Launch from Start under a normal guest user | Not run. No installed guest instance was available. |
| Uninstall and inspect remaining user data | Not run. No guest installation was available to remove. |

The earlier development registration and Start-menu activation remain recorded above. Resume the saved guest when host memory is available, finish Windows Setup and collect the guest lifecycle results. The acceptance steps are in START_HERE.md.

## Remaining acceptance work

- The owner is handling privacy-policy hosting. The previous URL check returned HTTP 404. Verify the public page after hosting.
- Validate a test-signed copy on a clean Windows device without Node or development tools. Check installation, launch, core workflows, uninstall and residual data. An installed upgrade needs a prior released version if one exists. The declared Windows 10 minimum was not exercised here.
- A live Narrator listening session, real multi-monitor DPI changes, forced Windows contrast themes and system-level power-loss recovery were not exercised. No formal accessibility or crash-recovery certification is claimed.
- The final package remains unsigned for Store delivery. Raw machine-wide WACK inventory stays local. The handover includes only HujjaDesk test results.

## Evidence

See Evidence/final-e2e.json, unit.log, fuzz.log, scaling.log, registration.log, store-check.log and the package manifest. Build commands and clean-machine acceptance steps are in START_HERE.md.
