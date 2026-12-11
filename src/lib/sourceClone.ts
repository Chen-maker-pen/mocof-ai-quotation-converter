import JSZip from 'jszip';

export async function sourceClone(input: ArrayBuffer) {
  const bytes = input.slice(0);
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
  if (!zip.file('xl/workbook.xml') || !zip.file('[Content_Types].xml')) {
    throw new Error('Choose an Excel XLSX workbook.');
  }
  const entries = Object.values(zip.files).filter(entry => !entry.dir);
  const sheets = entries.filter(entry => /^xl\/worksheets\/[^/]+\.xml$/.test(entry.name));
  let formulas = 0, mergedCells = 0;
  for (const sheet of sheets) {
    const xml = await sheet.async('string');
    formulas += (xml.match(/<f(?:\s|>)/g) || []).length;
    mergedCells += (xml.match(/<mergeCell\s/g) || []).length;
  }
  const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
  // Never serialize the parsed ZIP: the download must retain the original bytes.
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (!sameBytes(bytes, await blob.arrayBuffer())) throw new Error('Copy verification failed.');
  return { blob, bytes, sha256, sheets: sheets.length, formulas, mergedCells,
    media: entries.filter(entry => entry.name.startsWith('xl/media/')).length };
}

export function sameBytes(a: ArrayBuffer, b: ArrayBuffer): boolean {
  if (a.byteLength !== b.byteLength) return false;
  const left = new Uint8Array(a), right = new Uint8Array(b);
  return left.every((value, index) => value === right[index]);
}
