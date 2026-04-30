import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="card rounded-xl p-4 border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--border-hover)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider">{title}</p>
          <p className="text-2xl font-semibold text-white mt-1">{value ?? '--'}</p>
          {subtitle && <p className="text-sm text-[var(--text-secondary)] mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="w-9 h-9 rounded-lg bg-[var(--bg-glass)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)]">
            <Icon size={16} />
          </div>
        )}
      </div>
    </div>
  );
}
