# Public Windows update feed

The app's source remains private. **Only installer binaries, blockmaps and `latest.yml`** belong in `XehtherJr/LittleWriter-Releases`. This repository must be PUBLIC and initialized with a README on its `main` branch. Do not copy source, save files, secrets, debug logs or unvetted artwork into it.

Repository creation is blocked from this GitHub integration (403). The repository owner must create it on GitHub and grant the integration access to publish releases there. Until then, the updater is configured but has no working feed; never release a build claiming automatic updates work until the repository is accessible.

1. Merge the reviewed code, test the actual installed Windows app and build the tagged version. Verify `dist/LittleWriter-Setup-<version>.exe`, `.exe.blockmap`, and `dist/latest.yml` came from the **same** build and version. Check the manifest's sha512 against the installer before publication.
2. Download the CI artifact (`gh run download <run-id> -n LittleWriter-Windows -D dist`) or build on Windows. Inspect files and run the Windows packaged smoke test. From the private source checkout run `bash scripts/publish-public-release.sh dist` with the repository owner's `gh` login. The script checks visibility, filenames and version; it refuses to overwrite a release. It does not store credentials.
3. Verify unauthenticated access to `https://github.com/XehtherJr/LittleWriter-Releases/releases/latest/download/latest.yml` and the installer, then test an **installed older version** updating to this version on Windows. Confirm download, restart and retained save.
4. Point README's download link to the public release after the first successful installation test.

GitHub Actions' default token for the private source repository cannot publish to a different repository. The source workflow uploads build artifacts but deliberately does not publish private releases as a pretend update feed. Do not add a PAT to the application. Existing v0.6.1 installs point to the private source feed: users must install the first public-feed version manually once. Later public-feed versions can update automatically.
