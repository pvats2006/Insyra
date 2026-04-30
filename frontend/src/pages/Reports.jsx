import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileDown, 
  FileJson, 
  FileText, 
  FileCheck, 
  CheckCircle2, 
  Clock, 
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Database,
  Grid,
  BarChart2,
  Lightbulb,
  Zap,
  TrendingUp,
  Search,
  Activity,
  Layers,
  Cpu,
  FileSpreadsheet
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';
import { downloadCleanedDataset, downloadReport } from '../api/client';
import StatCard from '../components/StatCard';

const pipelineStages = [
  { id: 'loading', name: 'Data Loading', desc: 'File read and ScaleDown applied', icon: Database, duration: '~0.1s' },
  { id: 'profiling', name: 'Data Profiling', desc: 'Statistical profile generated', icon: Search, duration: '~0.3s' },
  { id: 'eda', name: 'EDA', desc: 'Correlations and distributions computed', icon: TrendingUp, duration: '~0.4s' },
  { id: 'anomaly', name: 'Anomaly Detection', desc: 'Outliers identified', icon: Activity, duration: '~0.2s' },
  { id: 'visualization', name: 'Visualization', desc: '24+ charts generated', icon: BarChart2, duration: '~0.8s' },
  { id: 'features', name: 'Feature Engineering', desc: 'Transformation suggestions made', icon: Cpu, duration: '~0.2s' },
  { id: 'automl', name: 'AutoML', desc: 'ML models evaluated', icon: Zap, duration: '~1.2s' },
  { id: 'insights', name: 'Insights', desc: 'Key findings synthesised', icon: Lightbulb, duration: '~0.4s' },
  { id: 'reports', name: 'Report Generation', desc: 'HTML and JSON reports saved', icon: FileCheck, duration: '~0.3s' },
];

