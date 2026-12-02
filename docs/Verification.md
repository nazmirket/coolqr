# CoolQR 3 acceptance evidence — 2026-10-17

Repository: coolqr
Target branch: master

- `corepack pnpm@9.15.9 run verify`: pass; package lint, build, six Node tests and TypeScript consumer check.
- `corepack pnpm@9.15.9 --dir demo run verify`: pass; demo lint, typecheck and production build.
- `npm pack --dry-run --json --ignore-scripts`: package includes README, changelog, dist JS and declarations, package manifest; no source/demo/node_modules.
- `pnpm audit --prod` in both root and demo: zero reported advisories on 2026-10-17.
- Independent QR matrix comparison: 160 normal fixtures across versions/ECC matched prior generator matrix and mask; all version/ECC combinations exercised.
- Independent rendered PNG verification with Chrome Canvas and zbarimg 0.23.93: exact decoded payload for URL, numeric, UTF-8; L/M/Q/H; 64, 127, 511 and 1023-pixel outputs; square, rounded, circle data styles; square and rounded finder styles; logo scale 0.12, 0.16 and 0.20. Quiet-zone pixels and exact dimensions checked.
- Browser preview: default QR and Wi-Fi example render, status Ready; desktop and 390px mobile view inspected.
- Podman Compose validation on 127.0.0.1:9493: container healthy; /, /favicon.ico, /og-image.png return 200; removed /icon.png returns 404.
- OG image itself decoded with zbarimg to https://qr.mirket.dev/.

Known safe failure: A 1,000-character alphanumeric payload at ECC H cannot fit a default 8px logo badge without covering function patterns. `renderQR` throws an actionable error. Reducing logo padding to 3px succeeds. Invalid contrast, size, logo scale, padding, explicit low ECC with logo, broken logo URL, empty data and payload overflow also reject as designed.

## 3.2 visual composition acceptance — 2026-10-17

- `corepack pnpm@9.15.9 run verify`: pass; 11 Node tests, lint, package build and TypeScript consumer check. The focused tests count every dark non-finder module, distinguish connected diamond/hexagon/octagon silhouettes, and reject undersized dense output.
- `corepack pnpm@9.15.9 --dir demo run verify`: pass after refreshing the demo's local `coolqr` package copy; lint, typecheck and production build. `npm pack --dry-run --json` contains only package files and no bundled dependencies.
- Production browser renderer: Chrome `BarcodeDetector` decoded the exact payload in 24 cases (six shapes × connected/isolated × short/dense inputs), plus solid, linear, radial and checker ink on connected hexagons. A 64px dense export rejects with the expected two-pixels-per-module error.
- Independent zbarimg 0.23.93 decoded a connected rounded, colored portfolio example and a dense connected diamond PNG to their exact inputs.
- Browser UI: the Portfolio example reset the full design to Moss palette, connected rounded marks, diamond finder centers and linear ink, and its canvas decoded. Desktop and 390px mobile views were inspected; mobile document scroll width equaled the viewport width.
- Podman Compose canary: built the current source, served HTTP 200 on loopback port 9492, then was removed.

## Library review and logo/contour changes — 2026-10-20

Reviewed the public exports, encoder mode selection, UTF-8/ECI, Reed–Solomon
interleaving, structural patterns, mask scoring, canvas geometry, colors, image
loading, logo placement, demo controls and package contents.

### Findings and changes

- [Alpha-based logo clearance](../.work/decisions/0001-AlphaBasedLogoClearance.md)
  replaced the default white badge.
- [Connected cluster contours](../.work/decisions/0005-ConnectedClusterContours.md)
  replaced rectangular bridges. Four additions bring the catalog to ten:
  squircle, leaf, horizontal and vertical.
- [Square function marks](../.work/decisions/0002-SquareFunctionMarks.md)
  were used for this release. The 3.3.1 release superseded that decision.
- Mask balance scoring used asymmetric rounding: equivalent light/dark departures
  from 50% received different penalties. The corrected symmetric score has an
  inversion regression test. Encoded masks can change for affected payloads.
- Reactive callers could alter/remove a logo while its image was loading. Rendering
  now snapshots options and the nested logo. Added a regression test for this race.
- Missing `Image` unnecessarily prevented unbranded rendering, an empty badge color
  bypassed validation, and invalid logo geometry was checked only after image load.
  These cases now have explicit handling and regression coverage.

### Verification

- Node 24.18.1 / pnpm 9.15.9: root `verify` passed with 16 tests, lint, build and
  public TypeScript consumer checks. Demo `verify` passed after refreshing the
  `file:..` package. Package dry-run includes the new internal modules and types.
