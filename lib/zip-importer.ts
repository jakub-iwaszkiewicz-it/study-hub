import JSZip from 'jszip';
import { CANONICAL_PPJ_MATERIALS, CANONICAL_AM_MATERIALS, DEMO_PAGES } from './curriculum';
import type { ContentIndexPage, CorpusStats, MaterialItem } from './types';

// Public preview supports the exact built-in demo package only. Untrusted archives are never decompressed.
export const MAX_ARCHIVE_BYTES = 256 * 1024;
export function isIgnoredMacOrSystemEntry(path: string): boolean {
  return path.replace(/\\/g, '/').split('/').some(p => p === '__MACOSX' || p === '.DS_Store' || p.startsWith('._') || p === 'Thumbs.db');
}
export function isUnsafeArchivePath(path: string): boolean {
  const normalized = path.replace(/\\/g, '/');
  return normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized) || normalized.split('/').includes('..') || normalized.includes('\0');
}
export async function computeSha256Hex(input: string | Uint8Array): Promise<string> {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  if (!globalThis.crypto?.subtle) throw new Error('Web Crypto SHA-256 is unavailable.');
  const hash = await globalThis.crypto.subtle.digest('SHA-256', Uint8Array.from(bytes));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('');
}
export function buildCanonicalContentIndex(): ContentIndexPage[] {
  return DEMO_PAGES.map(p => ({...p}));
}
async function demoMaterials(): Promise<MaterialItem[]> {
  return Promise.all([...CANONICAL_PPJ_MATERIALS,...CANONICAL_AM_MATERIALS].map(async m => ({...m,sha256:await computeSha256Hex(DEMO_PAGES.find(p=>p.sourceId===m.id)!.text)})));
}
export async function buildReferenceMaterialsZipUint8Array(): Promise<Uint8Array> {
  const zip = new JSZip();
  const opts = {date: new Date('2020-01-01T00:00:00Z'), createFolders:false};
  const materials = await demoMaterials();
  zip.file('manifest.json', JSON.stringify({schemaVersion:1,kind:'study-hub-demo',files:materials}), opts);
  zip.file('content_index.json', JSON.stringify(DEMO_PAGES), opts);
  for(const m of materials) zip.file(m.path, DEMO_PAGES.find(p=>p.sourceId===m.id)!.text, opts);
  return zip.generateAsync({type:'uint8array',compression:'STORE',platform:'DOS'});
}
export interface ZipImportResult { stats: CorpusStats; materials: MaterialItem[]; contentIndex: ContentIndexPage[] }
export async function parseAndValidateMaterialsZip(data: ArrayBuffer | Uint8Array, onProgress?: (message:string, percent:number)=>void): Promise<ZipImportResult> {
  if(data.byteLength > MAX_ARCHIVE_BYTES) throw new Error('Pakiet przekracza limit 256 KiB.');
  onProgress?.('Sprawdzanie pakietu demonstracyjnego...',30);
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const expected = await buildReferenceMaterialsZipUint8Array();
  if(bytes.length !== expected.length || bytes.some((v,i)=>v!==expected[i])) throw new Error('Obsługiwany jest wyłącznie niezmodyfikowany pakiet demonstracyjny tej wersji. Nie rozpakowano pliku.');
  const materials = await demoMaterials();
  const contentIndex = buildCanonicalContentIndex();
  onProgress?.('Pakiet demonstracyjny zweryfikowany.',100);
  return {materials,contentIndex,stats:{isImported:true,importMode:'MANIFEST',importedAt:new Date().toISOString(),totalOriginalSources:materials.length,ppjSourcesCount:materials.filter(m=>m.subject==='PPJ').length,amSourcesCount:materials.filter(m=>m.subject==='AM').length,indexedPagesCount:contentIndex.length,nestedJavaCount:0,warnings:['Dane demonstracyjne, nie materiały uczelni. Nie wykonano ekstrakcji PDF.']}};
}