export default function Reports() {
  const navigate = useNavigate();
  const { results, analysisStatus, fileInfo, jobId, elapsedSeconds, actions } = useAnalysisStore();
  const [showExecutive, setShowExecutive] = useState(false);
  const [isDownloadingCleaned, setIsDownloadingCleaned] = useState(false);

  const handleDownload = async (format) => {
    if (!jobId) return;
    try {
      if (format === 'summary') {
        const text = results?.executive_summary || "No summary available.";
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `maida_executive_summary_${jobId.slice(0, 8)}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }

      const url = await downloadReport(jobId, format);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maida_report_${jobId.slice(0, 8)}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download failed", err);
      actions?.addToast?.({
        type: 'error',
        title: 'Download Failed',
        message: err?.message || 'Download failed. Please try again.'
      });
    }
  };

  const handleDownloadCleaned = async () => {
    if (!jobId) return;
    try {
      setIsDownloadingCleaned(true);
      const { url, filename } = await downloadCleanedDataset(jobId);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      actions?.addToast?.({
        type: 'success',
        title: 'Download Started',
        message: 'Cleaned dataset download has started.'
      });
    } catch (err) {
      console.error("Cleaned dataset download failed", err);
      actions?.addToast?.({
        type: 'error',
        title: 'Cleaned Dataset Unavailable',
        message: err?.message || 'Cleaned dataset not available for this job.'
      });
    } finally {
      setIsDownloadingCleaned(false);
    }
  };

  if (!results && analysisStatus !== 'analyzing') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="card p-12 flex flex-col items-center text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
            <FileDown size={48} className="text-[var(--text-muted)]" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">No Reports Ready</h2>
          <p className="text-[var(--text-secondary)] mb-8">Run an analysis to generate downloadable JSON, HTML, and Executive summaries.</p>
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
        <div className="space-y-1">
          <h2 className="text-2xl font-black text-white tracking-tight">Analysis Reports</h2>
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Clock size={12} />
            <span>Last generated: {new Date().toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* SECTION 1: Analysis Summary Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard 
          title="File Analysed" 
          value={fileInfo?.file_name} 
          subtitle={`${(fileInfo?.size_bytes / 1024 / 1024).toFixed(2)} MB`} 
          icon={Database} 
          color="blue" 
          index={0}
        />
        <StatCard 
          title="Rows Processed" 
          value={results?.profile?.shape?.rows?.toLocaleString()} 
          subtitle="Total dataset depth" 
          icon={Grid} 
          color="teal" 
          index={1}
        />
        <StatCard 
          title="Columns Analysed" 
          value={results?.profile?.shape?.columns} 
          subtitle="Feature breadth" 
          icon={Layers} 
          color="purple" 
          index={2}
        />
        <StatCard 
          title="Analysis Duration" 
          value={`${elapsedSeconds}s`} 
          subtitle="Real-time performance" 
          icon={Clock} 
          color="amber" 
          index={3}
        />
        <StatCard 
          title="Charts Generated" 
          value={Object.keys(results?.figures || {}).length} 
          subtitle="Interactive visuals" 
          icon={BarChart2} 
          color="green" 
          index={4}
        />
        <StatCard 
          title="Insights Found" 
          value={results?.insights?.length} 
          subtitle="AI-synthesised findings" 
          icon={Lightbulb} 
          color="coral" 
          index={5}
        />
      </div>

      {/* SECTION 2: Download Center */}
      <div className="space-y-6">
        <h3 className="text-xl font-bold text-white">Available Downloads</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* JSON Card */}
          <div className="card-glass p-6 flex flex-col justify-between hover:border-blue-500/30 transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <FileJson size={28} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-white">JSON Report</h4>
                  <span className="badge badge-info text-[9px]">~1.2 MB</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Complete structured results in JSON format. Ideal for programmatic use or custom dashboards.
                </p>
              </div>
            </div>
            <button 
              onClick={() => handleDownload('json')}
              className="btn btn-secondary w-full mt-6 flex items-center justify-center gap-2"
            >
              <FileDown size={16} />
              Download JSON
            </button>
          </div>

          {/* HTML Card */}
          <div className="card-glass p-6 flex flex-col justify-between hover:border-purple-500/30 transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <FileText size={28} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-white">HTML Report</h4>
                  <span className="badge badge-info text-[9px]">~2.4 MB</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Formatted report with summaries and insights. Ready to share with stakeholders.
                </p>
              </div>
            </div>
            <button 
              onClick={() => handleDownload('html')}
              className="btn btn-secondary w-full mt-6 flex items-center justify-center gap-2"
            >
              <FileDown size={16} />
              Download HTML
            </button>
          </div>

          {/* Executive Summary Card */}
          <div className="card-glass p-6 flex flex-col justify-between hover:border-emerald-500/30 transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <FileCheck size={28} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-white">Executive Summary</h4>
                  <span className="badge badge-success text-[9px]">TXT</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Plain-language summary of all key findings. Perfect for a quick overview.
                </p>
              </div>
            </div>
            <button 
              onClick={() => handleDownload('summary')}
              className="btn btn-secondary w-full mt-6 flex items-center justify-center gap-2"
            >
              <FileDown size={16} />
              Download Summary
            </button>
          </div>

          {/* Cleaned Dataset Card */}
          <div className="card-glass p-6 flex flex-col justify-between hover:border-teal-500/30 transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center">
                <FileSpreadsheet size={28} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-white">Cleaned Dataset</h4>
                  <span className="badge badge-accent text-[9px]">CSV/Parquet/JSON</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Download the fresh, cleaned dataset produced after the pipeline completes (missing values handled, duplicates processed, etc.).
                </p>
              </div>
            </div>
            <button
              onClick={handleDownloadCleaned}
              disabled={analysisStatus !== 'complete' || isDownloadingCleaned}
              className="btn btn-secondary w-full mt-6 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileDown size={16} />
              {isDownloadingCleaned ? 'Preparing...' : 'Download Cleaned'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* SECTION 3: Pipeline Completion Status */}
        <div className="card-glass p-8 space-y-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={24} className="text-emerald-400" />
            <h3 className="text-lg font-bold text-white">Analysis Pipeline</h3>
          </div>

          <div className="relative space-y-0 pl-2">
            {/* Vertical Line */}
            <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-white/5"></div>
            
            <div className="space-y-6">
              {pipelineStages.map((stage, idx) => (
                <div key={stage.id} className="relative pl-10 flex items-start gap-4 group">
                  <div className={`absolute left-0 w-6 h-6 rounded-full border-2 flex items-center justify-center z-10 transition-colors ${
                    analysisStatus === 'complete' ? 'bg-emerald-500 border-transparent text-white' : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-muted)]'
                  }`}>
                    {analysisStatus === 'complete' ? <CheckCircle2 size={12} /> : <div className="w-1 h-1 rounded-full bg-current" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-0.5">
                      <h5 className="text-sm font-bold text-white group-hover:text-[var(--accent)] transition-colors">{stage.name}</h5>
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">{stage.duration}</span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{stage.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 4: Executive Summary Preview */}
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <button 
              onClick={() => setShowExecutive(!showExecutive)}
              className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-3">
                <FileCheck size={20} className="text-emerald-400" />
                <h3 className="text-lg font-bold text-white">Executive Summary Preview</h3>
              </div>
              {showExecutive ? <ChevronUp size={20} className="text-[var(--text-muted)]" /> : <ChevronDown size={20} className="text-[var(--text-muted)]" />}
            </button>
            
            {showExecutive && (
              <div className="px-8 pb-8 pt-2 animate-fade-in">
                <div className="p-6 rounded-xl bg-black/30 border border-white/5 text-sm text-[var(--text-secondary)] leading-relaxed font-serif-system">
                  {results?.executive_summary || "Generating summary..."}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .font-serif-system {
          font-family: Georgia, serif;
          font-style: italic;
          letter-spacing: 0.01em;
          line-height: 1.8;
        }
      `}</style>
    </div>
  );
}