- Chrome Canvas + jsQR 1.4.0: 180/180 decorated symbols decoded to their exact
  payload (ten styles × two layouts × URL/numeric/Unicode × no logo/transparent
  round mark/wide rectangular mark). Sixty unbranded cases retain every module
  center and entirely clear light cells. A completely transparent logo leaves the
  entire canvas pixel-identical to the corresponding unbranded H symbol.
- 640/640 matrices match Nayuki's independent encoder at identical version,
  correction level and mask: versions 1–40, all four levels, numeric/alphanumeric/
  byte/UTF-8 with ECI. This checks matrix construction, not identical mask preference.
- An additional jsQR sweep decoded 159/160 version/level fixtures. Version 23-L
  carrying `A` was not recognized by jsQR; its matrix matched the reference and
  zbarimg decoded it correctly. This is retained as a decoder-specific limitation.
- Production demo: selected Leaf, uploaded a transparent SVG, downloaded PNG,
  decoded the download with zbarimg, and checked 1440px desktop and 390px mobile.
  No browser exceptions or horizontal mobile overflow. All ten shape tiles render.
- Disposable Podman Compose build on loopback port 9497 returned HTTP 200 and
  supported the same upload/download browser journey. The test container is removed
  after validation. No publishing or deployment was performed.

### Reproducing the supplemental checks

The optional scripts use externally supplied verification tools. Build the
root package first and run both commands from the repository root. The
rendering check writes temporary scan images under `.work/temp/check-rendering/`
and removes each run directory after use.

```sh
COOLQR_PLAYWRIGHT_MODULE=/path/to/playwright \
COOLQR_BROWSER_PATH=/path/to/chrome \
COOLQR_DECODER_PATH=/path/to/jsQR.js \
node scripts/check-rendering.mjs

COOLQR_ENCODER_REFERENCE=/path/to/qrcodegen.ts \
node scripts/check-encoder-reference.mjs
```

