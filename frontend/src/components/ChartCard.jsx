import React from 'react';
import Plot from 'react-plotly.js';

export default function ChartCard({ title, figure, height = 400 }) {
  let content;

  if (!figure) {
    // Skeleton loading div
    content = (
      <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/10 animate-pulse">
        <div className="flex space-x-2">
          <div className="w-3 h-3 rounded-full bg-[var(--accent)]/40 animate-bounce"></div>
          <div className="w-3 h-3 rounded-full bg-[var(--accent)]/40 animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-3 h-3 rounded-full bg-[var(--accent)]/40 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    );
  } else if (figure.error) {
    // Error message card
    content = (
      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center border rounded-xl bg-red-500/10 border-red-500/20 text-red-400">
        <span className="mb-2 text-2xl">⚠️</span>
        <p className="font-medium">Failed to load chart</p>
        <p className="mt-1 text-sm opacity-80">{figure.error}</p>
      </div>
    );
  } else {
    try {
      content = (
        <div className="absolute inset-0 w-full h-full">
          <Plot
            data={figure.data}
            layout={{
              ...figure.layout,
              paper_bgcolor: 'transparent',
              plot_bgcolor: 'transparent',
              font: { color: '#94a3b8' },
              autosize: true,
              margin: { l: 40, r: 40, t: 60, b: 40 }
            }}
            config={{ responsive: true, displayModeBar: false }}
            style={{ width: '100%', height: height + 'px' }}
            useResizeHandler={true}
          />
        </div>
      );
    } catch (e) {
      content = (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center border rounded-xl bg-red-500/10 border-red-500/20 text-red-400">
          <span className="mb-2 text-2xl">⚠️</span>
          <p className="font-medium">Render Error</p>
          <p className="mt-1 text-sm opacity-80">{e.message}</p>
        </div>
      );
    }
  }

  return (
    <div className="flex flex-col p-5 overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] animate-fade-in" style={{ height: height + 80 }}>
      <h3 className="mb-4 text-lg font-semibold text-white shrink-0">{title}</h3>
      <div className="relative flex-1 w-full h-full min-h-0">
        {content}
      </div>
    </div>
  );
}
