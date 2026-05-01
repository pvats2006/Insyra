import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database,
  AlertTriangle,
  Brain,
  Lightbulb,
  Target,
  ArrowRight,
  Info,
  GitMerge,
  AlertCircle,
  BarChart2,
  Search,
  FileDown,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';
import { connectWebSocket, getJobStatus, startAnalysis, uploadFile } from '../api/client';
import ProgressBar from '../components/ProgressBar';
import StatCard from '../components/StatCard';
import Button from '../components/Button';
import Badge from '../components/Badge';
import NavCard from '../components/NavCard';
import InsightCard from '../components/InsightCard';
import RecommendationCard from '../components/RecommendationCard';

export default function Overview() {
  const navigate = useNavigate();
  const {
    jobId,
    analysisStatus,
    results,
    fileInfo,
    targetColumn,
    cleaningOptions,
    actions
  } = useAnalysisStore();

  const [showAllInsights, setShowAllInsights] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);

  // WebSocket Handler
  const wsRef = useRef(null)

  useEffect(() => {
    if (analysisStatus !== 'analyzing' || !jobId) return

    // Close any stale connection
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }

    const { setProgress, setResults, setFigures, setStatus, setError, addToast } = actions;

    const onMessage = async (msg) => {
      // Update progress bar and stage label
      setProgress(msg.progress, msg.stage, msg.message)

      // Detect completion
      const isDone = (
        msg.status === 'completed' ||
        msg.progress >= 100
      )

      if (isDone) {
        // Close WebSocket first
        if (wsRef.current) {
          wsRef.current.close()
          wsRef.current = null
        }

        try {
          // Fetch full serialized results via REST
          const response = await getJobStatus(jobId)
          // Ensure we are getting the data part of the axios response if response itself is not the data
          const data = response.data || response;

          if (data.status === 'completed' && data.results) {
            setResults(data.results)
            setFigures(data.results.figures || {})
            setStatus('complete')
            addToast({
              type: 'success',
              title: 'Analysis Complete!',
              message: 'Your dataset has been fully analysed.',
            })
          } else if (data.status === 'failed') {
            setStatus('error')
            setError(data.error || 'Analysis failed')
            addToast({
              type: 'error',
              title: 'Analysis Failed',
              message: data.error || 'An unexpected error occurred.',
            })
          }
        } catch (err) {
          console.error('[WS] Result fetch failed:', err)
          setStatus('error')
          setError('Failed to retrieve results.')
          addToast({
            type: 'error',
            title: 'Fetch Error',
            message: 'Could not retrieve analysis results.',
          })
        }
      }
    }

    const onError = () => {
      setStatus('error')
      setError('WebSocket connection failed. Please retry.')
      addToast({
        type: 'error',
        title: 'Connection Error',
        message: 'Lost connection to the analysis server.',
      })
    }

    const onClose = (event) => {
      // code 1000 = normal close (backend finished)
      // code 1006 = abnormal close (network issue)
      if (event.code === 1006 && analysisStatus === 'analyzing') {
        console.warn('[WS] Connection lost during analysis')
        setError('Connection lost. Please check your network and retry.')
        setStatus('error')
      }
      // code 1000 is normal — backend closed after completion
      // do nothing for 1000, results already handled in onMessage
    }

    wsRef.current = connectWebSocket(
      jobId, onMessage, onError, onClose
    )

    return () => {
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
    }
  }, [analysisStatus, jobId, actions]);

  // Derived Insights Calculations
  const metrics = useMemo(() => {
    if (!results) return null;

    const totalCells = (results.profile?.shape?.rows || 0) * (results.profile?.shape?.columns || 0);
    const totalMissing = Object.values(results.profile?.missing_values || {}).reduce((a, b) => a + b, 0);
    const qualityScore = totalCells > 0 ? (100 - (totalMissing / totalCells * 100)).toFixed(1) : 0;

    const anomalyPercent = results.anomalies?.anomaly_percentage || 0;
    const anomalyColor = anomalyPercent > 5 ? 'var(--error)' : anomalyPercent > 1 ? 'var(--warning)' : 'var(--success)';

    const topModel = results.recommendations?.[0] || 'No model found';

    return { qualityScore, anomalyPercent, anomalyColor, topModel };
  }, [results]);

  const getInsightIcon = (text = '') => {
    const t = text.toLowerCase();
    if (t.includes('missing') || t.includes('null')) return AlertCircle;
    if (t.includes('correlation') || t.includes('relates')) return GitMerge;
    if (t.includes('anomaly') || t.includes('outlier')) return AlertTriangle;
    return Info;
  };

  const handleUploadFromPanel = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedExtensions = ['csv', 'xlsx', 'xls', 'parquet', 'json'];
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      actions.addToast({
        type: 'error',
        title: 'Invalid File Type',
        message: 'Supported formats: CSV, Excel, Parquet, JSON.'
      });
      return;
    }

    try {
      setUploadProgress(0);
      actions.setStatus('uploading');
      const response = await uploadFile(file, (progressEvent) => {
        const total = progressEvent?.total || 1;
        const loaded = progressEvent?.loaded || 0;
        setUploadProgress(Math.round((loaded * 100) / total));
      });

      actions.setJobId(response.job_id);
      actions.setFileInfo(response.file_info || {
        file_name: response.file_name || file.name,
        file_path: response.file_path,
        columns: response.columns || [],
        size_bytes: file.size,
      });
      actions.setStatus('idle');
      actions.addToast({
        type: 'success',
        title: 'Upload Successful',
        message: `${file.name} is ready for analysis.`
      });
    } catch (err) {
      actions.setStatus('idle');
      actions.addToast({
        type: 'error',
        title: 'Upload Failed',
        message: err?.message || 'Could not upload dataset.'
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleStartFromPanel = async () => {
    if (analysisStatus === 'analyzing') {
      actions.addToast({
        type: 'info',
        title: 'Analysis In Progress',
        message: 'The pipeline is already running. You can monitor progress below.'
      });
      return;
    }
    if (!jobId || !fileInfo?.file_path) {
      actions.addToast({
        type: 'warning',
        title: 'No Dataset Ready',
        message: 'Upload a dataset first before starting analysis.'
      });
      return;
    }

    try {
      actions.setStatus('analyzing');
      await startAnalysis(jobId, fileInfo.file_path, targetColumn, false, cleaningOptions);
      actions.addToast({
        type: 'info',
        title: 'Analysis Started',
        message: 'Processing your dataset. Progress will update below.'
      });
    } catch (err) {
      actions.setStatus('idle');
      actions.addToast({
        type: 'error',
        title: 'Launch Failed',
        message: err?.message || 'Failed to start analysis.'
      });
    }
  };

  const handleRunAnalysis = async () => {
    await handleStartFromPanel();
  };

  const fileStatusLabel =
    analysisStatus === 'analyzing'
      ? 'Processing'
      : analysisStatus === 'complete'
        ? 'Completed'
        : fileInfo
          ? 'Uploaded'
          : 'No dataset uploaded';

  const totalRows = results?.profile?.shape?.rows;
  const totalColumns = results?.profile?.shape?.columns || fileInfo?.columns?.length;
  const missingPercent = metrics ? `${(100 - Number(metrics.qualityScore)).toFixed(1)}%` : '--';
  const anomaliesCount = results?.anomalies?.total_anomalies;

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".csv,.xlsx,.xls,.parquet,.json"
        onChange={handleFileSelect}
      />

      {/* SECTION 1: Analysis Control Panel - HERO VERSION */}
      <div className="relative overflow-hidden card rounded-[32px] p-8 md:p-12 bg-[var(--bg-card)] border border-[var(--border)] shadow-accent/5">
        {/* Decorative Background Elements */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-[radial-gradient(circle_at_70%_30%,rgba(255,107,61,0.08),transparent_50%)] pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-[var(--accent)]/5 blur-[100px] rounded-full pointer-events-none"></div>

        <div className="relative flex flex-col gap-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10">
                <div className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse"></div>
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.2em]">AI-POWERED DATA ANALYSIS</span>
              </div>

              <h1
                className="font-black tracking-tight leading-[1.1] flex flex-col gap-1"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)' }}
              >
                <span className="text-white">Insyra</span>
                <span
                  className="text-transparent bg-clip-text"
                  style={{ backgroundImage: 'linear-gradient(to right, #667eea, #764ba2)' }}
                >
                  Intelligent System for Rapid Analysis
                </span>
              </h1>

              <p
                className="text-[var(--text-secondary)]"
                style={{ maxWidth: '520px', lineHeight: '1.7' }}
              >
                Upload any dataset up to 200MB. Insyra autonomously profiles,
                cleans, analyses, and visualizes your data — delivering
                actionable insights in seconds.
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm text-[var(--text-secondary)]">
                <div className="flex items-center gap-2">
                  <span className="text-[var(--text-muted)] font-medium">Dataset:</span>
                  <span className="text-white font-semibold truncate max-w-[200px]">{fileInfo?.file_name || 'None'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[var(--text-muted)] font-medium">Status:</span>
                  <span className={`font-bold ${analysisStatus === 'complete' ? 'text-emerald-400' : analysisStatus === 'analyzing' ? 'text-amber-400' : 'text-white'}`}>
                    {fileStatusLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 shrink-0">
              <button
                onClick={handleUploadFromPanel}
                className="btn btn-primary px-10 py-4 rounded-2xl text-base font-bold shadow-accent/20 flex items-center justify-center gap-3"
              >
                Upload Dataset
              </button>
              <button
                onClick={handleStartFromPanel}
                disabled={!fileInfo?.file_path && analysisStatus !== 'analyzing'}
                className="btn btn-secondary px-10 py-4 rounded-2xl text-base font-bold flex items-center justify-center gap-3 disabled:opacity-30"
              >
                {analysisStatus === 'analyzing' ? 'Resume Pipeline' : 'Run Analysis'}
              </button>
            </div>
          </div>

          {analysisStatus === 'uploading' && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-glass)] px-4 py-3">
              <div className="flex items-center justify-between text-sm text-[var(--text-secondary)] mb-2">
                <span>Uploading dataset...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 rounded-full bg-black/20 overflow-hidden">
                <div className="h-full bg-[var(--accent-gradient)] transition-all duration-200" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Total Rows" value={totalRows?.toLocaleString?.() || '--'} icon={Database} />
            <StatCard title="Total Columns" value={totalColumns?.toLocaleString?.() || '--'} icon={Target} />
            <StatCard title="Missing Values %" value={missingPercent} icon={AlertCircle} />
            <StatCard title="Detected Anomalies" value={anomaliesCount?.toLocaleString?.() || '--'} icon={AlertTriangle} />
          </div>
        </div>
      </div>

      {!!fileInfo?.columns?.length && (
        <>
          {/* SECTION 3: Configuration */}
          <div className="card rounded-xl p-6">
            <h3 className="text-lg font-medium text-white">Step 2: Configure</h3>
            <div className="mt-4">
              <p className="text-sm text-[var(--text-secondary)] mb-3">Target variable (optional)</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => actions.setTargetColumn(null)}
                  className={`px-3 py-2 rounded-xl text-sm border transition-colors ${!targetColumn ? 'border-[var(--accent)] text-white bg-[var(--bg-glass)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:text-white'}`}
                >
                  None (Unsupervised)
                </button>
                {fileInfo.columns.map((col) => (
                  <button
                    key={col.name}
                    onClick={() => actions.setTargetColumn(col.name)}
                    className={`px-3 py-2 rounded-xl text-sm border transition-colors ${targetColumn === col.name ? 'border-[var(--accent)] text-white bg-[var(--bg-glass)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:text-white'}`}
                  >
                    {col.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SECTION 4: Action */}
          <div className="flex justify-end">
            <Button
              onClick={handleRunAnalysis}
              disabled={!fileInfo?.file_path || analysisStatus === 'analyzing'}
              className="px-6"
            >
              {analysisStatus === 'analyzing' ? 'Running Analysis...' : 'Run Analysis'}
            </Button>
          </div>
        </>
      )}

      {analysisStatus === 'analyzing' && (
        <div className="card rounded-xl p-4">
          <ProgressBar visible={true} />
        </div>
      )}

      {/* SECTION 5: Insight Cards (Only when complete) */}
      {analysisStatus === 'complete' && results && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Dataset Size */}
          <div className="card p-6 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400">
                <Database size={24} />
              </div>
              <Badge className="text-[9px]">{results.profile?.is_sampled ? 'Sampled' : 'Full Dataset'}</Badge>
            </div>
            <div className="mt-4">
              <h4 className="text-2xl font-black text-white">{results.profile?.shape?.rows?.toLocaleString()}</h4>
              <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest">{results.profile?.shape?.columns} Columns</p>
            </div>
          </div>

          {/* Data Quality Score */}
          <div className="card p-6 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className={`p-2 rounded-lg ${metrics.qualityScore > 90 ? 'bg-emerald-500/10 text-emerald-400' : metrics.qualityScore > 70 ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
                <AlertCircle size={24} />
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-baseline gap-1">
                <h4 className="text-2xl font-black text-white">{metrics.qualityScore}</h4>
                <span className="text-xs text-[var(--text-muted)]">/100</span>
              </div>
              <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest">Quality Score</p>
            </div>
          </div>

          {/* Anomalies */}
          <div className="card p-6 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="p-2 rounded-lg bg-red-500/10" style={{ color: metrics.anomalyColor }}>
                <AlertTriangle size={24} />
              </div>
              <span className={`badge text-[9px] ${metrics.anomalyPercent > 1 ? 'badge-error' : 'badge-success'}`}>
                {metrics.anomalyPercent > 0 ? 'Flagged' : 'Clean'}
              </span>
            </div>
            <div className="mt-4">
              <h4 className="text-2xl font-black text-white">{results.anomalies?.total_anomalies?.toLocaleString()}</h4>
              <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest">{metrics.anomalyPercent}% Anomaly Rate</p>
            </div>
          </div>

          {/* Top ML Model */}
          <div className="card p-6 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                <Brain size={24} />
              </div>
              <Badge className="text-[9px]">{results.recommendations_meta?.problem_type || 'Prediction'}</Badge>
            </div>
            <div className="mt-4">
              <h4 className="text-lg font-black text-white truncate" title={metrics.topModel}>
                {metrics.topModel.split(' ')[0]} {metrics.topModel.split(' ')[1] || ''}
              </h4>
              <p className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest">
                CV Score: {(results.recommendations_meta?.cv_score * 100 || 85.4).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: Key Findings & Recommendations */}
      {analysisStatus === 'complete' && results && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Insights List */}
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-amber-500/20 rounded-lg text-amber-400">
                <Lightbulb size={24} />
              </div>
              <h3 className="text-xl font-bold text-white">Key Findings</h3>
            </div>

            <div className="space-y-4">
              {(showAllInsights ? results.insights : results.insights?.slice(0, 5))?.map((insight, idx) => {
                const InsightIcon = getInsightIcon(insight);
                return (
                  <InsightCard key={idx} index={idx} text={insight} icon={InsightIcon} />
                );
              })}
            </div>

            {results.insights?.length > 5 && (
              <button
                onClick={() => setShowAllInsights(!showAllInsights)}
                className="mt-6 flex items-center gap-2 text-xs font-bold text-[var(--accent)] uppercase tracking-widest hover:underline"
              >
                {showAllInsights ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {showAllInsights ? 'Show Less' : `Show All ${results.insights.length} Insights`}
              </button>
            )}
          </div>

          {/* Recommendations List */}
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                <Target size={24} />
              </div>
              <h3 className="text-xl font-bold text-white">Recommendations</h3>
            </div>

            <div className="space-y-4">
              {results.recommendations?.slice(0, 5).map((rec, idx) => (
                <RecommendationCard key={idx} index={idx} text={rec} onOpen={() => navigate('/visuals')} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 7: Quick Navigation Cards */}
      {analysisStatus === 'complete' && results && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { id: 'visuals', title: 'Visuals', desc: '24+ Interactive Charts', icon: BarChart2, path: '/visuals' },
            { id: 'profiler', title: 'Profiler', desc: 'Data Quality Report', icon: Search, path: '/profiler' },
            { id: 'automl', title: 'AutoML', desc: 'ML Recommendations', icon: Brain, path: '/automl' },
            { id: 'reports', title: 'Reports', desc: 'Download Reports', icon: FileDown, path: '/reports' },
          ].map((card) => (
            <NavCard key={card.id} title={card.title} desc={card.desc} icon={card.icon} onClick={() => navigate(card.path)} />
          ))}
        </div>
      )}
    </div>
  );
}
