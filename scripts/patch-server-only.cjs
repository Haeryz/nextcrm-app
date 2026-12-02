// Preload shim for ad-hoc tsx scripts that import server modules marked with
// `import "server-only"` (e.g. scripts/render-purchase-order-pdf-sample.tsx).
// `server-only` is a Next.js build-time guard that is not resolvable under
// pnpm outside of Next, so rewrite it to the same no-op mock Jest uses.
const Module = require("node:module");
const path = require("node:path");

const mockPath = path.resolve(__dirname, "..", "__mocks__", "server-only.ts");
const originalResolveFilename = Module._resolveFilename;

Module._resolveFilename = function (request, ...rest) {
  if (request === "server-only") {
    // eslint-disable-next-line no-param-reassign
    request = mockPath;
  }
  return originalResolveFilename.call(this, request, ...rest);
};
