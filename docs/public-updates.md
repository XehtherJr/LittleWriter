# Windows updates and releases

`XehtherJr/LittleWriter` is public. The Electron updater reads its public GitHub releases through the packaged `app-update.yml` generated from `package.json`. No token or account is required by the app. The GitHub Actions tag build publishes only the installer, blockmap and `latest.yml` (not source saves, build diagnostics or credentials).

For each release, merge reviewed code, tag the version on main, and allow the Windows tag build to publish. Verify the installer, manifest, and blockmap all match the same version. Test an installed older version: update check, download, restart, preserved save. Do not declare the update tested merely because `latest.yml` exists. The existing v0.6.1 app has update checks hard-disabled and needs the next installer manually once; subsequent releases can update automatically.

Keep release assets public. If the repository is made private again, update checks will fail for unauthenticated installs.
