import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { sourceClone, sameBytes } from '../lib/sourceClone';
const SourceWorkbookPreview = lazy(() => import('./SourceWorkbookPreview'));

export function SourceClone() {
  const [copy, setCopy] = useState<Awaited<ReturnType<typeof sourceClone>> & { name: string; url: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState<string>('');
  const generation = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [pickerHint, setPickerHint] = useState(false);
  useEffect(() => () => { if (copy) URL.revokeObjectURL(copy.url); }, [copy]);
  async function load(file?: File) {
    const request = ++generation.current;
    setCopy(null); setError(''); setVerified('');
    if (!file) { setBusy(false); return; }
    if (!/\.xlsx$/i.test(file.name)) { setError('Please choose an .xlsx file.'); setBusy(false); return; }
    setBusy(true);
    try {
      const result = await sourceClone(await file.arrayBuffer());
      if (request === generation.current) setCopy({ ...result, name: file.name.replace(/\.xlsx$/i, '') + '_unchanged.xlsx', url: URL.createObjectURL(result.blob) });
    } catch (e) { if (request === generation.current) setError(e instanceof Error ? e.message : 'Unable to read workbook.'); }
    finally { if (request === generation.current) setBusy(false); }
  }
  async function check(file?: File) {
    if (!file || !copy) return;
    const request = generation.current;
    try {
      const matches = sameBytes(copy.bytes, await file.arrayBuffer());
      if (request === generation.current) setVerified(matches ? 'Downloaded file matches the original byte for byte.' : 'The selected file differs from the original.');
    } catch { if (request === generation.current) setVerified('Could not read the selected download.'); }
  }
  return <section className="max-w-4xl mx-auto rounded-xl border border-slate-300 bg-white p-6 space-y-4">
    <h2 className="text-xl font-bold">Step 1: Verify the unchanged source</h2>
    <p>Choose the original Chinese XLSX to make an unchanged copy. This step runs in your browser and uses no AI requests.</p>
    <div className={`rounded-xl border-2 border-dashed p-6 ${dragging ? 'border-blue-700 bg-blue-50' : 'border-slate-400'}`}
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); if (!busy) void load(e.dataTransfer.files?.[0]); }}>
      <p className="font-semibold">Drag your Chinese .xlsx file here from Finder</p>
      <p className="my-3">Or use the button below to choose a file.</p>
      <input ref={fileInput} aria-label="Original Chinese workbook" className="sr-only" type="file" accept=".xlsx" disabled={busy} onChange={e => { void load(e.target.files?.[0]); e.target.value = ''; }} />
      <button type="button" disabled={busy} className="rounded bg-blue-900 px-5 py-3 text-white cursor-pointer disabled:opacity-50" onClick={() => { setPickerHint(true); fileInput.current?.click(); }}>Choose original Excel file</button>
      {pickerHint && <p role="status" className="mt-3 text-sm">If the file window does not open, drag the file here from Finder. You can also open this same address in Safari or Chrome.</p>}
    </div>
    {busy && <p role="status">Checking workbook…</p>}
    {error && <p role="alert" className="text-red-800">{error}</p>}
    {copy && <>
      <p role="status">Unchanged copy verified: {copy.sheets} sheets, {copy.media} media files, {copy.formulas} formula cells, {copy.mergedCells} merged ranges.</p>
      <a className="inline-block rounded bg-blue-900 px-4 py-2 text-white" href={copy.url} download={copy.name}>Download unchanged Excel</a>
      <label className="block">Check the downloaded copy against the original
        <input className="block mt-2" type="file" accept=".xlsx" onChange={e => void check(e.target.files?.[0])} />
      </label>
      {verified && <p role="status">{verified}</p>}
      <details><summary>File identity</summary><p className="break-all">SHA-256: {copy.sha256}</p><p>{copy.bytes.byteLength.toLocaleString()} bytes</p></details>
      <Suspense fallback={<p>Loading workbook viewer…</p>}><SourceWorkbookPreview bytes={copy.bytes} /></Suspense>
    </>}
    <p className="text-sm text-slate-600">This verifies the Excel file, including its original images and formatting. Website visual preview has not yet been verified. No Area prompts have run.</p>
  </section>;
}
