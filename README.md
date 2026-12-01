# iEEG Suite

Static site for GitHub Pages: `index.html` (landing), `review/` (Review iEEG v1), `plan/` (placeholder for the sEEG Map integration), `vendor/` (fflate and SheetJS, copied locally; no CDN).

## Deploy
Create the repository `ieegsuite`, upload these files to the root, then Settings > Pages > deploy from the main branch (root).

## Review iEEG v1
Drop the T1 (.nii/.nii.gz), contacts (.pom), property table (.xlsx/.csv) or a .ieegrev session. File type is detected from content; file names are never read or stored.
Privacy: header fields cleared (db_name, descrip, aux_file, intent_name, extensions), POM reduced to labels and XYZ, no network requests after load (meta CSP), "Clear cache" deletes saved sessions.
Known limits: the T1 still shows the face (defacing is v2); NIfTI-1 little-endian only; the POM coordinates are assumed to be in the T1 world space (use the flip toggles and the warnings if not).
Third-party: fflate (MIT), SheetJS Community Edition 0.18.5 (Apache-2.0); licenses in `vendor/`.
