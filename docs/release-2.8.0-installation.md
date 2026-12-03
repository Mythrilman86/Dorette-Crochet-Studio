# Dee's Crochet Studio v2.8.0 — installation and recovery

Windows requires Windows 10/11, a supported current Edge or Chrome browser, native Windows PowerShell 5.1 and a writable permanent application folder. No Node, Python, compiler, administrator access or browser sign-in is required. Automated acceptance does not certify every physical computer or iPad.

The verified Windows launcher, server and stop commands use temporary process-only ExecutionPolicy Bypass arguments. They do not change stored execution policies or override organization Group Policy. If Windows or security software blocks the verified package, stop; do not disable protection, change persistent policies or elevate to bypass the block.

## Back up first

Wait for saved status, then keep external copies of each format you use:

- Studio chart-library ZIP: editable charts and progress.
- Settings & Layout JSON: preferences and layout.
- Written Pattern .deewritten plus the exact original PDFs.
- Creator .deepattern: drafts, original authoring images, reviewed chart references and frozen snapshots.

Keep these outside browser storage and the application folder. Do not overwrite your only backup. A published PDF and its export receipt do not replace editable backups. Private authoring backups can contain original photo metadata; share them only deliberately.

## Already updater-enabled Windows

Use the same Windows account, regular browser profile and exact address **http://127.0.0.1:17828**. Save work and close other Studio, Creator, Publisher and Companion windows. Check for Updates, then choose Save & Update for the ordinary stable release. Wait for the running version to show 2.8.0, saved status and offline readiness. Check your work before continuing. A release-listing message alone is not proof the new code is running.

The updater requires the official stable GitHub asset, its SHA-256 integrity metadata, protocol 1 and unchanged helper scripts. Drafts and prereleases are not offered. No application-data clearing is part of updating.

## First setup or manual transition

Download the official Windows ZIP and verify it against SHA256SUMS.txt. Extract All into a separate permanent folder; keep every file together. Preserve the previous folder and backups. Save work, close Studio pages and stop the old helper normally before launching the new folder's Open Dee's Studio.cmd. Never run both helpers at once. Do not run from inside the ZIP.

For existing local work, retain the same Windows account, browser profile and **http://127.0.0.1:17828**. Do not substitute localhost, another port or an InPrivate/disposable profile. Program folders do not contain the browser project database. Different browsers, profiles, devices, the public website and Android have separate storage.

When moving between storage contexts, manually export and transfer the supported backups, use the matching restore tool and verify restored copies. Keep the original context and backups. This is not automatic synchronization or a data-format conversion.

## Website and Apple Home Screen

Keep the existing production HTTPS origin/path and launch context. Do not clear site data or remove/reinstall the Home Screen icon. Save and back up work, close other Studio pages, then use the normal Save & Update controls. Confirm the actual running version, existing records, saved status and offline readiness. Safari and Home Screen contexts may be separate; testing one does not prove the other.

Physical iPadOS Home Screen and Save to Files behavior remains unverified for this release. Stop on missing records, failed saving or an unexpected update prompt. Apple access is through the website/Home Screen app, not a native App Store release.

## PDF Publisher

Save the Creator draft, review the authored content, freeze the intended version and open PDF Publisher from that snapshot. Select Graph/Colorwork Classic or Garment/Wearable Classic as appropriate, review the preview, then save the PDF and its separate export receipt. Garment PDFs support authored multi-size and construction content; Studio does not automatically validate fit, grading or crochet feasibility. Amigurumi PDF publication is unsupported.

## Stop and recovery

For normal Windows shutdown, wait for saved status, close Studio pages and use Stop Dee's Studio.cmd. It stops the matching local helper without erasing browser records. Closing the browser alone does not stop it.

If saving, preparing an update, previewing, downloading or reopening fails, preserve the current context, external backups and evidence. Do not automatically retry, clear storage, reset projects or restore over uncertain records. Failed staging leaves current files selected; after a switch, previous files are retained but reverting code is not guaranteed to understand newer data. Seek review before rollback or repair.
