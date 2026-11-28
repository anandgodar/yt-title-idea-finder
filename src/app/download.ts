// Browser download of the CSV (research R7). Adds the UTF-8 BOM so spreadsheet apps detect UTF-8.
const BOM = '﻿';

export function downloadCsv(csv: string, fileName: string): { ok: boolean } {
  let url: string | null = null;
  try {
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8' });
    url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return { ok: true };
  } catch {
    return { ok: false };
  } finally {
    // Revoke on the next tick so the browser has started the download.
    if (url) {
      const u = url;
      setTimeout(() => URL.revokeObjectURL(u), 0);
    }
  }
}
