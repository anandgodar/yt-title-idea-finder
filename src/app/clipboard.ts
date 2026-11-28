// Clipboard with a manual-copy fallback (research R8).

export async function copyText(text: string): Promise<{ ok: boolean }> {
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return { ok: false };
    await navigator.clipboard.writeText(text);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** Selects the text of `el` so the user can press Ctrl/Cmd+C. */
export function selectElementText(el: HTMLElement | null): void {
  if (!el) return;
  try {
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);
  } catch {
    // Nothing more we can do; the inline error already explains the failure.
  }
}
