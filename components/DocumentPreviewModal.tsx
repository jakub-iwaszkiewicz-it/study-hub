'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  FileCode,
  FileText,
  X,
} from 'lucide-react';
import { ContentIndexPage, MaterialItem } from '@/lib/types';
import {
  CANONICAL_AM_MATERIALS,
  CANONICAL_NESTED_JAVA_MATERIALS,
  CANONICAL_PPJ_MATERIALS,
} from '@/lib/curriculum';
import { buildCanonicalContentIndex } from '@/lib/zip-importer';
import { MathFormula } from './MathFormula';

interface DocumentPreviewModalProps {
  sourceId: string | null;
  initialPage: number;
  materials: MaterialItem[];
  contentIndex: ContentIndexPage[];
  onClose: () => void;
}

export function DocumentPreviewModal({
  sourceId,
  initialPage,
  materials,
  contentIndex,
  onClose,
}: DocumentPreviewModalProps) {
  const modalKey = `${sourceId ?? 'none'}:${initialPage || 1}`;
  const [pageByKey, setPageByKey] = useState<Record<string, number>>({});
  const currentPage = pageByKey[modalKey] ?? (initialPage || 1);
  const setCurrentPage = (updater: (prev: number) => number) => {
    setPageByKey((prev) => ({
      ...prev,
      [modalKey]: updater(prev[modalKey] ?? (initialPage || 1)),
    }));
  };

  if (!sourceId) return null;

  const allKnownMaterials: MaterialItem[] =
    materials.length > 0
      ? materials
      : [
          ...CANONICAL_PPJ_MATERIALS,
          ...CANONICAL_AM_MATERIALS,
          ...CANONICAL_NESTED_JAVA_MATERIALS,
        ].map((m) => ({ ...m, sha256: 'not-calculated' }));

  const material =
    allKnownMaterials.find((m) => m.id === sourceId) ??
    allKnownMaterials.find((m) => m.filename === sourceId);

  if (!material) return null;

  const effectiveIndex =
    contentIndex.length > 0 ? contentIndex : buildCanonicalContentIndex();

  const documentPages = effectiveIndex
    .filter((p) => p.sourceId === material.id)
    .sort((a, b) => a.pageNumber - b.pageNumber);

  const maxPage = Math.max(1, material.pageCount || documentPages.length || 1);
  const safePage = Math.min(Math.max(1, currentPage), maxPage);

  const pageData = documentPages.find((p) => p.pageNumber === safePage);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-preview-title"
    >
      <div className="w-full max-w-3xl rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            {material.type === 'JAVA' ? (
              <FileCode className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            ) : (
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h2
                id="doc-preview-title"
                className="text-base font-semibold truncate"
              >
                {material.subject} · {material.filename}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Ścieżka: <span className="font-mono">{material.path}</span> · Rola:{' '}
                {material.roleLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij podgląd dokumentu"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role & Verification Banner */}
        {material.roleWarning && (
          <div className="px-6 py-3 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>{material.roleWarning}</span>
          </div>
        )}

        {pageData && !pageData.mathVerified && (
          <div className="px-6 py-3 bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-900/60 flex items-start gap-2.5 text-xs text-red-900 dark:text-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <div>
              <strong>WYMAGA WERYFIKACJI:</strong> Wyodrębniony tekst matematyczny na tej
              notatce może wymagać dodatkowej weryfikacji.
              Strona została automatycznie wykluczona z ocenianych testów.
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {material.type === 'JAVA' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Oryginalny plik źródłowy JAVA (tylko do odczytu — bez wykonywania)</span>
                {material.parentArchive && (
                  <span className="font-mono">
                    Wyodrębniono z: {material.parentArchive}
                  </span>
                )}
              </div>
              <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto border border-slate-800">
                {material.javaSourceCode ?? '// Brak treści pliku .java'}
              </pre>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                  Podgląd notatki: <strong>Strona {safePage}</strong> z{' '}
                  <strong>{maxPage}</strong>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {pageData?.mathVerified !== false ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Notatka demonstracyjna
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      WYMAGA WERYFIKACJI
                    </span>
                  )}
                </div>
              </div>

              {/* Simulated note preview & Indexed Text */}
              <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
                  <span>
                    DOKUMENT: {material.filename} (STRONA {safePage}/{maxPage})
                  </span>
                  <span>{material.sha256 === 'not-calculated' ? 'SHA-256: nie obliczono' : `SHA-256: ${material.sha256.slice(0,12)}…`}</span>
                </div>

                <div className="text-sm leading-relaxed whitespace-pre-line text-slate-800 dark:text-slate-200">
                  {pageData?.text ??
                    `[${material.filename} — Strona ${safePage}/${maxPage}] Brak treści notatki.`}
                </div>

                {pageData?.latexFormulas && pageData.latexFormulas.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Renderowanie wzorów matematycznych (KaTeX) ze strony {safePage}:
                    </div>
                    {pageData.latexFormulas.map((latex, i) => (
                      <div
                        key={i}
                        className="p-3 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                      >
                        <MathFormula latex={latex} block />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Page Controls */}
        <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40">
          {material.type !== 'JAVA' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Poprzednia strona
              </button>
              <span className="text-xs font-mono tabular-nums px-2">
                {safePage} / {maxPage}
              </span>
              <button
                type="button"
                disabled={safePage >= maxPage}
                onClick={() => setCurrentPage((p) => Math.min(maxPage, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Następna strona
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="text-xs text-slate-500">Plik pojedynczy (.java)</div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
          >
            Zamknij podgląd
          </button>
        </div>
      </div>
    </div>
  );
}
