import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  Download, 
  AlertTriangle, 
  ShieldCheck, 
  Info, 
  ArrowLeft,
  ArrowRight,
  Database,
  Grid,
  Hash,
  Type,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';

export default function Profiler() {
  const navigate = useNavigate();
  const { results, analysisStatus } = useAnalysisStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'missing_count', direction: 'desc' });
  const [activeTooltip, setActiveTooltip] = useState(null);

  const profile = results?.profile || {};
  const normalized = useMemo(() => {
    const shape = profile.shape || { rows: 0, columns: 0 };
    const rows = shape?.rows || 0;

    const rawTypes = profile.types || profile.data_types || {};
    const types = Object.fromEntries(
      Object.entries(rawTypes).map(([k, v]) => {
        const t = String(v || '').toLowerCase();
        if (t.includes('datetime') || t.includes('date') || t.includes('time')) return [k, 'datetime'];
        if (t.includes('int') || t.includes('float') || t.includes('double') || t.includes('number') || t === 'numeric') return [k, 'numeric'];
        if (t.includes('bool')) return [k, 'categorical'];
        return [k, 'categorical'];
      })
    );

    const missingValues = profile.missing_values || {};
    const uniqueCounts = profile.unique_counts || profile.cardinality || {};
    const topValues = profile.top_values || {};

    const stats = profile.stats || profile.descriptive_stats || {};
    const correlations =
      results?.correlations ||
      profile.relationships?.high_correlations?.map((c) => ({
        col1: c.column1,
        col2: c.column2,
        corr: Math.abs(c.correlation),
        corr_signed: c.correlation,
      })) ||
      [];

    const featureSuggestionsRaw = results?.feature_suggestions;
    const featureSuggestions = Array.isArray(featureSuggestionsRaw)
      ? featureSuggestionsRaw
      : Array.isArray(featureSuggestionsRaw?.suggestions)
        ? featureSuggestionsRaw.suggestions
        : [];

    return {
      shape,
      rows,
      types,
      missingValues,
      uniqueCounts,
      topValues,
      stats,
      correlations,
      featureSuggestions,
    };
  }, [profile, results?.correlations, results?.feature_suggestions]);
  const columns = useMemo(() => {
    if (!normalized.types) return [];
    return Object.keys(normalized.types).map(name => ({
      name,
      type: normalized.types[name],
      missing_count: normalized.missingValues[name] || 0,
      missing_pct: normalized.rows > 0 ? (((normalized.missingValues[name] || 0) / normalized.rows) * 100).toFixed(1) : '0.0',
      unique_count: normalized.uniqueCounts[name] || 0
    }));
  }, [normalized]);

  const fmtNum = (value, digits = 4) => {
    if (value === null || value === undefined) return '—';
    const num = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(num)) return '—';
    try {
      return num.toPrecision(digits);
    } catch {
      return String(num);
    }
  };

  const fmtInt = (value) => {
    if (value === null || value === undefined) return '—';
    const num = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(num)) return '—';
    return Math.round(num).toLocaleString();
  };

  const filteredColumns = useMemo(() => {
    let list = columns.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()));
    list.sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [columns, searchQuery, sortConfig]);

  const qualityStats = useMemo(() => {
    if (!normalized.shape) return { score: 0, total: 0, missing: 0, pct: 0 };
    const totalCells = (normalized.shape.rows || 0) * (normalized.shape.columns || 0);
    const totalMissing = Object.values(normalized.missingValues || {}).reduce((a, b) => a + b, 0);
    if (totalCells === 0) return { score: 0, total: 0, missing: totalMissing, pct: 0 };
    const score = (100 - (totalMissing / totalCells * 100)).toFixed(1);
    return { score, total: totalCells, missing: totalMissing, pct: (100 - (totalMissing / totalCells * 100)).toFixed(1) };
  }, [normalized]);

  const typeCounts = useMemo(() => {
    if (!normalized.types) return { numeric: 0, categorical: 0, datetime: 0 };
    const counts = { numeric: 0, categorical: 0, datetime: 0 };
    Object.values(normalized.types).forEach(t => {
      if (t === 'numeric') counts.numeric++;
      else if (t === 'datetime') counts.datetime++;
      else counts.categorical++;
    });
    return counts;
  }, [normalized]);

  const handleExport = () => {
    const csvRows = [
      ['Column', 'Type', 'Missing Count', 'Missing %', 'Unique Count'],
      ...columns.map(c => [c.name, c.type, c.missing_count, c.missing_pct, c.unique_count])
    ];
    const csvContent = csvRows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `maida_profile_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!results && analysisStatus !== 'analyzing') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="card p-12 flex flex-col items-center text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
            <Search size={48} className="text-[var(--text-muted)]" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Profiler Unavailable</h2>
          <p className="text-[var(--text-secondary)] mb-8">Run an analysis first to generate a detailed data quality profile.</p>
          <button onClick={() => navigate('/')} className="btn btn-primary px-8 py-3 rounded-full flex items-center gap-2">
            <ArrowLeft size={18} />
            Go to Overview
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-black text-white tracking-tight">Data Profiler</h2>
          <span className="badge badge-accent px-2 py-0.5 text-xs font-bold">{profile.shape?.columns} Columns</span>
        </div>
        <button onClick={handleExport} className="btn btn-secondary px-4 py-2 text-xs flex items-center gap-2">
          <Download size={14} />
          Export Profile
        </button>
      </div>

      {/* SECTION 1: Quality Score Banner */}
      <div className="card p-8 border-2 border-transparent bg-gradient-to-r from-[var(--bg-card)] to-transparent relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--accent)]/5 to-transparent"></div>
        <div className="flex flex-col md:flex-row items-center gap-10 relative z-10">
          <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
            <svg className="w-full h-full -rotate-90">
              <circle cx="64" cy="64" r="58" fill="none" stroke="var(--border)" strokeWidth="8" />
              <circle 
                cx="64" cy="64" r="58" fill="none" 
                stroke={qualityStats.score > 90 ? 'var(--success)' : qualityStats.score > 70 ? 'var(--warning)' : 'var(--error)'} 
                strokeWidth="8" 
                strokeDasharray={2 * Math.PI * 58}
                strokeDashoffset={2 * Math.PI * 58 * (1 - qualityStats.score / 100)}
                strokeLinecap="round"
                className="transition-all duration-1000"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-white">{qualityStats.score}</span>
              <span className="text-[10px] text-[var(--text-muted)] font-bold">/100</span>
            </div>
          </div>
          
          <div className="flex-1 space-y-4 text-center md:text-left">
            <h3 className="text-xl font-bold text-white">Dataset Quality Score</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Total Cells</p>
                <p className="text-lg font-bold text-white">{qualityStats.total?.toLocaleString()}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Missing Cells</p>
                <p className="text-lg font-bold text-red-400">{qualityStats.missing?.toLocaleString()}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Completeness</p>
                <p className="text-lg font-bold text-emerald-400">{qualityStats.pct}%</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: Column Type Breakdown */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-[0.2em]">Data Type Composition</h4>
        <div className="w-full h-8 flex rounded-full overflow-hidden border border-white/5 p-1 bg-black/20">
          <div 
            className="h-full bg-blue-500/80 hover:bg-blue-500 transition-all cursor-help relative group"
            style={{ width: `${(typeCounts.numeric / columns.length) * 100}%` }}
          >
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-[var(--bg-card)] border px-2 py-1 rounded text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              Numeric: {typeCounts.numeric} ({((typeCounts.numeric / columns.length) * 100).toFixed(0)}%)
            </div>
          </div>
          <div 
            className="h-full bg-purple-500/80 hover:bg-purple-500 transition-all cursor-help relative group"
            style={{ width: `${(typeCounts.categorical / columns.length) * 100}%` }}
          >
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-[var(--bg-card)] border px-2 py-1 rounded text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              Categorical: {typeCounts.categorical} ({((typeCounts.categorical / columns.length) * 100).toFixed(0)}%)
            </div>
          </div>
          <div 
            className="h-full bg-emerald-500/80 hover:bg-emerald-500 transition-all cursor-help relative group"
            style={{ width: `${(typeCounts.datetime / columns.length) * 100}%` }}
          >
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-[var(--bg-card)] border px-2 py-1 rounded text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              Datetime: {typeCounts.datetime} ({((typeCounts.datetime / columns.length) * 100).toFixed(0)}%)
            </div>
          </div>
        </div>
        <div className="flex gap-6 text-[10px] font-bold">
          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-500"></span> NUMERIC</div>
          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-purple-500"></span> CATEGORICAL</div>
          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> DATETIME</div>
        </div>
      </div>

      {/* SECTION 3: Missing Values Table */}
      <div className="card-glass p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h3 className="text-lg font-bold text-white">Missing Values Overview</h3>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input 
              type="text" placeholder="Search columns..."
              value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg py-1.5 pl-9 pr-4 text-xs text-white focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] text-[var(--text-muted)] uppercase tracking-widest">
              <tr>
                <th className="py-3 px-4 font-black cursor-pointer hover:text-white" onClick={() => setSortConfig({ key: 'name', direction: sortConfig.direction === 'asc' ? 'desc' : 'asc' })}>Column</th>
                <th className="py-3 px-4 font-black">Type</th>
                <th className="py-3 px-4 font-black cursor-pointer hover:text-white" onClick={() => setSortConfig({ key: 'missing_count', direction: sortConfig.direction === 'asc' ? 'desc' : 'asc' })}>Missing</th>
                <th className="py-3 px-4 font-black">Percentage</th>
                <th className="py-3 px-4 font-black">Status</th>
                <th className="py-3 px-4 font-black">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredColumns.map((col, idx) => {
                const status = col.missing_pct == 0 ? 'Complete' : col.missing_pct < 5 ? 'Minor' : col.missing_pct < 30 ? 'Moderate' : 'Critical';
                const statusColor = status === 'Complete' ? 'var(--success)' : status === 'Minor' ? 'var(--warning)' : status === 'Moderate' ? '#f97316' : 'var(--error)';
                const suggestion = normalized.featureSuggestions?.find(s => s.column === col.name)?.suggestion;

                return (
                  <tr key={idx} className={`border-b border-white/5 transition-colors hover:bg-white/[0.02] ${col.missing_pct > 30 ? 'bg-red-500/[0.03]' : ''}`}>
                    <td className="py-4 px-4 font-bold text-white">{col.name}</td>
                    <td className="py-4 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${col.type === 'numeric' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'}`}>
                        {col.type}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-[var(--text-secondary)] font-mono">{col.missing_count?.toLocaleString()}</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1 bg-white/5 rounded-full overflow-hidden w-16">
                          <div className="h-full" style={{ width: `${col.missing_pct}%`, backgroundColor: statusColor }} />
                        </div>
                        <span className="text-[10px] font-bold text-[var(--text-secondary)]">{col.missing_pct}%</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="badge text-[10px] uppercase" style={{ backgroundColor: `${statusColor}10`, color: statusColor, borderColor: `${statusColor}30` }}>
                        {status}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      {suggestion ? (
                        <div className="relative group">
                          <button 
                            className="text-[var(--accent)] hover:underline font-bold flex items-center gap-1"
                            onMouseEnter={() => setActiveTooltip(col.name)}
                            onMouseLeave={() => setActiveTooltip(null)}
                          >
                            Suggest fix
                          </button>
                          {activeTooltip === col.name && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-[var(--bg-card)] border border-[var(--border)] rounded-md text-[10px] text-white w-48 shadow-2xl z-50">
                              {suggestion}
                            </div>
                          )}
                        </div>
                      ) : <span className="text-[var(--text-muted)]">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 4: High Correlations */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-white">Multicollinearity Risk</h3>
        {normalized.correlations && normalized.correlations.filter(c => c.corr > 0.7).length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {normalized.correlations.filter(c => c.corr > 0.7).map((c, idx) => (
              <div key={idx} className="card p-4 bg-[var(--bg-glass)] border-l-4 border-l-amber-500">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3 text-sm font-bold text-white">
                    <span className="px-2 py-0.5 bg-white/5 rounded">{c.col1}</span>
                    <ArrowRight size={14} className="text-[var(--text-muted)]" />
                    <span className="px-2 py-0.5 bg-white/5 rounded">{c.col2}</span>
                  </div>
                  <span className={`badge text-[10px] ${c.corr > 0.9 ? 'badge-error' : 'badge-warning'}`}>
                    {c.corr > 0.9 ? 'Very Strong' : 'Strong'}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-500" 
                      style={{ width: `${c.corr * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-black text-white">{(c.corr * 100).toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center gap-3">
            <CheckCircle2 size={20} />
            <span className="text-sm font-bold">No high multicollinearity detected in numeric features.</span>
          </div>
        )}
      </div>

      {/* SECTION 5: Descriptive Stats Table */}
      <div className="card-glass p-6">
        <h3 className="text-lg font-bold text-white mb-6">Numeric Statistics</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-white/5 text-[var(--text-muted)] uppercase tracking-tighter">
              <tr>
                <th className="py-3 px-4 sticky left-0 bg-[var(--bg-card)] z-10">Feature Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Count</th>
                <th className="py-3 px-4">Mean</th>
                <th className="py-3 px-4">Std</th>
                <th className="py-3 px-4">Min</th>
                <th className="py-3 px-4">25%</th>
                <th className="py-3 px-4">50%</th>
                <th className="py-3 px-4">75%</th>
                <th className="py-3 px-4">Max</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(normalized.stats || {})
                .filter(([name]) => normalized.types?.[name] === 'numeric')
                .map(([name, stats], idx) => (
                <tr key={name} className={`border-b border-white/5 ${idx % 2 === 0 ? 'bg-white/[0.01]' : ''}`}>
                  <td className="py-3 px-4 font-bold text-white sticky left-0 bg-[var(--bg-card)] border-r border-white/5">{name}</td>
                  <td className="py-3 px-4"><span className="text-blue-400 font-bold uppercase">Numeric</span></td>
                  <td className="py-3 px-4 font-mono">{fmtInt(stats.count)}</td>
                  <td className="py-3 px-4 font-mono">{fmtNum(stats.mean)}</td>
                  <td className="py-3 px-4 font-mono">{fmtNum(stats.std)}</td>
                  <td className="py-3 px-4 font-mono">{fmtNum(stats.min)}</td>
                  <td className="py-3 px-4 font-mono">{fmtNum(stats['25%'])}</td>
                  <td className="py-3 px-4 font-mono">{fmtNum(stats['50%'])}</td>
                  <td className="py-3 px-4 font-mono">{fmtNum(stats['75%'])}</td>
                  <td className="py-3 px-4 font-mono">{fmtNum(stats.max)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 6: Cardinality Overview */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-white">Categorical Cardinality</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {Object.entries(normalized.uniqueCounts || {})
            .filter(([name]) => normalized.types?.[name] === 'categorical')
            .map(([name, count]) => (
              <div key={name} className="card p-5 bg-[var(--bg-glass)] group transition-all">
                <div className="flex justify-between items-start mb-4">
                  <h4 className="font-bold text-white truncate pr-2">{name}</h4>
                  <span className={`badge px-2 py-0.5 text-[10px] ${count > 50 ? 'badge-error' : 'badge-accent'}`}>
                    {count} Uniques
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {normalized.topValues?.[name]?.slice(0, 5).map((val, i) => (
                    <span key={i} className="px-2 py-1 bg-white/5 rounded-md text-[10px] text-[var(--text-secondary)]">
                      {val}
                    </span>
                  ))}
                  {normalized.topValues?.[name]?.length > 5 && (
                    <span className="text-[10px] text-[var(--text-muted)] py-1">+ {normalized.topValues[name].length - 5} more</span>
                  )}
                </div>
                {count > 50 && (
                  <div className="mt-4 flex items-center gap-2 text-red-400 text-[10px] font-bold uppercase">
                    <AlertTriangle size={12} />
                    High Cardinality Risk
                  </div>
                )}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
