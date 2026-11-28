'use client';

import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileArchive,
  FileCode,
  FileText,
  FolderArchive,
  Search,
  Upload,
} from 'lucide-react';
import { buildReferenceMaterialsZipUint8Array } from '@/lib/zip-importer';
import { ContentIndexPage, CorpusStats, MaterialItem } from '@/lib/types';

interface SourcesViewProps {
  corpusStats: CorpusStats;
  materials: MaterialItem[];
  contentIndex: ContentIndexPage[];
  isImporting: boolean;
  importProgressMsg: string;
  importPercent: number;
  importError: string | null;
  onUploadZipFile: (file: File) => void;
  onLoadReferenceArchive: () => void;
  onOpenPreview: (sourceId: string, pageNumber: number) => void;
}

export function SourcesView({
  corpusStats,
  materials,
  contentIndex,
  isImporting,
  importProgressMsg,
  importPercent,
  importError,
  onUploadZipFile,
  onLoadReferenceArchive,
  onOpenPreview,
}: SourcesViewProps) {
  const [filterTab, setFilterTab] = useState<'ALL' | 'PPJ' | 'AM' | 'NESTED'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      if (filterTab === 'PPJ' && (item.subject !== 'PPJ' || item.isNestedJava)) {
        return false;
      }
      if (filterTab === 'AM' && item.subject !== 'AM') {
        return false;
      }
      if (filterTab === 'NESTED' && !item.isNestedJava) {
        return false;
      }
      if (filterTab === 'ALL' && item.isNestedJava) {
        // Show all including nested, or keep original 17 clear
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.filename.toLowerCase().includes(q) ||
        item.roleLabel.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q)
      );
    });
  }, [materials, filterTab, searchQuery]);

  const matchingPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return contentIndex
      .filter(
        (p) =>
          (filterTab === 'ALL' ||
            filterTab === 'NESTED' ||
            p.subject === filterTab) &&
          (p.text.toLowerCase().includes(q) || p.filename.toLowerCase().includes(q))
      )
      .slice(0, 20);
  }, [contentIndex, searchQuery, filterTab]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onUploadZipFile(file);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Import Box */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Repozytorium Źródeł i Indeks Materiałów (PPJ + AM)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Obsługiwany jest wyłącznie niezmodyfikowany pakiet demonstracyjny: <span className="font-mono">study-hub-demo.zip</span> ; porównanie bajtów przed zapisem do IndexedDB.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors">
              <Upload className="w-4 h-4" />
              <span>IMPORTUJ MATERIAŁY PPJ + AM (.ZIP)</span>
              <input
                type="file"
                accept=".zip,application/zip"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadZipFile(f);
                }}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={onLoadReferenceArchive}
              disabled={isImporting}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <FileArchive className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Wczytaj pakiet referencyjny ZIP (17 notatek demonstracyjnych)</span>
            </button>
            <button type="button" className="px-4 py-2 rounded-lg border text-xs" onClick={async () => {
              try {
                setDownloadError(null);
                const bytes = await buildReferenceMaterialsZipUint8Array();
                const url = URL.createObjectURL(new Blob([Uint8Array.from(bytes)], {type:'application/zip'}));
                const link = document.createElement('a'); link.href = url; link.download = 'study-hub-demo.zip'; link.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              } catch { setDownloadError('Nie udało się przygotować pakietu.'); }
            }}>Pobierz pakiet demo ZIP</button>
            {downloadError && <span role="alert">{downloadError}</span>}
          </div>
        </div>

        {/* Drag and Drop Area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`p-5 rounded-xl border-2 border-dashed transition-colors flex flex-col sm:flex-row items-center justify-between gap-4 ${
            isDragging
              ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
              : 'border-slate-300 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50'
          }`}
        >
          <div className="flex items-center gap-3">
            <FolderArchive className="w-8 h-8 text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="text-xs space-y-0.5">
              <div className="font-semibold text-slate-900 dark:text-white">
                Przeciągnij i upuść plik study-hub-demo.zip tutaj
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Tylko oryginalny pakiet demonstracyjny tej wersji. Inne archiwa są odrzucane bez rozpakowywania. Ponowny import nie duplikuje notatek.
              </div>
            </div>
          </div>

          {isImporting && (
            <div className="text-xs font-mono text-blue-600 dark:text-blue-400 shrink-0">
              {importProgressMsg} ({importPercent}%)
            </div>
          )}
        </div>

        {importError && (
          <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{importError}</span>
          </div>
        )}

        {/* Verification Summary Metrics */}
        {corpusStats.isImported ? (
          <div
            data-testid="corpus-import-summary"
            className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2"
          >
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Notatki łącznie
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                {corpusStats.totalOriginalSources}
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Źródła PPJ
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-0.5">
                {corpusStats.ppjSourcesCount}
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Źródła AM
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                {corpusStats.amSourcesCount}
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Zaindeksowane notatki
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                {corpusStats.indexedPagesCount}
              </div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Zagnieżdżone JAVA (nieobsługiwane w demo)
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                {corpusStats.nestedJavaCount}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-4 flex-wrap">
            <span>
              <strong>Status korpusu:</strong> Materiały nie zostały jeszcze zaimportowane do IndexedDB (0 / 17 plików). Kliknij „IMPORTUJ MATERIAŁY PPJ + AM (.ZIP)” lub wczytaj pakiet referencyjny.
            </span>
          </div>
        )}

        {corpusStats.warnings.length > 0 && (
          <div className="space-y-1.5">
            {corpusStats.warnings.map((w, idx) => (
              <div
                key={idx}
                className="text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      {materials.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {[
                { id: 'ALL', label: `Wszystkie (${corpusStats.totalOriginalSources} + ${corpusStats.nestedJavaCount})` },
                { id: 'PPJ', label: `PPJ (${corpusStats.ppjSourcesCount})` },
                { id: 'AM', label: `AM (${corpusStats.amSourcesCount})` },
                { id: 'NESTED', label: `Zagnieżdżone JAVA (${corpusStats.nestedJavaCount})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterTab(t.id as typeof filterTab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    filterTab === t.id
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 max-w-md min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Szukaj pliku lub frazy w notatkach demonstracyjnych..."
                aria-label="Szukaj w materiałach i indeksie stron"
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Search Matches in demo index */}
          {matchingPages.length > 0 && (
            <div className="space-y-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Wyniki w treści notatek ({matchingPages.length}):
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {matchingPages.map((pg) => (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() => onOpenPreview(pg.sourceId, pg.pageNumber)}
                    className="text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 bg-slate-50 dark:bg-slate-950/60 transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-semibold text-blue-600 dark:text-blue-400">
                        {pg.subject} · {pg.filename} · Strona {pg.pageNumber}
                      </span>
                      {!pg.mathVerified && (
                        <span className="text-red-600 dark:text-red-400 font-bold">
                          WYMAGA WERYFIKACJI
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {pg.text}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Materials Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3">Przedmiot</th>
                  <th className="py-2.5 px-3">Plik źródłowy</th>
                  <th className="py-2.5 px-3">Rola dydaktyczna i uwagi o zakresie</th>
                  <th className="py-2.5 px-3 text-right">Strony</th>
                  <th className="py-2.5 pl-3 text-right">Akcja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {filteredMaterials.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 pr-3 font-mono font-semibold">
                      <span
                        className={
                          item.subject === 'PPJ'
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {item.subject}
                      </span>
                      {item.isNestedJava && (
                        <span className="ml-1.5 text-amber-600 dark:text-amber-400 font-normal">
                          (nested)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-900 dark:text-slate-100">
                      <div className="flex items-center gap-1.5">
                        {item.type === 'JAVA' ? (
                          <FileCode className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span>{item.filename}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                      <div>{item.roleLabel}</div>
                      {item.roleWarning && (
                        <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                          {item.roleWarning}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {item.pageCount}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenPreview(item.id, 1)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Otwórz</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
