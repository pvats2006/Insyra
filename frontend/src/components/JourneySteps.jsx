import React from 'react';
import { useLocation } from 'react-router-dom';
import { 
  Upload, 
  Settings, 
  Zap, 
  BarChart2, 
  Download,
  Check
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';

const steps = [
  { id: 1, label: 'Upload', icon: Upload },
  { id: 2, label: 'Configure', icon: Settings },
  { id: 3, label: 'Analyse', icon: Zap },
  { id: 4, label: 'Explore', icon: BarChart2 },
  { id: 5, label: 'Download', icon: Download },
];

export default function JourneySteps() {
  const location = useLocation();
  const { analysisStatus, fileInfo } = useAnalysisStore();

  const getCurrentStep = () => {
    if (location.pathname === '/reports') return 5;
    if (analysisStatus === 'complete') return 4;
    if (analysisStatus === 'analyzing') return 3;
    if (analysisStatus === 'uploading' || (analysisStatus === 'idle' && fileInfo)) return 2;
    return 1;
  };

  const currentStepId = getCurrentStep();

  return (
    <div className="w-full py-4 px-6 border-b border-[var(--border)] bg-[var(--bg-secondary)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        {steps.map((step) => {
          const isCompleted = currentStepId > step.id;
          const isActive = currentStepId === step.id;
          const Icon = step.icon;

          return (
            <div key={step.id} className="flex flex-col items-center gap-2 min-w-[64px] flex-1">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
                  isCompleted
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : isActive
                      ? 'bg-[var(--bg-card)] border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-muted)]'
                }`}
              >
                {isCompleted ? <Check size={15} strokeWidth={3} /> : <Icon size={15} />}
              </div>
              <span className={`text-[11px] font-medium ${isActive ? 'text-white' : 'text-[var(--text-muted)]'}`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 text-xs text-[var(--text-secondary)] md:hidden">
        Step {currentStepId} of 5: {steps[currentStepId - 1]?.label || 'Upload'}
      </div>
    </div>
  );
}
