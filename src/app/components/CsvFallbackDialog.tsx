import { useEffect, useId, useRef, type RefObject } from 'react';

interface CsvFallbackDialogProps {
  csv: string | null;
  fileName: string;
  onClose: () => void;
  /** Focus returns here when the dialog closes. */
  returnFocusTo: RefObject<HTMLButtonElement | null>;
}

/** Shown when the download is blocked: the CSV in a read-only textarea for manual copying. */
export function CsvFallbackDialog({ csv, fileName, onClose, returnFocusTo }: CsvFallbackDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (csv !== null && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (csv === null && dialog.open) {
      dialog.close();
    }
  }, [csv]);

  function close() {
    onClose();
    returnFocusTo.current?.focus();
  }

  return (
    <dialog
      ref={ref}
      className="csv-dialog"
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <h2 id={`${id}-title`}>Copy your CSV</h2>
      <p>The download was blocked. Copy the text below and save it as {fileName}.</p>
      <label htmlFor={`${id}-csv`}>CSV text</label>
      <textarea id={`${id}-csv`} readOnly value={csv ?? ''} rows={10} onFocus={(e) => e.currentTarget.select()} />
      <div className="csv-dialog-actions">
        <button type="button" className="button button-primary" onClick={close}>
          Close
        </button>
      </div>
    </dialog>
  );
}
