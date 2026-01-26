# tsd & CI Best Practices for just-storage-node-sdk ✅

This document collects what I found, recommended best practices, and the concrete
changes I applied to make `tsd` and CI reliable across Node 24/25 and Yarn 4.12.0
(Corepack-managed).

---

## TL;DR ✨

- tsd tests should validate the *published `.d.ts`* (`dist/index.d.ts`).
  Test files should import from the package root (not `src`).
- Configure `tsd` in `package.json` (typings, test directory, compilerOptions).
  This ensures `tsd` sees required Node and DOM types.
- Use Corepack to enforce Yarn 4.12.0 in CI. On Node 25 install `corepack` if missing
  and run `corepack prepare yarn@4.12.0 --activate`.
- Cache Corepack and Yarn caches in GitHub Actions. Optionally commit a
  `.ci/corepack-yarn-4.12.0.tgz` fallback for offline CI.
- Use `expectError()`/`expectType()` from `tsd` (not `@ts-expect-error`) for type assertions.

---

## What I changed in the repository (summary) ✅

- Removed an unused `tsd.json` that did not affect `tsd` behavior.
- Updated `test-d/*.test-d.ts` to import types from package root (for
  example `import type { StorageClient } from '..';`) so tests validate
  `dist/index.d.ts`.
- Added `tsd.compilerOptions` in `package.json` with `types` (node, tsd) and `lib` (ES2024, DOM, DOM.Iterable).
- Replaced `@ts-expect-error` lines in `.test-d.ts` with `expectError(...)` assertions.
- CI: continued using Corepack; added Corepack install fallback and caching patterns.

---

## Best practices (details) 🔧

### tsd (type contract tests)

- Purpose: `tsd` tests your shipped `.d.ts` files. It reads config from
  `package.json` under the `tsd` field or uses a `tsconfig.json` in-project.
- Always test *the emitted `.d.ts` files* (these are what users consume).
  Make `.test-d.ts` files import from package root (e.g. `'..'`), not `src`.
- Use `expectType`, `expectAssignable`, `expectError`, etc.
  Avoid `@ts-expect-error` comments inside tsd test files.
- If your `.d.ts` references platform/host types such as Node's
  `Readable`, or web APIs like `ReadableStream`, `Response`, `AbortSignal`,
  ensure `tsd` is configured to include the needed libs and types.

Suggested `package.json` snippet:

```json
"tsd": {
  "typings": "dist/index.d.ts",
  "directory": "test-d",
  "compilerOptions": {
    "lib": ["ES2024", "DOM", "DOM.Iterable"],
    "types": ["node", "tsd"]
  }
}
```

Notes:

- `types: ["node"]` ensures `node:stream` and Buffer types are available.

- `types: ["tsd"]` makes `tsd` module type definitions available inside tests.
- `lib: ["DOM","DOM.Iterable"]` provides `ReadableStream`, `Response`,
  `AbortSignal` types when your d.ts uses web-streams/Fetch types.

### TypeScript config (general tips)

- Keep `declaration: true` so you always emit `.d.ts` for the public API.

- Choose `lib` and `types` carefully — `tsd` needs the same types your `.d.ts` references.

- `skipLibCheck` speeds builds but may hide cross-`@types` issues; use cautiously.

- Pick `moduleResolution` to match your packaging (`Bundler`, `node16`, or `nodenext`).

### Corepack / Yarn in CI

- Use Corepack to guarantee Yarn v4.x in CI.
  Prefer `corepack enable && corepack prepare yarn@4.12.0 --activate`.
- Node 25 does not bundle Corepack by default.
  Detect that in CI and run `npm install -g corepack` when missing.
- Cache Corepack directory and Yarn cache:
  - Corepack cache: `~/.cache/node/corepack`
  - Yarn cache: `.yarn/cache`
- Use `corepack yarn@4.12.0 install --immutable` to get deterministic installs in CI.
- Optional offline resilience: generate a tarball with
  `corepack pack -o .ci/corepack-yarn-4.12.0.tgz` and use
  `corepack install -g --cache-only .ci/corepack-yarn-4.12.0.tgz` when CI has
  no external network access.

Example CI snippet (health-check + prepare):

```bash
URL=https://repo.yarnpkg.com/4.12.0/packages/yarnpkg-cli/bin/yarn.js
if curl -sSfI "$URL"; then
  corepack enable && corepack prepare yarn@4.12.0 --activate
else
  if [ -f .ci/corepack-yarn-4.12.0.tgz ]; then
    corepack install -g --cache-only .ci/corepack-yarn-4.12.0.tgz
  fi
fi
```

### Caching in GitHub Actions

- Use `actions/cache@v4` or `v5` to cache Corepack and `.yarn/cache`.

- Use keys that include `hashFiles('**/yarn.lock')` to regenerate cache when dependencies change.
- Do not rely on cache hits for correctness; always run `install` step and make it idempotent.

### Repro & Debug commands (local)

- Build package and d.ts:
  `corepack yarn@4.12.0 build`

- Run tsd locally:
  `corepack yarn@4.12.0 check:tsd` (or `npx tsd` after `npm i -D tsd`)

- If tsd can't resolve a type, inspect `tsd` compilerOptions and your `dist/*.d.ts` imports.

---

## Git & GPG signing (what we did)

- Generated an Ed25519 GPG key and installed it in a secure
  `GNUPGHOME` (for example `~/.gnupg-machine`) with strict permissions.
- Uploaded the public key to GitHub and configured git globally: set
  `user.signingkey`, `commit.gpgsign true`, and `gpg.homedir`.
- Use `git commit -S` for signed commits and verify with
  `git log --show-signature` or the GitHub commit API.

Tip: Keep your `GNUPGHOME` out of backups and give it `0700` perms.

---

## Troubleshooting tips ⚠️

- If `tsd` reports "Cannot find module node:stream": make sure `@types/node`
  is installed and `tsd.compilerOptions.types` includes `node`.

- If `ReadableStream` / `Response` / `AbortSignal` are missing: add DOM libs to
  `tsd.compilerOptions.lib` or adjust your `.d.ts` to avoid requiring DOM types.

- If CI Yarn install fails on Node 25: ensure `corepack` is present in the
  runner or run `npm i -g corepack` before enabling/preparing yarn.

- If workflow cache fails: confirm `actions/cache` version compatibility with
  your runner (see `actions/cache` docs).

---

## Links / References (official docs) 📚

- tsd: <https://github.com/tsdjs/tsd> (readme & config examples)
- Corepack: <https://github.com/nodejs/corepack> (usage, pack/install)
- Yarn docs (v4/berry): <https://yarnpkg.com/getting-started/usage>
- TypeScript tsconfig lib/types reference: <https://www.typescriptlang.org/tsconfig>
- GitHub Actions cache: <https://github.com/actions/cache>

---

If you'd like, I can add a short checklist file like
`.github/ISSUE_TEMPLATE/ci-type-checks.md` or a CI snippet doc in `.github/` with
copy-pasteable steps for other repos. Want me to add that too? 💡
