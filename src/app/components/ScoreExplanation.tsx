import { COMPONENT_ORDER } from '../../lib/config';
import type { ScoreBreakdown } from '../../lib/types';

interface ScoreExplanationProps {
  id: string;
  /** id of the element holding the idea's title; labels the region. */
  labelledBy: string;
  score: ScoreBreakdown;
}

/** "Why this score" panel: value, rule, evidence and checks per component, plus the formula. */
export function ScoreExplanation({ id, labelledBy, score }: ScoreExplanationProps) {
  return (
    // tabIndex -1: clicking into the panel focuses it, so Escape works from inside it.
    <div id={id} role="region" aria-labelledby={labelledBy} className="explanation" tabIndex={-1}>
      <ul className="explanation-rows">
        {COMPONENT_ORDER.map((cid) => {
          const c = score.components[cid];
          return (
            <li key={cid} className="explanation-row">
              <h3 className="explanation-heading">
                <span>{c.label}</span> <span className="explanation-value">{c.value}/100</span>
              </h3>
              <p className="explanation-rule">
                <span className="explanation-tag">Rule:</span> {c.rule}
              </p>
              <ul className="explanation-evidence">
                {c.evidence.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
              {c.checks && (
                <ul className="checks" aria-label={`${c.label} checks`}>
                  {c.checks.map((check) => (
                    <li key={check.id} className={check.passed ? 'check check-pass' : 'check check-fail'}>
                      <span className="check-status">{check.passed ? 'Pass' : 'Fail'}</span>
                      <span className="check-label">{check.label}</span>
                      <span className="check-points">+{check.points}</span>
                      <span className="check-detail">{check.detail}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <p className="formula">
        <span className="explanation-tag">Total:</span> <code>{score.formula}</code>
      </p>
    </div>
  );
}
