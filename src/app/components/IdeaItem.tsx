import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { COMPONENT_ORDER, PATTERNS } from '../../lib/config';
import type { TitleIdea } from '../../lib/types';
import { selectElementText } from '../clipboard';
import { ScoreExplanation } from './ScoreExplanation';

const PATTERN_LABEL = Object.fromEntries(PATTERNS.map((p) => [p.id, p.label])) as Record<string, string>;

interface IdeaItemProps {
  idea: TitleIdea;
  expanded: boolean;
  onToggle: (id: string) => void;
  /** Copies the title; resolves true on success. */
  onCopy: (idea: TitleIdea) => Promise<boolean>;
}

type CopyStatus = 'idle' | 'copied' | 'failed';
const COPIED_RESET_MS = 2500;

export function IdeaItem({ idea, expanded, onToggle, onCopy }: IdeaItemProps) {
  const { score } = idea;
  const titleId = `title-${idea.id}`;
  const panelId = `explain-${idea.id}`;
  const toggleRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLParagraphElement>(null);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle');

  useEffect(() => {
    if (copyStatus !== 'copied') return;
    const t = window.setTimeout(() => setCopyStatus('idle'), COPIED_RESET_MS);
    return () => window.clearTimeout(t);
  }, [copyStatus]);

  async function copy() {
    const ok = await onCopy(idea);
    setCopyStatus(ok ? 'copied' : 'failed');
    if (!ok) selectElementText(titleRef.current);
  }

  // Escape anywhere in an expanded item (its toggle, Copy button or the panel) collapses the panel.
  function onItemKeyDown(e: KeyboardEvent<HTMLLIElement>) {
    if (e.key === 'Escape' && expanded) {
      e.stopPropagation();
      onToggle(idea.id);
      toggleRef.current?.focus();
    }
  }

  return (
    <li className="idea" onKeyDown={onItemKeyDown}>
      <div className="idea-head">
        <p id={titleId} ref={titleRef} className="idea-title">
          {idea.text}
        </p>
        <p className="idea-total" aria-label={`Total score ${score.total} out of 100`}>
          <span className="idea-total-value">{score.total}</span>
          <span className="idea-total-unit">/100</span>
        </p>
      </div>
      <div className="idea-meta">
        <span className="badge badge-pattern">{PATTERN_LABEL[idea.pattern]}</span>
        {idea.polished && <span className="badge badge-polished">AI-polished</span>}
        <span className={score.overLength ? 'char-count char-count-over' : 'char-count'}>
          {score.characters} characters
          {score.overLength && <strong className="over-flag"> · over 60</strong>}
        </span>
      </div>
      <dl className="subscores">
        {COMPONENT_ORDER.map((cid) => (
          <div key={cid} className="subscore">
            <dt>{score.components[cid].label}</dt>
            <dd>{score.components[cid].value}</dd>
          </div>
        ))}
      </dl>
      <div className="idea-actions">
        <button
          ref={toggleRef}
          type="button"
          className="button button-small"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => onToggle(idea.id)}
        >
          Why this score
        </button>
        <button type="button" className="button button-small" onClick={copy}>
          Copy title
        </button>
        {copyStatus === 'copied' && <span className="copy-ok">Copied</span>}
      </div>
      {copyStatus === 'failed' && (
        <p className="copy-error">
          Couldn’t copy automatically. The title is selected: press Ctrl+C (or ⌘C) to copy it.
        </p>
      )}
      {/* Mounted only when expanded (research R12). */}
      {expanded && <ScoreExplanation id={panelId} labelledBy={titleId} score={score} />}
    </li>
  );
}
