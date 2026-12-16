# Developing CoolQR

Use Node 24 (`nvm use`) and the pnpm version in `package.json` (`corepack enable`
if needed). Run commands from the repository root. Each project has its own lockfile.

## Library

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm verify
```

`pnpm verify` lints, rebuilds `dist/` and runs the Node tests. The package test
uses npm and `tar` to check archive contents, load `coolqr` in Node and compile a
strict TypeScript consumer outside the checkout. For a focused iteration, use
`pnpm build` and run the affected test, e.g. `node --test tests/logo.test.cjs`.

### Rendered output

With a current build, run the same browser check as [CI](../.github/workflows/application.yml):

```sh
pnpm exec playwright-core install --only-shell chromium
pnpm test:render
```

Alternatively, point `COOLQR_BROWSER_PATH` at a compatible Chromium executable.
The check renders synthetic QR codes in Canvas, compares jsQR's decoded text to
the input, checks light cells, module centers and quiet zones, and exercises
transparent and broken logos. A transparent image should leave the unbranded
H symbol intact; an explicit `logo.background` requests a rectangular badge.

For changes spanning shapes, finder geometry, ink or pixel rounding, run
`pnpm test:render --full` with `zbarimg` on `PATH` (or set `COOLQR_ZBAR_PATH`).
The extra cases use ZBar when jsQR finds no symbol. A wrong decoded payload
fails. The dense horizontal cases include neighboring sizes because rounding
can break a single size even when both neighbors scan. Dense symbols can also
scan differently with GPU and software rasterization. For a failure, compare
the same cases on the base revision with the same browser, graphics backend
and decoder versions. Digital decoding does not establish camera or print performance.

### Encoder comparison

For changes to matrix construction, download the pinned
[Nayuki TypeScript reference](https://raw.githubusercontent.com/nayuki/QR-Code-generator/8329a7108fc22be3e1eec0a9f9318978579e3621/typescript-javascript/qrcodegen.ts)
outside the checkout. After building, run:

```sh
COOLQR_ENCODER_REFERENCE=/path/to/qrcodegen.ts node scripts/check-encoder-reference.mjs
```

The script verifies the source digest before compiling it. It compares numeric,
alphanumeric, byte and UTF-8/ECI matrices across all versions and correction
levels at CoolQR's chosen mask. It does not independently test mask selection.

## Demo

Build the library first (`pnpm build` suffices). The demo installs a local copy
of the package, so repeat the install after rebuilding the library. If the copy
is stale, add `--force` to the install and restart the dev server.

```sh
pnpm --dir demo install --frozen-lockfile
pnpm --dir demo verify
pnpm test:demo
```

`verify` lints, typechecks and builds. `test:demo` uses the Chromium setup above
and starts the built app on a temporary loopback port. It checks empty-input
recovery, completes an older PNG export last, and decodes the actual Portfolio
download. For interactive work run `pnpm --dir demo dev` and open
[the builder](http://localhost:9393/).

## Local container

Use a local Docker Compose context, an unused loopback port and a unique project
and image tag. This example uses OrbStack; substitute your local context as needed.
Run the commands in the same shell. The image supplies the health check.

```sh
export COOLQR_PORT=9492 # choose a free port
export COOLQR_IMAGE_TAG="coolqr-validation-$(date +%s)-$$"
validate() { docker --context orbstack compose -p "$COOLQR_IMAGE_TAG" "$@"; }
validate config --quiet
validate up -d --build --wait
validate ps
curl -fsS "http://127.0.0.1:$COOLQR_PORT/" -o /dev/null
```

Confirm `web` is healthy and bound only to loopback. On failure inspect
`validate logs web`. Clean up even after a failed check; `ps -a` should be empty.

```sh
validate down
validate ps -a
docker --context orbstack image rm "coolqr-demo:$COOLQR_IMAGE_TAG"
unset COOLQR_PORT COOLQR_IMAGE_TAG
```

## Releases

- **Library:** Before publishing, check the candidate with the library, browser
  and demo gates. Inspect `npm pack --dry-run --json --ignore-scripts` after
  building and retain the `integrity` value. `npm publish` runs `prepublishOnly`
  and `prepack`. Compare the published version and `dist.integrity` to the candidate.
- **Website:** Record the running image ID, tag, source revision, release
  directory, Compose project and port from the target. Keep the previous image
  and directory. Rehearse candidate, rollback and candidate again in isolation.
  Verify image identity, health, HTTP and a decoded download before promoting
  that same image. Recheck over public HTTPS and update `current` and
  `.deploy-commit` to match the verified revision.

For rollback, run from the recorded previous release directory on the authorized
host, with the recorded values. Confirm the tag still resolves to the previous
image ID. Repeat the public checks and restore both revision markers.

```sh
COOLQR_PORT="${port:?}" COOLQR_IMAGE_TAG="${previous_tag:?}" \
  docker compose -p "${project:?}" up -d --no-build --wait
```
