import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Trophy, 
  Brain, 
  Zap, 
  Lightbulb, 
  Info, 
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2,
  Database,
  Target,
  PlusCircle,
  Cpu,
  Layout
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';

export default function AutoML() {
  const navigate = useNavigate();
  const { results, analysisStatus } = useAnalysisStore();
  const [expandedModel, setExpandedModel] = useState(null);
  const [activePriority, setActivePriority] = useState('All');

  const recommendations = results?.model_recommendations || {};
  const leaderboard = Array.isArray(recommendations.leaderboard)
    ? recommendations.leaderboard
    : Array.isArray(recommendations.recommendations)
      ? recommendations.recommendations.map((item) => ({
          name: item.model || 'Unknown Model',
          cv_score: typeof item.cv_score === 'number' ? item.cv_score : 0,
          reason: item.reason || 'No reason provided',
        }))
      : [];

  const rawSuggestions = Array.isArray(results?.feature_suggestions)
    ? results.feature_suggestions
    : Array.isArray(results?.feature_suggestions?.suggestions)
      ? results.feature_suggestions.suggestions
      : [];
  const suggestions = rawSuggestions.map((s) => ({
    ...s,
    priority:
      typeof s?.priority === 'string'
        ? s.priority.charAt(0).toUpperCase() + s.priority.slice(1).toLowerCase()
        : 'Low',
  }));
  const problemType = recommendations.problem_type || 'Prediction';

  const filteredSuggestions = suggestions.filter(s => 
    activePriority === 'All' || s.priority === activePriority
  );

  const getPriorityColor = (p) => {
    if (p === 'High') return 'var(--error)';
    if (p === 'Medium') return 'var(--warning)';
    return 'var(--success)';
  };

  if (!results && analysisStatus !== 'analyzing') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="card p-12 flex flex-col items-center text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
            <Zap size={48} className="text-[var(--text-muted)]" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">AutoML Recommendations</h2>
          <p className="text-[var(--text-secondary)] mb-8">Run an analysis to unlock AI-driven model recommendations and feature engineering suggestions.</p>
          <button onClick={() => navigate('/')} className="btn btn-primary px-8 py-3 rounded-full flex items-center gap-2">
            <ArrowLeft size={18} />
            Go to Overview
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-fade-in pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-black text-white tracking-tight">AutoML Recommendations</h2>
        </div>
        <div className={`px-6 py-2 rounded-xl border text-white font-black uppercase tracking-[0.2em] shadow-lg ${
          problemType.toLowerCase().includes('classification') ? 'bg-gradient-to-r from-purple-600 to-indigo-600 border-purple-400/30' :
          problemType.toLowerCase().includes('regression') ? 'bg-gradient-to-r from-blue-600 to-cyan-600 border-blue-400/30' :
          'bg-gradient-to-r from-teal-600 to-emerald-600 border-teal-400/30'
        }`}>
          {problemType}
        </div>
      </div>

      {/* SECTION 1: Model Leaderboard */}
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Trophy size={24} className="text-amber-400" />
          <h3 className="text-xl font-bold text-white">Model Rankings</h3>
        </div>

        <div className="space-y-4">
          {leaderboard.slice(0, 3).map((model, idx) => {
            const rank = idx + 1;
            const borderColor = rank === 1 ? '#fbbf24' : rank === 2 ? '#9ca3af' : '#d97706';
            const isExpanded = expandedModel === model.name;

            return (
              <div 
                key={model.name} 
                className="card p-0 overflow-hidden bg-[var(--bg-glass)] transition-all hover:border-white/20"
                style={{ borderLeft: `4px solid ${borderColor}` }}
              >
                <div 
                  className="p-6 cursor-pointer flex flex-col md:flex-row md:items-center gap-6"
                  onClick={() => setExpandedModel(isExpanded ? null : model.name)}
                >
                  <div className="text-3xl shrink-0">
                    {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="text-lg font-black text-white truncate">{model.name}</h4>
                      <span className="badge badge-accent text-[9px] px-1.5 py-0.5">sklearn</span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] italic leading-snug">{model.reason}</p>
                  </div>

                  <div className="w-full md:w-64 space-y-2">
                    <div className="flex justify-between items-end text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                      <span>CV Score</span>
                      <span className="text-[var(--accent)]">{(model.cv_score * 100).toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden p-0.5">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${rank === 1 ? 'bg-gradient-to-r from-amber-300 to-amber-600' : 'bg-white/20'}`}
                        style={{ width: `${model.cv_score * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isExpanded ? <ChevronUp size={20} className="text-[var(--text-muted)]" /> : <ChevronDown size={20} className="text-[var(--text-muted)]" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-6 pb-6 pt-2 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
                        <PlusCircle size={14} className="text-emerald-400" />
                        When to use
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-black/20 p-3 rounded-lg">
                        This model is excellent when feature relationships are {model.name.includes('RandomForest') ? 'non-linear and interaction-heavy' : model.name.includes('Linear') ? 'highly linear and interpretive' : 'complex and high-dimensional'}. It provides robust performance with minimal overfitting.
                      </p>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
                        <Cpu size={14} className="text-blue-400" />
                        Tuning Tips
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-black/20 p-3 rounded-lg">
                        Focus on tuning the {model.name.includes('Forest') ? 'number of trees (n_estimators) and max depth' : 'regularization strength (alpha) and penalty type'}. Consider using a RandomizedSearchCV for efficient parameter exploration.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: Feature Suggestions */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Lightbulb size={24} className="text-[var(--accent)]" />
            <h3 className="text-xl font-bold text-white">Feature Suggestions</h3>
          </div>
          
          <div className="flex gap-1 bg-white/5 p-1 rounded-xl">
            {['All', 'High', 'Medium', 'Low'].map(p => {
              const count = p === 'All' ? suggestions.length : suggestions.filter(s => s.priority === p).length;
              return (
                <button 
                  key={p} 
                  onClick={() => setActivePriority(p)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all flex items-center gap-2 ${
                    activePriority === p ? 'bg-[var(--accent)] text-white shadow-md' : 'text-[var(--text-muted)] hover:text-white'
                  }`}
                >
                  {p}
                  <span className={`px-1 rounded ${activePriority === p ? 'bg-white/20' : 'bg-white/5'}`}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSuggestions.map((s, idx) => (
            <div key={idx} className="card p-5 bg-[var(--bg-glass)] flex flex-col justify-between group hover:border-[var(--accent)]/30 transition-all">
              <div className="flex justify-between items-start mb-4">
                <span 
                  className="badge px-2 py-0.5 text-[9px] font-bold uppercase"
                  style={{ backgroundColor: `${getPriorityColor(s.priority)}15`, color: getPriorityColor(s.priority), borderColor: `${getPriorityColor(s.priority)}40` }}
                >
                  {s.priority} Priority
                </span>
                <Info size={14} className="text-[var(--text-muted)] group-hover:text-white transition-colors" />
              </div>
              
              <div className="space-y-2">
                <code className="text-[11px] font-mono text-[var(--accent)] bg-black/30 px-1.5 py-0.5 rounded">{s.column}</code>
                <p className="text-sm font-bold text-white leading-tight">{s.suggestion}</p>
                <p className="text-xs text-[var(--text-secondary)] italic leading-snug">{s.reason}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: Problem Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card-glass p-8 space-y-6">
          <div className="flex items-center gap-3">
            <Layout size={24} className="text-emerald-400" />
            <h3 className="text-lg font-bold text-white">What Insyra Detected</h3>
          </div>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 bg-white/5 rounded-xl">
              <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Target Variable</span>
              <span className="text-sm font-bold text-white">{results?.targetColumn || 'None (Unsupervised)'}</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-white/5 rounded-xl">
              <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Problem Class</span>
              <span className="text-sm font-bold text-[var(--accent)]">{problemType}</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-white/5 rounded-xl">
              <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Sample Size</span>
              <span className="text-sm font-bold text-white">{results?.profile?.shape?.rows?.toLocaleString()} rows</span>
            </div>
          </div>
        </div>

        <div className="card-glass p-8 space-y-6">
          <div className="flex items-center gap-3">
            <Target size={24} className="text-blue-400" />
            <h3 className="text-lg font-bold text-white">What this means</h3>
          </div>
          
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Insyra has identified this as a <strong>{problemType}</strong> problem. This means we are attempting to {
                problemType.toLowerCase().includes('classification') ? 'categorize data points into discrete buckets' :
                problemType.toLowerCase().includes('regression') ? 'predict a continuous numeric value' : 'find natural groupings in your data'
              } based on historical patterns.
            </p>
            <div className="space-y-2">
              <p className="text-xs font-bold text-white uppercase tracking-widest mb-3">Recommended Next Steps:</p>
              {[
                'Address High Priority feature suggestions',
                'Handle missing values in the Profiler tab',
                'Export the cleaned dataset for external training',
                'Run a full-pass AutoML if CV scores are < 80%'
              ].map((step, i) => (
                <div key={i} className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                  <div className="w-5 h-5 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center font-bold">{i+1}</div>
                  {step}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: Evaluation Notes */}
      {recommendations.evaluation_note && (
        <div className={`p-6 rounded-2xl border-l-4 flex gap-4 items-start ${
          recommendations.evaluation_note.toLowerCase().includes('heuristic') 
          ? 'bg-amber-500/5 border-l-amber-500 border-amber-500/10 text-amber-200' 
          : 'bg-emerald-500/5 border-l-emerald-500 border-emerald-500/10 text-emerald-200'
        }`}>
          <div className="mt-1">
            {recommendations.evaluation_note.toLowerCase().includes('heuristic') ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
          </div>
          <div className="space-y-1">
            <p className="text-xs font-black uppercase tracking-[0.2em] opacity-60">Evaluation Strategy</p>
            <p className="text-sm leading-relaxed">{recommendations.evaluation_note}</p>
          </div>
        </div>
      )}
    </div>
  );
}
