# Study Hub

**JAKEN STUDIO | Technology. Systems. Intelligence.**

Independent Polish-language educational prototype, adapted from an AI-assisted Google AI Studio project. React / Next.js, TypeScript, KaTeX, IndexedDB and JSZip support a learning dashboard, active recall, study plans, timed practice, answer evaluation and source-note browsing.

**Status: source preview, not a production-ready or official university application.** The public version contains 23 newly authored illustrative exercises, 17 topic notes and no original institutional documents, private exam materials or PDF extracts. No external AI service is used.

## Local usage

Node.js 22 and npm are recommended. A complete dependency installation needs network access. The committed lockfile passed clean installation on macOS with Node.js 24.21.0 and npm 11.19.0.

```bash
npm ci
npm test
npm run typecheck
npm run build
npm run dev
```

Open http://127.0.0.1:3000. To load the example notes use the built-in demonstration archive in Sources. You can download that package and re-import it unchanged. The preview intentionally rejects arbitrary ZIP files rather than attempting untrusted decompression. The archive is generated in memory and its bytes are compared with the built-in package; it is not a general ZIP parser or PDF extractor. No credentials are needed.

## Components

- Study engine: per-subject mastery estimates, sample-size gates, answer checking, spaced review and planning.
- Question workspace: examples, hints and local explanations.
- Simulation view: timed practice, not an official exam or validated prediction of exam results.
- Source index: 17 text notes with real SHA-256 digests for imported demo files.
- Progress storage: browser-local IndexedDB with JSON backup; import validates and replaces attempt records, recomputes outcomes and does not trust imported settings or generated questions.
- Tutor API: local fallback only; the original external provider integration was removed for the public preview.

## Validation and limitations

See [validation](docs/validation.md), [architecture](docs/architecture.md) and [security](SECURITY.md). The domain tests are not an end-to-end browser test. 20/20 tests, full type checking and production build passed on macOS; full and production npm audits reported zero known vulnerabilities. Java console exercises are assessed against expected output, not executed by this application. Rubrics, where used in future extensions, are heuristic, not compilation results. Study readiness is a local learning indicator, not a validated educational assessment. Per-question duration in timed simulations is not measured (stored as zero); timing analytics may include that sentinel. Local progress is editable and not suitable for certification. Some interface paths remain untested.

Substantial AI assistance was used in original development and refactoring. No blanket license for external components is asserted. See [JAKEN STUDIO](https://github.com/jakub-iwaszkiewicz-it/jaken-studio).
