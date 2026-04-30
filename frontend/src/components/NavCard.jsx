import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function NavCard({ title, desc, icon: Icon, onClick }) {
  return (
    <button onClick={onClick} className="card p-6 text-left transition-colors bg-[var(--bg-card)] hover:border-[var(--border-hover)]">
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 rounded-xl bg-[var(--bg-glass)] text-[var(--accent)]">
          {Icon && <Icon size={24} />}
        </div>
        <ArrowRight size={18} className="text-[var(--text-muted)]" />
      </div>
      <h4 className="text-lg font-medium text-white mb-1">{title}</h4>
      <p className="text-sm text-[var(--text-secondary)]">{desc}</p>
    </button>
  );
}
