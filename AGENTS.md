# AGENTS.md

Notes for coding agents working in this repository.

## Every change is a release

Every change that lands on `main` ships as a new version, and Homebrew users only get it once
the tap serves it. So every PR:

1. Bumps the version in the same PR: raise the last number of `X.Y.Z` by one (`1.0.1` to
   `1.0.2`) unless asked for a bigger bump, raise the build number by one, and update the
   version badge at the top of [`README.md`](README.md) to the new version.
2. Is followed by a PR on [neteinstein/homebrew-tap](https://github.com/neteinstein/homebrew-tap)
   that feeds the new version to Homebrew, as described next.

## Screenshots

The README shows screenshots of the menu, the cards, the menu bar item and Settings, rendered
from the app with sample rules. After changing how any of those look, run
`scripts/screenshots.sh` (or take the **screenshots** artifact of the Build workflow) and commit
the new `docs/screenshots` in the same PR (see [`docs/development.md`](docs/development.md#screenshots)).
The website in `site/` uses the same screenshots and the version from `Info.plist`, and the Pages
workflow republishes it when they change on `main`, so it needs nothing extra (see
[Website](docs/development.md#website)).

## Bumping the version

The version is `CFBundleShortVersionString` (and the `CFBundleVersion` build number) in
[`Support/Info.plist`](Support/Info.plist). The version badge at the top of
[`README.md`](README.md) repeats `CFBundleShortVersionString` in both its alt text and its
URL (`Version X.Y.Z` and `badge/version-X.Y.Z-...`), so change both whenever the version
changes. Homebrew users only get a new version when the formula in the tap changes, so
**every version bump must be followed by a PR on
[neteinstein/homebrew-tap](https://github.com/neteinstein/homebrew-tap)** that updates
`Formula/wind-down.rb`. A bump isn't done until the tap serves it.

1. Cut the bump's branch from the current `main` and push it before touching the tap. The
   formula pins a commit archive, so the pinned commit has to exist on GitHub. Pin the branch
   head (`git rev-parse HEAD`): PRs here are merged with merge commits, not squashed, so that
   commit ends up on `main`. If the branch gets more commits before it merges, re-pin.
2. In the tap's `Formula/wind-down.rb`, set:
   - `url` to `https://github.com/neteinstein/Wind-down/archive/<commit on main>.tar.gz`
   - `version` to the new `CFBundleShortVersionString`
   - `sha256` to the output of `curl -sSL <url> | shasum -a 256`

   Also carry over anything else that changed in
   [`packaging/homebrew/wind-down.rb`](packaging/homebrew/wind-down.rb) since the last update:
   apart from the header comment and the `url`/`version`/`sha256` pin (plus `revision`, which
   belongs to the pin and lives only in the tap), the two files are identical.
3. Check that the archive builds the way the formula builds it: extract it into an empty
   directory and run `scripts/build-app.sh --disable-sandbox` there.
4. In the tap, commit as `wind-down <version>` on a branch `wind-down-<version>`, push it, and
   open a PR against the tap's `main` that links the app PR. Merge the app PR first, then the
   tap PR.

The copy in `packaging/homebrew/` keeps placeholders for the pin (`COMMIT`, `SHA256`). The
tap's copy is authoritative for `url`/`version`/`sha256`.

If the formula has to change without a version bump (for example, a build fix), update the tap
the same way. If users may already have that version installed, also add or bump `revision` so
that `brew upgrade` picks the change up.

## The rename from Bedtime

The app was called Bedtime up to 1.0.2 (bundle ID `org.neteinstein.bedtime`, formula `bedtime`,
repository `MacOS-Bedtime`). Some pieces exist only so that installs from that time keep working:
keep them unless asked to drop them.

- [`Rename.swift`](Sources/WindDownCore/Rename.swift) and `carryOverFromBedtime()` in
  [`WindDownApp.swift`](Sources/WindDown/WindDownApp.swift): on its first run, Wind-down quits a
  running Bedtime and takes over its settings and saved state.
- The `bedtime` URL scheme in [`Info.plist`](Support/Info.plist), which
  [`Links.swift`](Sources/WindDownCore/Links.swift) accepts as `legacyScheme`, so that shortcuts and
  scripts made for Bedtime keep working.
- `"bedtime": "wind-down"` in the tap's `formula_renames.json`, which moves Homebrew installs across.

The repository itself was called `MacOS-Wind-down` up to 1.0.8. GitHub redirects that name, so
the update check of copies from that time still finds new versions, but a commit archive now
unpacks into `Wind-down-<commit>/`: a formula still pinned to the old name fails its checksum.

## Safety

Wind-down changes the user's volume, screen, appearance and apps. Anything that changes one of
them must be recorded in `EngineState` before or as it's changed, and put back by the same code
path at the end of the night, after a crash, and on Quit. Keep the rules in `WindDownCore`,
with tests; the app layer only reads and sets the Mac's state.
