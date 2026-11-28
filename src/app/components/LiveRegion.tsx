interface LiveRegionProps {
  message: string;
  /** Changes on every announcement so identical consecutive messages are re-announced. */
  nonce?: number;
}

/** The single polite live region at the app root (contracts/ui-contract.md "Live region"). */
export function LiveRegion({ message, nonce = 0 }: LiveRegionProps) {
  return (
    <div role="status" aria-live="polite" className="visually-hidden">
      {/* Re-mounting the span on each nonce makes screen readers announce repeats. */}
      <span key={nonce}>{message}</span>
    </div>
  );
}
