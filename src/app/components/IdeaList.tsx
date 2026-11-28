import type { TitleIdea } from '../../lib/types';
import { IdeaItem } from './IdeaItem';

interface IdeaListProps {
  ideas: readonly TitleIdea[];
  expandedId: string | null;
  onToggle: (id: string) => void;
  onCopy: (idea: TitleIdea) => Promise<boolean>;
  onShowAll: () => void;
}

export function IdeaList({ ideas, expandedId, onToggle, onCopy, onShowAll }: IdeaListProps) {
  if (ideas.length === 0) {
    return (
      <div className="empty-state">
        <p>No ideas match this pattern.</p>
        <button type="button" className="button" onClick={onShowAll}>
          Show all patterns
        </button>
      </div>
    );
  }
  return (
    <ol className="idea-list" aria-label="Title ideas">
      {ideas.map((idea) => (
        <IdeaItem key={idea.id} idea={idea} expanded={expandedId === idea.id} onToggle={onToggle} onCopy={onCopy} />
      ))}
    </ol>
  );
}
