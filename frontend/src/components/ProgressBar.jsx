import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Database, 
  Search, 
  TrendingUp, 
  AlertTriangle, 
  PieChart, 
  Cpu, 
  Zap, 
  Lightbulb, 
  CheckCircle2,
  Clock,
  ArrowRight
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';

const stages = [
  { id: 'loading', label: 'Loading', icon: Database },
  { id: 'profiling', label: 'Profiling', icon: Search },
  { id: 'eda', label: 'EDA', icon: TrendingUp },
  { id: 'anomaly', label: 'Anomaly', icon: AlertTriangle },
  { id: 'visualizer', label: 'Visualizer', icon: PieChart },
  { id: 'features', label: 'Features', icon: Cpu },
  { id: 'automl', label: 'AutoML', icon: Zap },
  { id: 'insights', label: 'Insights', icon: Lightbulb },
  { id: 'complete', label: 'Complete', icon: CheckCircle2 },
];

export default function ProgressBar({ visible }) {
  const navigate = useNavigate();
  const { progress, currentStage, stageMessage, analysisStatus, results } = useAnalysisStore();
  const [startTime] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (analysisStatus === 'analyzing') {
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [analysisStatus, startTime]);

  if (!visible || analysisStatus === 'idle') return null;

  const currentStageIndex = stages.findIndex(s => s.id === (currentStage || 'loading'));
  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  // Estimate remaining time
  const estimateRemaining = () => {
    if (progress <= 5) return 'Estimating...';
    const rate = progress / elapsed;
    const remaining = (100 - progress) / rate;
    return `~${formatTime(Math.round(remaining))} remaining`;
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Overall Progress Bar */}
      <div className="relative">
        <div className="flex justify-between items-end mb-2">
          <span className="text-xs font-bold text-[var(--accent)] uppercase tracking-[0.2em]">Overall Pipeline</span>
          <span className="text-2xl font-black text-white italic">{progress}%</span>
        </div>
        <div className="w-full h-4 bg-white/5 rounded-full border border-white/5 overflow-hidden p-0.5 shadow-inner">
          <div 
            className="h-full bg-[var(--accent-gradient)] rounded-full transition-all duration-500 ease-out relative group"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute top-0 right-0 h-full w-4 bg-white/40 blur-md animate-pulse"></div>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
          </div>
        </div>
      </div>

      {/* Stage Pipeline Track */}
      <div className="relative flex justify-between items-start max-w-4xl mx-auto py-4">
        {/* Connector Lines */}
        <div className="absolute top-7 left-4 right-4 h-0.5 bg-white/5 z-0">
          <div 
            className="h-full bg-[var(--accent)] transition-all duration-1000"
            style={{ width: `${(currentStageIndex / (stages.length - 1)) * 100}%` }}
          />
        </div>

        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isCompleted = idx < currentStageIndex;
          const isActive = idx === currentStageIndex;
          const isPending = idx > currentStageIndex;

          return (
            <div key={stage.id} className="relative z-10 flex flex-col items-center gap-2 group">
              <div 
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-500 border-2 ${
                  isCompleted 
                    ? 'bg-[var(--accent)] border-transparent text-white' 
                    : isActive 
                      ? 'bg-[var(--bg-card)] border-[var(--accent)] text-[var(--accent)] shadow-[0_0_15px_rgba(102,126,234,0.3)] animate-pulse' 
                      : 'bg-[var(--bg-primary)] border-[var(--border)] text-[var(--text-muted)]'
                }`}
              >
                {isCompleted ? <CheckCircle2 size={14} /> : <Icon size={14} />}
              </div>
              <span className={`text-[9px] font-bold uppercase tracking-tighter transition-colors ${isActive ? 'text-white' : 'text-[var(--text-muted)]'}`}>
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Current Stage Card */}
      {analysisStatus === 'analyzing' && progress < 100 && (
        <div className="card p-6 bg-gradient-to-br from-[var(--bg-card)] to-transparent border-[var(--border)] shadow-2xl animate-fade-in-up">
          <div className="flex items-start gap-5">
            <div className="w-14 h-14 rounded-2xl bg-[var(--accent)]/10 flex items-center justify-center border border-[var(--accent)]/20 animate-pulse">
              {React.createElement(stages[currentStageIndex]?.icon || Database, { size: 28, className: 'text-[var(--accent)]' })}
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h4 className="text-xl font-bold text-white tracking-tight">{stages[currentStageIndex]?.label || 'Initialising'}</h4>
                  <p className="text-sm text-[var(--text-secondary)] mt-1 animate-pulse">{stageMessage || 'Starting processing engine...'}</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-muted)]">
                    <Clock size={12} />
                    {formatTime(elapsed)}
                  </div>
                  <div className="text-[10px] text-[var(--accent)] font-bold uppercase mt-1">{estimateRemaining()}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Completion Summary Card */}
      {progress === 100 && (
        <div className="card p-8 border-emerald-500/30 bg-emerald-500/5 shadow-[0_0_50px_rgba(16,185,129,0.1)] animate-fade-in-up text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4 border border-emerald-500/30">
            <CheckCircle2 size={32} className="text-emerald-500" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">Analysis Complete</h3>
          <p className="text-[var(--text-secondary)] mb-6">
            Successfully processed dataset in <span className="text-white font-mono">{formatTime(elapsed)}</span>.
            {results && (
              <span className="block mt-1">
                {Object.keys(results.figures || {}).length} charts generated • {results.insights?.length || 0} AI insights found
              </span>
            )}
          </p>
          <button 
            onClick={() => navigate('/visuals')}
            className="btn btn-primary px-10 py-3 rounded-full flex items-center gap-2 mx-auto group"
          >
            Explore Results
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      )}
    </div>
  );
}
