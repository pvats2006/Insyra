import React, { useEffect, useState } from 'react';
import { 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  Info, 
  X 
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';

const iconMap = {
  success: { Icon: CheckCircle, color: 'var(--success)' },
  warning: { Icon: AlertTriangle, color: 'var(--warning)' },
  error: { Icon: XCircle, color: 'var(--error)' },
  info: { Icon: Info, color: 'var(--info)' },
};

function ToastCard({ toast }) {
  const { actions } = useAnalysisStore();
  const { Icon, color } = iconMap[toast.type] || iconMap.info;
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / toast.duration) * 100);
      setProgress(remaining);
      if (remaining === 0) clearInterval(interval);
    }, 16);

    return () => clearInterval(interval);
  }, [toast.duration]);

  return (
    <div 
      className="animate-slide-in-right relative w-80 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-md)] shadow-[var(--shadow-lg)] overflow-hidden transition-all duration-300 group"
      style={{ borderLeft: `4px solid ${color}` }}
    >
      <div className="p-4 flex gap-3">
        <div className="shrink-0 mt-0.5">
          <Icon size={18} style={{ color }} />
        </div>
        <div className="flex-1 min-w-0 pr-4">
          <h4 className="text-sm font-bold text-[var(--text-primary)] leading-tight mb-1">{toast.title}</h4>
          <p className="text-[13px] text-[var(--text-secondary)] leading-snug">{toast.message}</p>
        </div>
        <button 
          onClick={() => actions.removeToast(toast.id)}
          className="absolute top-3 right-3 p-1 rounded-md text-[var(--text-muted)] hover:text-white hover:bg-white/5 transition-colors"
        >
          <X size={14} />
        </button>
      </div>
      
      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 h-0.5 bg-white/10 w-full">
        <div 
          className="h-full transition-all duration-[16ms] linear"
          style={{ width: `${progress}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function Toast() {
  const toasts = useAnalysisStore((state) => state.toasts);

  return (
    <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
      <style>{`
        .animate-slide-in-right {
          animation: slideInRight 0.3s cubic-bezier(0, 0, 0.2, 1) forwards;
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0); opacity: 1; }
        }
      `}</style>
      <div className="pointer-events-auto flex flex-col gap-3">
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} />
        ))}
      </div>
    </div>
  );
}
