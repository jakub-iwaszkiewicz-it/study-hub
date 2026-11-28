# Architecture

```text
Next.js UI -> Question bank + topic notes
           -> Study engine -> attempts / review plan
           -> Browser storage -> local progress JSON
           -> Demo package generator -> byte equality gate -> note index
           -> Local tutor explanation (no external calls)
```

The public corpus is built in source from independent examples. Import accepts a byte-identical demo archive, reconstructing the known records without parsing unknown payloads. This is a deliberately narrow security boundary, not a feature-complete document importer. The original general PDF and nested ZIP handling is not shipped.

Answer evaluation uses exact console text for Java output and limited formatting normalization for mathematics. It does not implement a symbolic algebra solver or Java compiler. The study engine separates subjects and distinguishes assisted from independent attempts; its confidence labels are heuristics, not validated probabilities. Local persistence and UI require browser validation.