Reference encoder: [Nayuki TypeScript source](https://raw.githubusercontent.com/nayuki/QR-Code-generator/8329a7108fc22be3e1eec0a9f9318978579e3621/typescript-javascript/qrcodegen.ts),
retrieved 2026-10-20, SHA-256
`1dc03fb5a10e0e2318ea162755bbdb9977ca6ce52cff959e9c9b6deafdccda9c`.
The comparison script checks this digest before evaluating it. Decoder:
[jsQR 1.4.0](https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js), SHA-256
`bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859`.
These libraries were used only for verification and are not vendored.

### Visual evidence and limits

[Original builder screenshot](images/preview.png) (historical design).

[Before](images/rendering-review/before.png),
[frozen contour specimen](images/rendering-review/contour-target.png), and
[final catalog](images/rendering-review/catalog.png) were rendered from actual
library canvases in Chrome at 1200px viewport width and 2× device scale. They use
an original simple SVG circle, a pale green background, and the same URL payload.
The native canvas specimen was inspected before expanding the catalog; its SHA-256
is `70fa90ac7ce0c01564c39b8531974d0f5617171f452cdb7111ac2f2679806012`.
The final output intentionally also changes logo clearance and scanner landmarks.
No requested motion applies. Visual direction has not been approved by the user.

Physical print/camera testing, Safari and Firefox were not exercised. Opaque pixels
already present in a supplied logo are retained; this does not perform background
removal on JPEGs. All logo placement remains conservative about function patterns.
The encoder still chooses one mode per payload rather than optimizing mixed-mode
segments; this is a size-efficiency opportunity, not a demonstrated encoding error.

## 3.3.0 release and production deployment — 2026-10-20

- Release source and `v3.3.0` tag: `06b29471d55f72081a2f25a0c781c8436fdf3bdb`.
  The initial release commit is `8e4e915`; the follow-up fixes the optional reference
  script's import of generated files during clean-checkout lint. Verification was
  repeated with `dist/` absent, without weakening the lint rule.
- [Application CI](https://github.com/nazmirket/coolqr/actions/runs/39397088238)
  passed on the release revision. Local root and demo gates passed.
- [coolqr 3.3.0](https://www.npmjs.com/package/coolqr/v/3.3.0) was published and
  confirmed as npm's `latest`. Registry tarball SHA-1
  `5100baa6ed06276888e6217686bee6997a376247` matches the tested tarball; its extracted
  public entrypoint reproduces the tested encoder output. No new runtime dependencies.
- Production source was transferred as a Git archive (SHA-256
  `1673595937f1ef6a783a23a7710118c92be013b3afda3bbbef8b78b78620d2a3`)
  and built in `/opt/coolqr/releases/06b2947`. Image
  `coolqr-demo:06b2947` has immutable identity
  `sha256:677af2ab3fe42c466eff3b84dbab065b2a1e9a164b9097521acdc21bd570151b`.
- This image passed an isolated server canary on loopback port 9498: Leaf/Moss
  selection, transparent SVG upload, PNG download, exact zbar decoding, desktop
  and 390px mobile without overflow or browser exceptions. The prior image was
  restored on the canary to rehearse rollback; the new-catalog guard rejected
  the old image as intended while the prior page remained healthy. The candidate
  was then restored, preserving its image identity.
- Promoted that same image to the existing `coolqr` Compose project and port 9491
  at **2026-10-20T08:59:42Z**. Nginx configuration stayed intact. The `current`
  symlink and `.deploy-commit` now identify the release revision.
- [Public site](https://qr.mirket.dev/) returned HTTP 200; the real HTTPS browser
  journey passed again, and its downloaded PNG decoded to `https://example.com`.
  Production Docker health is `healthy` and the running image matches the canary.
  The canary container/network were removed after verification.
- Rollback image `coolqr-demo:99c55ba8694f` and release directory remain available.
  On the server, use that directory and run
  `COOLQR_PORT=9491 COOLQR_IMAGE_TAG=99c55ba8694f docker compose -p coolqr up -d --no-build`,
  verify the page and QR download, then restore `current` and `.deploy-commit` to
  `99c55ba8694fedd72162907024c68b3679566618`. No persistent application data migration
  is involved. Observations cover this rollout, not an ongoing monitoring period.

## Style-consistency correction — unreleased, 2026-10-20

The initial correction and release hold are recorded in the
[3.3.1 starting evidence](../.work/plans/0001-CoolQR-3.3.1-Release/Evidences.md).
See the [styled function marks decision](../.work/decisions/0003-StyledFunctionMarks.md)
for the rendering rule.

Reproduce the strict sweep after building the root package:

```sh
COOLQR_PLAYWRIGHT_MODULE=/path/to/playwright \
COOLQR_BROWSER_PATH=/path/to/chrome \
COOLQR_DECODER_PATH=/path/to/jsQR.js \
COOLQR_ZBAR_PATH=/path/to/zbarimg \
node scripts/check-rendering.mjs --full
```

The command exits nonzero when any case fails.

## 3.3.1 release validation — 2026-10-20

See the [3.3.1 results](../.work/plans/0001-CoolQR-3.3.1-Release/Progress.md)
for the accepted correction, decoded sweep, and limits.

### 3.3.1 website rollout

The canary, publication, promotion, and rollback evidence is in the
[website rollout record](../.work/plans/0001-CoolQR-3.3.1-Release/Progress.md#website-rollout).

## Independent review and deployment pinning — 2026-10-22

Three independent read-only reviews covered the library, the Nuxt demo, and the
delivery path. The library and demo reviews found no clear source-backed defects.
The delivery review led to the [build input pins](../.work/decisions/0004-PinnedBuildInputs.md).

- Root install/verification passed 18 tests and public type checks. Demo install,
  lint, typecheck and build passed. `npm pack --dry-run --ignore-scripts` contained
  16 package files.
- [Application CI](https://github.com/nazmirket/coolqr/actions/runs/39832467685)
  passed on the pinned commit. The local Podman VM stopped after startup, so its
  Compose gate could not run. The production host's Docker Compose provider
  built and exercised the exact committed source instead.
- The transferred Git archive SHA-256 was
  `f11e525265f622f49eb10aeac2c9682408a2f54da2d40c6191f08b88a59d67ba`.
  The isolated canary used image `coolqr-demo:5a13485`, immutable ID
  `sha256:e1ae25a86e6c618a3ee0af74d9d0eda0f684ce7dc209ee28040cb494f49a9e9b`.
  Desktop and 390px mobile checks returned HTTP 200, no page exceptions or
  horizontal overflow, and PNG downloads decoded exactly to the test URL. The
  downloads matched the prior public site's PNG byte for byte. The canary was
  switched to the prior image and back, with both image IDs and HTTP responses
  checked.
- The same image was promoted to the existing `coolqr` service at
  `2026-10-22T18:34:44Z`. Docker reports `healthy`; `/opt/coolqr/current` and
  `.deploy-commit` identify the pinned commit. The public HTTPS page returned
  HTTP 200 and passed the same desktop/mobile download and exact decoding checks.
  Its PNGs matched the canary byte for byte. The disposable canary was removed.
- Rollback image `coolqr-demo:48c4772` and release directory
  `/opt/coolqr/releases/48c4772` remain available. From that directory, run
  `COOLQR_PORT=9491 COOLQR_IMAGE_TAG=48c4772 docker compose -p coolqr up -d --no-build`,
  verify the public page/download, then restore `current` and `.deploy-commit`
  to `48c4772a13085fd604b459fb564f313e55d7583f`. No application data
  migration occurred. npm package 3.3.1 was not republished; this change only
  affects build and delivery configuration.

### Local Podman follow-up — 2026-10-22

The previously unavailable `podman-machine-default` was running when the local
container check was retried. Podman client and Linux server both reported 6.1.4.
`podman compose -f compose.yml config --quiet` passed, and
`COOLQR_PORT=9492 podman compose -p coolqr-validation up -d --build` built the
pinned Node image and started the demo. The service bound only to
`127.0.0.1:9492`, returned HTTP 200, and reached Docker health `healthy`.
`COOLQR_PORT=9492 podman compose -p coolqr-validation down` removed its
container and network. Podman remained connected afterward. The earlier startup
failure did not recur during this check. Its underlying cause remains
unconfirmed. No VM settings or application source files were changed.

## Demo redesign — 2026-12-02

- Root verification passed all 18 tests and the public TypeScript consumer check.
  The Nuxt 4 demo passed lint, typecheck, and production build. The npm dry run
  listed 18 files, including the new internal geometry module.
- BrowserOS neo verified the desktop layout at 1440 px and the mobile layout
  at 390 px. No horizontal overflow at those widths or at 320 px. On mobile,
  arrow keys changed the selected shape and the preview link moved keyboard focus
  to the live preview.
- Empty input and invalid contrast both blocked download, and valid settings
  restored it. Selecting a logo forced error correction H; removing it restored
  the previous selection. Deliberately completing an older PNG encoding after
  a newer one did not replace the current preview or export.
- ZBar decoded the 1024 px Portfolio preset, the 512 px logo export, and the
  512 px export from the render-order test to their exact expected payloads.
  The core refactor also matched 643 baseline comparisons and produced 42
  byte-identical PNGs that decoded successfully. These are digital checks in one
  browser engine and do not cover physical scanners, print, or other engines.
- A disposable OrbStack Compose project on loopback passed its health check.
  The home page, favicon, and social image returned 200; unknown pages and the
  former `/icon.png` returned 404.

### 3.3.2 website rollout — 2026-12-02

- Release source: `80e0d20493a2a07fe9295b42d4f865c39fc791dd`.
  [Application CI](https://github.com/nazmirket/coolqr/actions/runs/46831026587)
  passed. The source archive SHA-256 was
  `c417e8b482c8fe924b381e9a142f2e185c0a69e529449f82df4c1800e21df6fd`.
- The server built `coolqr-demo:80e0d20` (image ID
  `sha256:f50e859452c258b62c4729909c91258aec469db6795ee564646b7b84a719b9a9`).
  The isolated canary ran the previous image and then the candidate again;
  both image IDs, health, and HTTP responses matched expectations.
- At `2026-12-02T07:21:12Z`, the tested image was promoted to the existing
  `coolqr` service. The container reported healthy and `/opt/coolqr/current`
  and `.deploy-commit` matched the release. The home page, favicon, and social
  image returned HTTP 200; an unknown page returned 404. The canary was removed.
- On public HTTPS the editor recovered from empty input, generated a 512 px
  Portfolio PNG, and fit desktop and 390 px mobile without horizontal overflow.
  The PNG matched the canary byte for byte and ZBar decoded it to
  `https://example.com/portfolio`.
- Rollback image `coolqr-demo:5a13485` and the release directory
  `/opt/coolqr/releases/5a13485` remain available. From that directory, run
  `COOLQR_PORT=9491 COOLQR_IMAGE_TAG=5a13485 docker compose -p coolqr up -d --no-build --wait`,
  verify the public page and PNG export, and restore `current` and `.deploy-commit`
  to revision `5a134851ec18efe70d53c3f7093bc90389454dd1`.

### Lime theme rollout (2026-12-02)

- Source: `780f49b9b34fc14116438466aa472aac1329a235`.
  [Application CI](https://github.com/nazmirket/coolqr/actions/runs/46836478384)
  passed. The source archive SHA-256 was
  `ec8ae4a0ac1a5d98c8e4eba6a6613b38eaf131b767984748c3fce37cb50ab66e`.
- The production host built `coolqr-demo:780f49b` (image ID
  `sha256:a8214071a0c908c7a4be668f4e4c17a5a6c0023c6b8639659628e8a5c21c197b`).
  The canary ran both the rollback and candidate images successfully.
  The tested image was promoted at `2026-12-02T07:57:03Z`.
- The public container was healthy, and the deployed favicon, social image,
  and manifest matched the release files. Desktop and 390 px mobile checks
  found no horizontal overflow. The preview honored reduced motion, and a
  512 px Portfolio export matched the previously decoded PNG byte for byte.
- Rollback is `coolqr-demo:80e0d20` from `/opt/coolqr/releases/80e0d20`.
  Use `COOLQR_PORT=9491 COOLQR_IMAGE_TAG=80e0d20 docker compose -p coolqr up -d --no-build --wait`,
  verify HTTPS and export, and restore `current` and `.deploy-commit` to
  `80e0d20493a2a07fe9295b42d4f865c39fc791dd`.
