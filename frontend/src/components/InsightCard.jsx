import React from 'react';

export default function InsightCard({ index, text, icon: Icon }) {
  return (
    <div className="flex gap-4 p-4 rounded-xl bg-[var(--bg-glass)] border border-[var(--border)]">
      <div className="shrink-0 w-6 h-6 rounded-full bg-[var(--accent)]/20 text-[var(--accent)] flex items-center justify-center text-[10px] font-semibold">
        {index + 1}
      </div>
      <div className="flex-1">
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{text}</p>
      </div>
      {Icon && <Icon size={16} className="text-[var(--text-muted)] mt-1" />}
    </div>
  );
}
