import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAnalysisStore } from '../store/analysisStore'
import useElapsedTime from '../hooks/useElapsedTime'
import {
  Play, Database, Search, TrendingUp, AlertTriangle,
  PieChart, Cpu, Zap, Lightbulb, CheckCircle2
} from 'lucide-react'

const STAGES = [
  { key:'loading',    label:'Loading',    icon: Database,      progress:10  },
  { key:'profiling',  label:'Profiling',  icon: Search,        progress:25  },
  { key:'eda',        label:'EDA',        icon: TrendingUp,    progress:40  },
  { key:'anomaly',    label:'Anomaly',    icon: AlertTriangle, progress:55  },
  { key:'visualizer', label:'Visualizing',icon: PieChart,      progress:65  },
  { key:'features',   label:'Features',   icon: Cpu,           progress:75  },
  { key:'automl',     label:'AutoML',     icon: Zap,           progress:85  },
  { key:'insights',   label:'Insights',   icon: Lightbulb,     progress:95  },
  { key:'complete',   label:'Complete',   icon: CheckCircle2,  progress:100 }
]

export default function ProgressBar() {
  const navigate = useNavigate()
  const { progress, currentStage, stageMessage, analysisStatus } = useAnalysisStore()
  
  const elapsed = useElapsedTime(analysisStatus === 'analyzing')
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (analysisStatus === 'analyzing' || analysisStatus === 'complete') {
      setShow(true)
    } else {
      setShow(false)
    }
  }, [analysisStatus])

  if (!show) return null

  // Helper to format elapsed time "0:24"
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  // Get current stage details
  const activeStageDef = STAGES.find(s => s.key === currentStage) || STAGES[0]
  const ActiveIcon = activeStageDef.icon

  return (
    <div className="w-full mt-4 flex flex-col gap-4 animate-fade-in">
      <style>{`
        @keyframes pulse-ring {
          0%   { box-shadow: 0 0 0 0 rgba(102,126,234,0.4); }
          70%  { box-shadow: 0 0 0 8px rgba(102,126,234,0); }
          100% { box-shadow: 0 0 0 0 rgba(102,126,234,0); }
        }
      `}</style>

      {/* OVERALL PROGRESS BAR */}
      <div className="flex flex-col gap-1 w-full">
        <div className="flex justify-end">
          <span className="text-sm font-bold text-white">{progress}%</span>
        </div>
        <div className="w-full h-[8px] bg-[var(--bg-card)] rounded-full overflow-hidden">
          <div 
            className="h-full rounded-full"
            style={{ 
              width: `${progress}%`,
              transition: 'width 0.5s ease',
              background: 'linear-gradient(90deg, #667eea, #764ba2)',
              boxShadow: '0 0 12px rgba(102,126,234,0.5)'
            }}
          />
        </div>
      </div>

      {/* STAGE PIPELINE (horizontal track) */}
      <div className="relative flex justify-between items-center w-full mt-4 px-2">
        {/* Connecting line behind nodes */}
        <div className="absolute left-6 right-6 h-[2px] top-[14px] z-0 flex">
           <div 
             className="h-full"
             style={{ 
               width: `${progress}%`, 
               background: 'var(--accent-gradient)',
               transition: 'width 0.5s ease'
             }}
           />
           <div 
             className="h-full flex-1 border-t-2 border-dashed border-[var(--border)]"
             style={{ background: 'transparent' }}
           />
        </div>

        {STAGES.map((stage, i) => {
          // Responsive display logic: skip alternating stages on mobile, keep first and last
          const isMobileHidden = i % 2 !== 0 && i !== STAGES.length - 1 && i !== 0
          
          const isCompleted = stage.progress < progress;
          const isActive = stage.key === currentStage;
          const isPending = stage.progress > progress;

          const StageIcon = isCompleted ? CheckCircle2 : stage.icon

          return (
            <div 
              key={stage.key} 
              className={`relative z-10 flex flex-col items-center gap-2 ${isMobileHidden ? 'hidden md:flex' : 'flex'}`}
            >
              <div 
                className={`w-[28px] h-[28px] rounded-full flex items-center justify-center transition-all ${
                  isCompleted 
                    ? 'bg-[#10b981] border-[#10b981]' 
                    : isActive 
                      ? 'bg-[rgba(102,126,234,0.15)] border-2 border-[var(--accent)]' 
                      : 'bg-[var(--bg-primary)] border border-dashed border-[var(--border)]'
                }`}
                style={isActive ? { animation: 'pulse-ring 1.5s ease infinite' } : {}}
              >
                <StageIcon 
                  size={14} 
                  color={isCompleted ? 'white' : isActive ? 'var(--accent)' : 'var(--text-muted)'} 
                />
              </div>
              <span 
                className={`text-[10px] whitespace-nowrap ${
                  isCompleted 
                    ? 'text-[#10b981]' 
                    : isActive 
                      ? 'text-white font-semibold' 
                      : 'text-[var(--text-muted)]'
                }`}
              >
                {stage.label}
              </span>
            </div>
          )
        })}
      </div>

      {/* CURRENT STAGE / COMPLETION CARD */}
      <div className={`mt-3 p-4 rounded-xl flex items-center justify-between border bg-[var(--bg-card)] ${progress === 100 ? 'border-l-[4px] border-l-[#10b981] border-[#10b981]/30 bg-[#10b981]/5' : 'border-[var(--border)]'}`}>
        
        {progress < 100 ? (
          <>
            <div className="flex items-center gap-3">
              <ActiveIcon size={24} color="var(--accent)" />
              <div className="flex flex-col">
                <span className="text-[14px] font-bold text-white">{activeStageDef.label}</span>
                <span className="text-[12px] text-[var(--text-muted)]">{stageMessage || 'Processing...'}</span>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[12px] text-[var(--text-muted)]">Running for {formatTime(elapsed)}</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <CheckCircle2 size={24} color="#10b981" />
              <div className="flex flex-col">
                <span className="text-[14px] font-bold text-white">Analysis Complete!</span>
                <span className="text-[12px] text-[var(--text-muted)]">Finished in {formatTime(elapsed)}</span>
              </div>
            </div>
            <button 
              onClick={() => navigate('/visuals')}
              className="bg-[#10b981] hover:bg-[#059669] text-white text-[12px] font-bold px-4 py-2 rounded-lg transition-colors"
            >
              Explore Results
            </button>
          </>
        )}
      </div>

    </div>
  )
}
