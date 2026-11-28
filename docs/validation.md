# Validation record

2026-11-28, Linux / Node 22.16.0 / TypeScript 5.8.3 / preinstalled JSZip 3.10.1.

- `NODE_PATH="$(npm root -g):/usr/local/slides_js/node_modules" npm test`: 20 passed, 0 failed. Includes synthetic demo archive round trip, tampering/size rejection, arbitrary ZIP rejection, SHA-256 known vector, answer evaluation, subject separation, planning, and progress import.
- `tsc -p tsconfig.engine.json --typeRoots /usr/local/slides_js/node_modules/@types --types node`: passed for domain modules using a temporary local symlink to the preinstalled JSZip package. Symlink excluded from publication.
- TypeScript parser: 23 JS/TS/TSX/MJS/CJS files, zero syntax diagnostics.
- `npm install --offline --ignore-scripts --no-audit --no-fund --package-lock-only`: blocked (ENOTCACHED). No resolved npm lockfile is supplied. Full dependency resolution, linting, application type checking, production build and browser tests remain unverified.

The tests do not execute student Java programs or prove the accuracy of all math explanations, educational metrics or UI behavior. No live AI API was used.
