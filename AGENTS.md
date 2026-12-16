# CoolQR

- `src/index.ts` and the package exports define the public API. Keep the library
  free of runtime dependencies and `encodeQR` usable in Node without a DOM.
  `dist/` is generated. Build the root before installing `demo/`: its `file:..`
  dependency can otherwise contain missing or stale output.
- The demo renders locally. Keep QR text and uploaded logos in the browser and
  out of logs and shared artifacts. Use synthetic inputs for reproductions.
- Preserve the encoded matrix when styling it. Protect function patterns from
  logo placement, keep the four-module quiet zone clear, and respect the
  [documented styling and contrast rules](README.md#api-reference).

Choose [checks](docs/Development.md) for the behavior at risk. For changed QR
output, decode the actual result and compare the exact payload. For demo changes,
exercise the affected journey and recovery from failure. If preview timing changes,
finish an older render last and verify both preview and download stay current.

Use an isolated loopback project for container checks. Publishing to npm and
deploying the website each require authorization for that target.
