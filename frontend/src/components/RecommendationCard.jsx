import React from 'react';
import { ArrowRight } from 'lucide-react';
import Badge from './Badge';

export default function RecommendationCard({ index, text, onOpen }) {
  const priority = index === 0 ? 'error' : index < 3 ? 'warning' : 'success';
  const priorityLabel = index === 0 ? 'High' : index < 3 ? 'Medium' : 'Low';

  return (
    <div className="p-4 rounded-xl bg-[var(--bg-glass)] border border-[var(--border)] flex items-center justify-between gap-4">
      <div className="flex-1">
        <div className="mb-1">
          <Badge variant={priority} className="text-[8px]">{priorityLabel} Priority</Badge>
        </div>
        <p className="text-sm text-white font-medium">{text}</p>
      </div>
      <button onClick={onOpen} className="p-2 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-white hover:bg-[var(--accent)] transition-colors">
        <ArrowRight size={18} />
      </button>
    </div>
  );
}
