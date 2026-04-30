import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Plot from 'react-plotly.js';

import { 
  BarChart2, 
  Maximize2, 
  Download, 
  Search, 
  Grid as GridIcon, 
  Square, 
  X, 
  ArrowLeft,
  ChevronRight,
  TrendingUp,
  Layout,
  Layers,
  History,
  Activity,
  Box
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';
import useLocalStorage from '../hooks/useLocalStorage';

const TABS = [
  { id: 'all', label: 'All', icon: Layout },
  { id: 'correlation', label: 'Correlation', icon: Activity },
  { id: 'distributions', label: 'Distributions', icon: Layers },
  { id: 'categorical', label: 'Categories', icon: Layers },
  { id: 'boxplots', label: 'Box Plots', icon: Box },
  { id: 'scatter', label: 'Scatter Plots', icon: TrendingUp },
  { id: 'timeseries', label: 'Time Series', icon: History },
];

const ChartCard = ({ title, figure, height = '350px', index }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [chartType, setChartType] = useState('original'); // 'original' | 'alternative'
  
  const modifiedFigure = useMemo(() => {
    if (chartType === 'original') return figure;
    
    const newFig = JSON.parse(JSON.stringify(figure));
    if (newFig.data[0].type === 'bar' && !newFig.layout.orientation) {
      newFig.data[0].orientation = 'h';
      newFig.layout.yaxis = { ...newFig.layout.yaxis, automargin: true };
    } else if (newFig.data[0].type === 'scatter' && newFig.data[0].mode === 'lines') {
      newFig.data[0].fill = 'tozeroy';
    }
    return newFig;
  }, [figure, chartType]);

  const handleDownload = () => {
    const gd = document.getElementById(`chart-${index}`);
    if (gd && window.Plotly) {
      window.Plotly.downloadImage(gd, { format: 'png', filename: title });
    }
  };

  const commonLayout = {
    ...modifiedFigure.layout,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    font: { color: '#94a3b8', family: 'Inter' },
    margin: { t: 40, r: 20, b: 60, l: 60 },
    autosize: true,
  };

  return (
    <>
      <div className="card group relative flex flex-col p-4 bg-[var(--bg-glass)] hover:border-[var(--accent)]/30 transition-all">
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider truncate pr-20">{title}</h4>
          
          <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
              onClick={() => setChartType(chartType === 'original' ? 'alternative' : 'original')}
              className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-muted)] hover:text-white"
              title="Switch Chart Type"
            >
              <Layers size={14} />
            </button>
            <button 
              onClick={handleDownload}
              className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-muted)] hover:text-white"
            >
              <Download size={14} />
            </button>
            <button 
              onClick={() => setIsFullscreen(true)}
              className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-muted)] hover:text-white"
            >
              <Maximize2 size={14} />
            </button>
          </div>
        </div>

        <div className="flex-1" style={{ height }}>
          <Plot
            divId={`chart-${index}`}
            data={modifiedFigure.data}
            layout={commonLayout}
            config={{ responsive: true, displayModeBar: false }}
            style={{ width: '100%', height: '100%' }}
            useResizeHandler={true}
          />
        </div>
      </div>

      {/* Fullscreen Modal */}
      {isFullscreen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/95 backdrop-blur-xl animate-fade-in">
          <button 
            onClick={() => setIsFullscreen(false)}
            className="absolute top-6 right-6 p-3 rounded-full bg-white/5 text-white hover:bg-white/10"
          >
            <X size={24} />
          </button>
          <div className="w-full h-full max-w-7xl max-h-[90vh]">
             <h2 className="text-2xl font-bold text-white mb-6 text-center">{title}</h2>
             <Plot
              data={modifiedFigure.data}
              layout={{
                ...commonLayout,
                margin: { t: 40, r: 40, b: 80, l: 80 },
                font: { color: '#f8fafc', size: 14 }
              }}
              config={{ responsive: true, displayModeBar: true }}
              style={{ width: '100%', height: '100%' }}
              useResizeHandler={true}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default function Visuals() {
  const navigate = useNavigate();
  const { results, analysisStatus } = useAnalysisStore();
  const [activeTab, setActiveTab] = useState('all');
  const [viewMode, setViewMode] = useLocalStorage('visuals_view_mode', 'grid');
  const [searchQuery, setSearchQuery] = useState('');

  const figures = results?.figures || {};

  const filteredFigures = useMemo(() => {
    const list = [];
    
    // Correlation
    if (figures.correlation_heatmap && (activeTab === 'all' || activeTab === 'correlation')) {
      list.push({ section: 'correlation', title: 'Correlation Matrix', fig: figures.correlation_heatmap });
    }

    // Distributions
    if (activeTab === 'all' || activeTab === 'distributions') {
      Object.entries(figures.distribution_plots || {}).forEach(([col, fig]) => {
        if (fig) list.push({ section: 'distributions', title: `Distribution: ${col}`, fig });
      });
    }

    // Categorical
    if (activeTab === 'all' || activeTab === 'categorical') {
      Object.entries(figures.categorical_plots || {}).forEach(([col, fig]) => {
        if (fig) list.push({ section: 'categorical', title: `Categories: ${col}`, fig });
      });
    }

    // Box Plots
    if (activeTab === 'all' || activeTab === 'boxplots') {
      Object.entries(figures.boxplots || {}).forEach(([col, fig]) => {
        if (fig) list.push({ section: 'boxplots', title: `Boxplot: ${col}`, fig });
      });
    }

    // Scatter Plots
    if (activeTab === 'all' || activeTab === 'scatter') {
      Object.entries(figures.scatter_plots || {}).forEach(([pair, fig]) => {
        if (fig) list.push({ section: 'scatter', title: `Relationship: ${pair}`, fig });
      });
    }

    // Time Series
    if (activeTab === 'all' || activeTab === 'timeseries') {
      Object.entries(figures.time_series || {}).forEach(([col, fig]) => {
        if (fig) list.push({ section: 'timeseries', title: `Time Trend: ${col}`, fig });
      });
    }

    return list.filter(item => item.title.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [figures, activeTab, searchQuery]);

  const handleDownloadAll = async () => {
    for (let i = 0; i < filteredFigures.length; i++) {
      const item = filteredFigures[i];
      const gd = document.getElementById(`chart-${i}`);
      if (gd && window.Plotly) {
        await window.Plotly.downloadImage(gd, { format: 'png', filename: item.title });
      }
    }
  };

  // Empty State
  if (!results && analysisStatus !== 'analyzing') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="card p-12 flex flex-col items-center text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
            <BarChart2 size={48} className="text-[var(--text-muted)]" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">No visualizations yet</h2>
          <p className="text-[var(--text-secondary)] mb-8">Upload and analyse a dataset to unlock interactive charts and data relationships.</p>
          <button 
            onClick={() => navigate('/')}
            className="btn btn-primary px-8 py-3 rounded-full flex items-center gap-2"
          >
            <ArrowLeft size={18} />
            Go to Overview
          </button>
        </div>
      </div>
    );
  }

  // Loading State
  if (analysisStatus === 'analyzing') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center h-12 bg-white/5 rounded-xl px-6 animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="card skeleton h-[350px] animate-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-black text-white tracking-tight">Visual Gallery</h2>
          <span className="badge badge-accent px-2 py-0.5 text-xs font-bold">{filteredFigures.length} Charts</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[180px] w-full sm:w-auto">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input 
              type="text" 
              placeholder="Filter by chart title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[var(--bg-glass)] border border-[var(--border)] rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors"
            />
          </div>

          <div className="flex bg-white/5 rounded-xl p-1 border border-white/5">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-muted)] hover:text-white'}`}
            >
              <GridIcon size={18} />
            </button>
            <button 
              onClick={() => setViewMode('single')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'single' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-muted)] hover:text-white'}`}
            >
              <Square size={18} />
            </button>
          </div>

          <button 
            onClick={handleDownloadAll}
            className="btn btn-secondary px-4 py-2 text-xs flex items-center gap-2"
          >
            <Download size={14} />
            Export All
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-2">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const count = tab.id === 'all' 
            ? filteredFigures.length 
            : filteredFigures.filter(f => f.section === tab.id).length;
          
          if (count === 0 && tab.id !== 'all') return null;

          return (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold transition-all border shrink-0 ${
                activeTab === tab.id 
                ? 'bg-[var(--accent)] border-transparent text-white shadow-lg' 
                : 'bg-[var(--bg-glass)] border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-hover)]'
              }`}
            >
              <Icon size={16} />
              {tab.label}
              <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${activeTab === tab.id ? 'bg-white/20' : 'bg-white/5'}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Chart Display Grid */}
      <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {filteredFigures.map((item, idx) => (
          <div 
            key={idx} 
            className={`${item.section === 'correlation' || item.section === 'timeseries' ? 'md:col-span-2' : ''}`}
          >
            <ChartCard 
              index={idx}
              title={item.title} 
              figure={item.fig} 
              height={
                item.section === 'correlation' ? '500px' : 
                item.section === 'timeseries' ? '400px' : 
                item.section === 'scatter' ? '380px' : '320px'
              } 
            />
          </div>
        ))}
      </div>

      {filteredFigures.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
          <Layers size={48} className="mb-4 opacity-20" />
          <p>No charts match your current filters.</p>
        </div>
      )}
    </div>
  );
}
