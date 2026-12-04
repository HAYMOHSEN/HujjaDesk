# Release verification, 4 December 2026

**STORE CANDIDATE — PARTNER CENTER DRAFT**

## Current candidate 1.0.3.0

**Privacy link verified.** On Windows, the tester launched HujjaDesk.exe extracted from the rebuilt Store MSIX with an isolated profile, opened Settings and clicked Privacy policy. The normal Windows URL handler opened Microsoft Edge. The address bar showed https://haymohsen.github.io/HujjaDesk/ and the loaded page contained the English and Arabic policy headings. [Browser result and package digest](Evidence/1.0.3/result.json) · [Settings screen](Evidence/1.0.3/settings.png)

All 65 unit tests passed. Store checks reported zero failures and zero warnings. The clean-machine lifecycle, S mode PDF exports and full WACK run below apply to 1.0.2.0. Those checks have not been repeated on 1.0.3.0. [Unit results](Evidence/1.0.3/unit.log) · [Store checks](Evidence/1.0.3/store-check.log)

## Previous candidate 1.0.2.0

**Decision on 4 December 2026.** The Windows x64 candidate passed the full local certification run. Partner Center lists the verified [public bilingual privacy policy](https://haymohsen.github.io/HujjaDesk/). The Settings link in 1.0.2.0 still returns HTTP 404 at https://getjotech.com/hujjadesk/privacy. That address needs to serve or redirect to the policy before release.

### Coaching quality

The same 20 labeled English and Arabic cases were run on both engines. Expected decisions were recorded before the fix. A citation now applies to its own sentence or an immediately following source caption. Explicitly missing topics and placeholders can prompt a missing-topic question. A later affirmative mention in the same section still counts as coverage.

| Expected decision | 1.0.1 | 1.0.2 |
| --- | ---: | ---: |
| Budget coverage, including missing and affirmative mentions | 4/8 | 8/8 |
| Warning for an unsupported evidence claim | 4/8 | 8/8 |
| Citation status of a figure | 2/4 | 4/4 |
| **Total** | **10/20 (50%)** | **20/20 (100%)** |

Each language improved from 5/10 to 10/10. These cases measure the two corrected behaviors. Overall coaching usefulness across document types and panels still needs independent human evaluation. The document readiness formula was preserved. [Before results](Evidence/1.0.2/before.txt) · [Current unit results](Evidence/1.0.2/unit.txt)

### Release verification

The Windows App Certification Kit returned **PASS**. All 13 required tests passed. Including optional tests, **23/24 passed (95.8%)**. The remaining optional finding was Blocked executables. The earlier investigation below documents the Electron runtime references involved. This rate measures local certification checks. Microsoft makes the Store decision. [Candidate certification results](Evidence/1.0.2/wack.xml)

| Candidate check | Observed result |
| --- | --- |
| Automated unit and integration tests | 65/65 passed, including the 20 coaching cases. [Log](Evidence/1.0.2/unit.txt) |
| Malformed documents | 2,640 processed with zero unexpected failures. [Log](Evidence/1.0.2/fuzz.log) |
| Windows package workflows | 39/39 passed against the executable extracted from this MSIX, including analysis, rehearsal, saved answers, and PDF and HTML export. [Results](Evidence/1.0.2/e2e.json) |
| Language and display scaling | Both languages passed at 100%, 125%, 150% and 200%. [Log](Evidence/1.0.2/scaling.log) |
| Interrupted save recovery | After forced process termination, the saved bilingual answer reopened in History. [Log](Evidence/1.0.2/recovery.log) |
| Manifest, assets and listing | 96 checks passed, zero warnings. [Log](Evidence/1.0.2/store.log) |
| Locked production npm dependencies | The registry audit reported zero known vulnerabilities. It does not cover the bundled Chromium binary. [Audit](Evidence/1.0.2/production-audit.json) |
| Deliverable consistency | The certification copy matched all 35 compared MSIX entries including the manifest and block map. All 27 portable files matched the Store payload. [Hashes and comparison](Evidence/1.0.2/parity.txt) |

### Clean Windows installation and first launch

**Pass on the first activation.** At the first desktop sign-in on a new Windows 11 Enterprise Evaluation 26300.9457 system disk, the standard Reviewer account had no prior HujjaDesk registration, package profile or process. Windows registered `Jotech.HujjaDesk_1.0.2.0_x64__7ftfft0yzbp2p` with status `Ok`. The test used a signed copy of the final MSIX. Its app payload, manifest and block map matched the unsigned deliverable. [Package comparison and digests](Evidence/1.0.2/parity.txt)

| First observed after the single activation | Elapsed time |
| --- | ---: |
| Packaged HujjaDesk process | 60.5 s |
| Responding HujjaDesk window | 66.1 s |
| Visible, enabled Skip button on the welcome screen | **76.0 s** |

The same session dismissed the welcome screen, opened the bundled sample and reached the Export control. This was one first-sign-in trial. Windows scheduled the harness when Explorer was 210.3 seconds old. During OS setup, the VM was saved and resumed, and a later firmware stall required a cold boot. Both occurred before HujjaDesk installation. The timings start at app activation. [Guest lifecycle record](Evidence/1.0.2/clean-lifecycle.json)

### Uninstall

**Pass.** HujjaDesk closed and the standard Reviewer account removed the package. Five seconds after removal, Windows reported no package registration or Start entry. The package profile and both HujjaDesk folders under the user’s roaming and local AppData were absent. [Uninstall observations](Evidence/1.0.2/clean-lifecycle.json)

### Document analysis under Windows S mode test restrictions

**Pass.** Windows App Installer updated the existing 1.0.1.0 installation to 1.0.2.0. The standard Reviewer account opened the fleet board paper through the native file picker. HujjaDesk produced six sections and 12 questions for the thesis and research defense panel. [Installed version](Evidence/1.0.2/installed.png) · [Analysis result](Evidence/1.0.2/s-review.png)

### PDF export under the same restrictions

| Native Save dialog destination | Verified export |
| --- | --- |
| `R:\Root102.pdf` | **Pass.** 112,081 bytes. [Save destination](Evidence/1.0.2/root-target.png) · [Exported PDF](Evidence/1.0.2/root102.pdf) |
| `C:\Users\Reviewer\Documents\Documents102.pdf` | **Pass.** 112,175 bytes. [Save destination](Evidence/1.0.2/documents-target.png) · [File in Documents](Evidence/1.0.2/documents-file.png) · [Exported PDF](Evidence/1.0.2/documents102.pdf) |

Both files opened independently, rendered all five A4 pages and contained the source figures **18%** and **$410,000**. The Documents file was copied through Explorer to the evidence disk after saving. Code Integrity event 3099, record 53, confirmed activation of the Microsoft S mode test policy with status `0x0`. System Information showed both the policy and user-mode enforcement active. All 33 application and asset entries matched the Store candidate byte for byte. The QA manifest differed only in the publisher required by the Microsoft test signer. [Policy, package and PDF evidence](Evidence/1.0.2/smode-retest.json)

Windows 10 minimum-version testing, assistive-technology and physical multi-monitor checks, and retail Store-signed S mode remain open. The open items prevent assigning a verified percentage to overall Store submission readiness.

## Previous candidate 1.0.1.0 · drive-root PDF fix

**Resolved on 4 December 2026.** In 1.0.0.0 the writer tried to create the existing drive root and received `EPERM`. Version 1.0.1 skips directory creation for filesystem roots and retains the temporary-file write and rename for both destinations.

Windows App Installer updated the previous package to 1.0.1.0 in the same Windows 11 Enterprise Evaluation build 26300 VM. The standard Reviewer account opened the same fleet board paper, received six sections and 12 review questions, and exported the report twice through the native Save dialog.

| Destination | Version 1.0.0.0 | Version 1.0.1.0 |
| --- | --- | --- |
| Drive root | Failed with `EPERM` | **Pass.** Saved `R:\Root-Fixed.pdf`, 112,075 bytes. [Exported PDF](Evidence/1.0.1-root.pdf) |
| Documents | Passed | **Pass.** Saved `C:\Users\Reviewer\Documents\Documents-Fixed.pdf`, 112,078 bytes. [Exported PDF](Evidence/1.0.1-documents.pdf) |

Both files opened independently. All five A4 pages in each rendered and contained extractable text, including 18% and $410,000 from the source document. Code Integrity event 3099 (record 41) confirmed the same Microsoft S mode test policy as the previous run. System Information confirmed user-mode enforcement. The QA copy used Microsoft’s test publisher and signer. All 33 application and asset entries matched the Store package byte for byte. Retail Store-signed S mode testing remains unverified. [Package and PDF digests, policy and results](Evidence/1.0.1-root-retest.json)

The unsigned candidate SHA-256 is `6cc1d85131be640a0a08bddea8eb7568351d2215eecd553d1ee89bbe4afdb9e1`. All 45 unit tests and 39 Windows GUI checks passed. All 2,640 malformed inputs completed with zero unexpected failures. Store checks reported zero failures or warnings. The WACK result and startup measurements below apply to 1.0.0.0. WACK remains pending for 1.0.1.0.

## First-launch performance of version 1.0.0.0

The optimized package opened on the first activation in both matched clean Windows 11 trials. Its responding window appeared a median **7.5 seconds earlier**. The median time to use the welcome screen improved by **0.5 seconds**, within the observed run-to-run variation.

| Build and clean run | Process observed | Responding window | Welcome screen usable |
| --- | ---: | ---: | ---: |
| Previous MSIX, A1 | 35.4 s | 47.2 s | 50.1 s |
| Previous MSIX, A2 | 34.7 s | 45.8 s | 48.5 s |
| Optimized MSIX, C1 | 37.6 s | 40.9 s | 50.1 s |
| Optimized MSIX, C2 | 35.4 s | 37.0 s | 47.5 s |
| **Median before → after** | **35.0 → 36.5 s** | **46.5 → 39.0 s** | **49.3 → 48.8 s** |

Each trial restored the same powered-off, app-free checkpoint of Windows 11 Enterprise Evaluation 26300.9457, with two vCPUs and 6 GiB RAM. The standard Reviewer account had no HujjaDesk registration, profile or process. The harness waited at least 120 seconds after Explorer started, installed the package and timed one activation through its registered app ID. Timings exclude installation. The final milestone required a responding window and a visible, enabled Skip button detected through Windows UI Automation. Two trials per build establish the observed range. [Guest observations and Windows events](Evidence/startup-trials.json)

### Very first Windows sign-in

The optimized package also opened on its **first attempt at the first desktop sign-in** on a separately installed, blank virtual disk using the same official evaluation media and VM hardware. The common Startup test ran automatically without an added settling delay. Windows scheduled it when Explorer was 233 seconds old. The previous first-sign-in test did not record Explorer age.

| First sign-in, one run per build | Process | Responding window | Welcome screen usable |
| --- | ---: | ---: | ---: |
| Previous MSIX | 43.0 s | 128.5 s | 130.8 s |
| Optimized MSIX | 63.0 s | 65.2 s | 76.6 s |

The optimized welcome screen was usable **54.2 seconds earlier** in this comparison. Its process appeared 20 seconds later, while the interval from process observation to usable UI fell from 87.8 to 13.6 seconds. First-sign-in Windows workloads varied across installations. The restored-checkpoint trials above give a more controlled estimate of the app change. [Previous first-sign-in log](Evidence/first-launch-rerun.jsonl) · [Optimized first-sign-in and matched trial logs](Evidence/startup-trials.json)

### What caused the two-minute wait

In the earlier 130.8-second first-sign-in run, Windows took about 43 seconds to start the packaged process. The Electron main process logged startup shortly afterward, then reported an unresponsive renderer about 32 seconds later. The old app kept its window hidden until Electron signaled its first paint. The first responding window appeared at 128.5 seconds and Skip became usable at 130.8 seconds. Windows first-sign-in work was also in progress. The logs establish where the delay occurred but cannot apportion the renderer stall between app work and guest resource contention. In the two matched baseline trials, Windows AppModel took 31.9 and 32.0 seconds from container creation to process creation, before application JavaScript could run. [Original app log](Evidence/first-launch-app-log.json) · [Original activation timeline](Evidence/first-launch-rerun.jsonl)

The optimized build shows its main window as soon as Electron creates it, bundles twelve renderer modules into one production script and delays loading the document and export code until needed. An intermediate build with bundling and deferred imports alone took 72.5 seconds to show the window and 75.5 seconds to enable Skip in one trial. That intermediate run also flagged incomplete cleanup because the package profile still contained six files after removal. Its registration was gone and the follow-up found zero session JSON files. The earlier visible window appeared consistently with the change to window creation. [Renderer script trace](Evidence/startup-renderer-scripts.json)

A diagnostic MSIX changed the package entry point to a small native program that immediately started the same Electron executable. Windows created that small process 0.82 seconds after container creation. HujjaDesk itself was first observed at 40.2 seconds, its window at 42.9 seconds and Skip at 54.3 seconds. The child retained the correct Windows package identity. Moving the entry point moved the delay with the Electron executable and provided no end-to-end gain in this run. The test does not identify an individual operating-system service causing the wait. The release keeps direct activation.

### Installation, sample and removal

Both matched optimized test installations registered normally, opened on the first request and loaded the bundled sample through the Export control. The app closed cleanly and uninstall removed the package registration and Start entry both times. All three inspected data directories were absent after C1. Five seconds after C2 removal, six files remained in the package profile, with zero saved session JSON files. At first sign-in on the new installation the sample also reached Export, uninstall removed the package and Start entry, and all three inspected data directories were absent. The tested signed copy had SHA-256 `121609eff1dec04004d8e0f2c1a0d02280adebffd7189c570abb3e91545fc957`. Its manifest, block map and app payload matched the unsigned deliverable. [File comparison](Evidence/payload-comparison.txt)

## Assessment and changes

The supplied Electron app already performed local document analysis, review history, timed rehearsal and report export. The intake folder had no Git metadata. A backup of the original source, instructions and listing text preceded edits. Earlier logs and screenshots were treated as historical evidence.

- The Arabic sample filename had been damaged in the supplied source folder. The old MSIX contained the correct name. Restored the source filename and tested the sample workflow in both languages after rebuilding.
- Serialized session mutations with history changes and deletion. Deletion failures reach the interface and keep the review available for retry. Removing a review also removes stale index backup metadata.
- PDF and HTML exports now replace the destination through a temporary file. Replacing an export preserves a user’s existing sibling .bak file.
- Settings fields expose localized accessible names. The native file and export dialogs follow the selected English or Arabic interface language.
- Recorded the confirmed identity, corrected the placeholder warning, added a local Windows SDK packaging route and included third-party notices. The Windows build command explicitly disables publishing.
- Rewrote listing claims about source references and automatic deletion. Captured the final screens with fictional English and Arabic documents. Replaced the unsupported post-uninstall deletion guarantee in the privacy draft.

## Checks executed on version 1.0.0.0

| Check | Result |
| --- | --- |
| Original Windows MSIX payload | 14 of 39 original GUI assertions passed. English-only assertions failed on the Arabic host and some later steps depended on earlier steps. The original app did open and analyze files and export reports. |
| Unit and integration | 44 of 44 passed on Node 24.21.0. Includes concurrent saves, history deletion, backup recovery, locked or invalid deletion targets, document readers and user-owned export backups. |
| Damaged input | 2,640 cases completed. 1,413 were readable and 1,227 returned recognized rejection codes. Zero unexpected failures. |
| Final Windows workflow suite | 39 of 39 passed using the executable extracted by MakeAppx from the final MSIX. Scripted native file selections used isolated profiles. Includes onboarding, both languages, matching notes after re-check and restart, moved files, cancellation, timeout, 400-slide input, HTML/PDF export, history changes and keyboard navigation. |
| Layout | All eight English/Arabic and 100/125/150/200% combinations passed. Electron forced each device scale factor at the 900×620 minimum window. Six main views had no horizontal main-panel overflow. Settings controls had accessible names. |
| Screenshots and listing | Twenty final Windows captures, ten per language, 1440×900. Contact-sheet review covered all screens. 96 local identity, asset and listing checks passed. |
| Local packaging | Windows SDK MakeAppx 10.0.26100.0 packed and unpacked the final MSIX. The local-test ZIP was built from its extracted app and verified by ZIP CRC. |
| Previous build, native Windows activation | Development registration returned Ok. Start-menu activation under the HujjaDesk package identity displayed the Arabic welcome screen. Windows UI Automation exposed navigation, file, sample and onboarding controls. The test registration was removed with application data preservation requested. |
| Runtime dependencies | npm production audit reported zero known vulnerabilities at test time. The app embeds Electron, Chromium, IBM Plex Sans Arabic and the local document readers. Their notices are in Store/Notices. |

A separate recovery test forcibly terminated an isolated app after its autosave indicator appeared. The same English/Arabic answer reopened in History after relaunch. See Evidence/recovery.log. All 27 portable files also matched the corresponding final MSIX entries byte for byte.

The baseline suite assumed the OS used English. The final harness sets an English preference for language-specific English assertions, exercises a separate Arabic path, and runs with Electron's normal sandbox configuration. The scale suite uses both bundled samples. Test durations include harness overhead and are not performance benchmarks.

## Windows App Certification Kit for version 1.0.0.0

**Overall PASS** on 4 December 2026. Windows App Certification Kit 10.0.28000.2957 completed the full x64 Centennial test on Windows 11 Home Single Language build 26200. The command exited with code 0. Of 24 tests, 23 passed, including every required test. [Optimized package WACK results](Evidence/optimized-wack-results.xml)

The one optional failure was **Blocked executables**. The static scan found a reference to `CreateProcessW` in HujjaDesk.exe and executable-name strings in the packaged runtime and resources. The previous package produced the same optional finding. The XML lists the individual files and matches.

WACK tested the signed copy with SHA-256 `121609eff1dec04004d8e0f2c1a0d02280adebffd7189c570abb3e91545fc957`. Its application files, manifest and block map match the unsigned Store candidate with SHA-256 `3bd843ba1c336c9b730f7eb6bd1f8d3853f21b7e494a1857ada5cdf9dfe3f1f8`. [Payload comparison](Evidence/payload-comparison.txt)

### Submission decision for the optional Blocked executables finding

**No application, manifest or package change is warranted for this finding.** Microsoft classifies Desktop Bridge test 4.2 as informational for Store onboarding. It targets a Windows 10 S compatibility issue where an app depends on launching an executable outside its package. The optimized MSIX passed all 13 required checks. Partner Center still reviews the submission and the declared `runFullTrust` capability. The enforced S mode workflow test below covers document analysis and PDF export. [Microsoft’s Desktop Bridge test guidance, section 4.2](https://learn.microsoft.com/en-us/windows/uwp/debug-test-perf/windows-desktop-bridge-app-tests) · [Microsoft’s full-trust capability guidance](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/app-capability-declarations)

| WACK match | Evidence from the optimized Store candidate |
| --- | --- |
| `CreateProcessW` and executable names in HujjaDesk.exe | The manifest launches the only EXE in the MSIX. Its PE executable code section matches the Electron 45.5.0 x64 binary in the cached build distribution byte for byte. |
| Names in seven runtime files | Both Chrome scale-factor resource packs, resources.pak, icudtl.dat, d3dcompiler_47.dll, dxcompiler.dll and vk_swiftshader.dll each match that Electron distribution byte for byte. |
| `cmd` and `ReG` in app.asar | The packaged PDF.js code uses `cmd` for undo/edit operations and PDF parsing. The exact mixed-case bytes `ReG` occur in the compressed IBM Plex Sans Arabic semibold font. WACK gives archive-level names without byte offsets, so these are corroborating matches. |

The packaged main, preload and worker scripts matched the reviewed source byte for byte. For document analysis, Electron starts the bundled `src/worker/analysis-worker.js` using a fixed path and sends document inputs as a message. User actions can open two fixed HTTPS destinations or a fixed support email in the registered Windows handler, open the app’s log directory, or reveal a report the app exported. The review found no command-interpreter invocation, user-supplied command, or dependency on a separately installed executable for analysis or export. The existing capability justification covers the desktop process and local document reader. Clean Windows 11 sample and packaged export results are recorded above. [Individual WACK matches](Evidence/optimized-wack-results.xml) · [Capability justification](Store/runfulltrust-justification.txt)

## Previous S mode workflow on version 1.0.0.0

**Document analysis passed. PDF export passed to Documents and failed when saving directly to a drive root.** The test used the installed app, its standard file dialogs and the standard Reviewer account. [Guest evidence and package hashes](Evidence/s-mode-workflow.json)

| Check | Observed result |
| --- | --- |
| Enforcement | A fresh Windows 11 Enterprise Evaluation x64 guest, build 26300, loaded Microsoft’s enforced S mode test policy. Code Integrity event 3099 reported success and the SHA-256 matched the downloaded policy. System Information reported enforcement for both App Control and user-mode App Control. |
| Launch | At first Windows sign-in the app window stayed blank and the app logged an unresponsive renderer. After a normal reboot with the same policy, HujjaDesk displayed onboarding and accepted input. |
| Document analysis | Reviewer chose the fictional fleet electrification board paper through the Open dialog. HujjaDesk read six DOCX sections, generated 12 questions and displayed a readiness estimate of 47/100. [Guest review screen](Evidence/s-mode-document-analysis.png) |
| PDF to drive root | Selecting `R:\defense.pdf` produced an error. The app logged `EPERM` while attempting to create the existing drive root. The export writer calls recursive `mkdir` on the destination’s parent. The captured Code Integrity log contained no HujjaDesk denial. |
| PDF to Documents | The same review exported successfully to the default Documents folder. An independent PDF reader opened the 112,184-byte file. All five A4 pages rendered and contained text. The figures index included 18% and $410,000, both verified against the input DOCX. [Exported defense kit](Evidence/s-mode-defense-kit.pdf) |

The production candidate kept its original publisher and SHA-256. For this pre-submission test, a separate copy used Microsoft’s supplied Appx test publisher and signer. All 33 application and asset entries matched the candidate byte for byte, and the manifest differed only in its publisher. This establishes the observed workflows under Microsoft’s enforced test policy. A retail S mode device using a Store-signed package remains untested. [Microsoft’s S mode test procedure](https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-test-windows-s)

The drive-root defect found in this run was fixed in 1.0.1.0. Both destination retests are recorded at the top of this report.

## Previous MSIX on a clean Windows VM, 4 December 2026

A fresh x64 guest installed Windows 11 Enterprise Evaluation from the official US English ISO. Its SHA-256 matched Microsoft's published value, `BC3F24086EBADC94489066B5AD78089E2CF5C3491E90E790BB81A2B199C10E38`. The guest reported build 26300.9457. VirtualBox 7.2.22 provided two vCPUs, 6 GiB of RAM, an 80 GiB virtual disk, Secure Boot and TPM 2.0. The test ran as the standard local Reviewer user with no Node.js executable on PATH. [Microsoft evaluation media](https://www.microsoft.com/en-us/evalcenter/download-windows-11-enterprise) · [Microsoft verification values](https://support.microsoft.com/en-us/servicing/os/windows/docs/2026/09/verify-the-authenticity-of-a-windows-11-enterprise-evaluation-iso-file)

For sideloading, the guest trusted a temporary public certificate in its machine Trusted People store. The signed copy had SHA-256 `9e87d418777314f82044270a37904283ff414f13f100374e2d07273baaafb27a`. Its application files, manifest and block map matched the unsigned Store candidate. Signing updated the content types and added the catalog and signature.

| Original guest check | Result | Observed behavior |
| --- | --- | --- |
| Install | Pass | Add-AppxPackage registered Jotech.HujjaDesk 1.0.0.0 x64 for Reviewer. Windows reported Ok and development mode was off. |
| Launch | Pass on retry | The first check timed out after 120 seconds and removed the package. After reinstalling the same file, Explorer activated the registered app ID. Windows recorded the packaged process launch. The HujjaDesk window responded and UI Automation found the Skip button on the welcome screen. |
| Bundled sample | Pass | UI Automation dismissed onboarding, opened the sample, started the review and found its Export button. |
| Uninstall | Pass | After the sample, the app closed cleanly and Remove-AppxPackage completed. Both registration and the Start entry disappeared. Before removal the package profile contained 74 files, including two session JSON files. The package profile and the checked HujjaDesk roaming and local data directories were all absent afterward. |

The [guest event log](Evidence/clean-vm-lifecycle.jsonl) retains both attempts in order. The [guest screenshot](Evidence/clean-vm-launch.png) shows the installed app's welcome screen.

## Previous MSIX at first sign-in on a second clean installation, 4 December 2026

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

- Version 1.0.3.0 resolved the Settings link issue and uses the published GitHub Pages policy.
- The clean Windows 11 run covered the lifecycle and one bundled sample. The extended installed-app workflow checklist in START_HERE.md, the declared Windows 10 minimum and an upgrade from a prior release (if one exists) remain open.
- A live Narrator listening session, real multi-monitor DPI changes, forced Windows contrast themes and system-level power-loss recovery were not exercised. No formal accessibility or crash-recovery certification is claimed.
- The final package remains unsigned for Store delivery. Raw machine-wide WACK inventory stays local. The handover includes only HujjaDesk test results.

## Evidence

See Evidence/final-e2e.json, unit.log, fuzz.log, scaling.log, registration.log, store-check.log and the package manifest. Build commands and clean-machine acceptance steps are in START_HERE.md.
