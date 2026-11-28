# Validation record

2026-11-28, Linux / Node 22.16.0 / TypeScript 5.8.3 / preinstalled JSZip 3.10.1.

- `NODE_PATH="$(npm root -g):/usr/local/slides_js/node_modules" npm test`: 20 passed, 0 failed. Includes synthetic demo archive round trip, tampering/size rejection, arbitrary ZIP rejection, SHA-256 known vector, answer evaluation, subject separation, planning, and progress import.
- `tsc -p tsconfig.engine.json --typeRoots /usr/local/slides_js/node_modules/@types --types node`: passed for domain modules using a temporary local symlink to the preinstalled JSZip package. Symlink excluded from publication.
- TypeScript parser: 23 JS/TS/TSX/MJS/CJS files, zero syntax diagnostics.
- `npm install --offline --ignore-scripts --no-audit --no-fund --package-lock-only`: blocked (ENOTCACHED). No resolved npm lockfile is supplied. Full dependency resolution, linting, application type checking, production build and browser tests remain unverified.

The tests do not execute student Java programs or prove the accuracy of all math explanations, educational metrics or UI behavior. No live AI API was used.

## 2026-11-28 | Local macOS validation (supersedes earlier blocked checks)

Environment: Apple Silicon macOS workstation, Node.js 24.21.0, npm 11.19.0, Git 2.54.0, OpenJDK 27. Results supplied by the project owner from local terminal logs. The tested source baseline was `36d08f3c90550235645744cb052719f62363a11e` plus the exact dependency manifests included in this update.

- `npm ci --no-fund`: PASS.
- `npm test`: 20 passed, 0 failed, 0 skipped.
- `npm run typecheck`: PASS (TypeScript no-emit check).
- `npm run build`: PASS.
- PostCSS pinned to 8.5.34 with a global override; typography selector parser resolved to 6.1.6 or compatible patched version. Next.js 15.5.29 built successfully; build skipped linting. Full and production npm audits reported zero known vulnerabilities.

Installation-script coverage warnings remain; no blanket approval was applied. A zero-finding npm audit is a point-in-time dependency check, not a comprehensive security assessment. Browser interaction, runtime HTTP integration, external services and production deployment remain unverified. Linux/Windows clean-install reproducibility has not been demonstrated by this macOS run.
