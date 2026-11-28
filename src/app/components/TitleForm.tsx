import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { LIMITS } from '../../lib/config';

export const TOPIC_ERROR = 'Enter a topic to generate ideas.';

interface TitleFormProps {
  onGenerate: (input: { topic: string; keyword: string }) => void;
  /** Error text to show in the alert; null hides it. */
  error: string | null;
  /** Changes on every failed submit so focus returns to Topic each time. */
  errorNonce?: number;
}

export function TitleForm({ onGenerate, error, errorNonce = 0 }: TitleFormProps) {
  const [topic, setTopic] = useState('');
  const [keyword, setKeyword] = useState('');
  const topicRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const topicId = `${id}-topic`;
  const keywordId = `${id}-keyword`;
  const topicCountId = `${id}-topic-count`;
  const keywordCountId = `${id}-keyword-count`;
  const errorId = `${id}-error`;

  useEffect(() => {
    if (error) topicRef.current?.focus();
  }, [error, errorNonce]);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onGenerate({ topic, keyword });
  }

  return (
    // noValidate: we show our own accessible alert instead of the browser bubble (FR-003).
    <form className="title-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor={topicId}>Topic or niche</label>
        <input
          ref={topicRef}
          id={topicId}
          name="topic"
          type="text"
          required
          maxLength={LIMITS.topicMax}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          aria-describedby={error ? `${topicCountId} ${errorId}` : topicCountId}
          aria-invalid={error ? true : undefined}
          placeholder="e.g. home espresso for beginners"
          autoComplete="off"
        />
        <span id={topicCountId} className="counter">
          {topic.length}/{LIMITS.topicMax}
        </span>
      </div>
      <div className="field">
        <label htmlFor={keywordId}>Target keyword (optional)</label>
        <input
          id={keywordId}
          name="keyword"
          type="text"
          maxLength={LIMITS.keywordMax}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          aria-describedby={keywordCountId}
          placeholder="e.g. espresso machine"
          autoComplete="off"
        />
        <span id={keywordCountId} className="counter">
          {keyword.length}/{LIMITS.keywordMax}
        </span>
      </div>
      <button type="submit" className="button button-primary">
        Generate
      </button>
      {error && (
        <p id={errorId} role="alert" className="form-error">
          {error}
        </p>
      )}
    </form>
  );
}
