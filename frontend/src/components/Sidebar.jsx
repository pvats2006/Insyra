import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BarChart2, 
  Search, 
  Brain, 
  FileDown, 
  X, 
  ChevronRight, 
  ChevronLeft,
  RotateCcw,
  Bot,
  Settings
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';
import { useAuthStore } from '../store/authStore';

const navItems = [
  { path: '/', name: 'Overview', icon: LayoutDashboard },
  { path: '/visuals', name: 'Visuals', icon: BarChart2 },
  { path: '/profiler', name: 'Profiler', icon: Search },
  { path: '/automl', name: 'AutoML', icon: Brain },
  { path: '/reports', name: 'Reports', icon: FileDown },
];

export default function Sidebar({ mobileOpen = false, onCloseMobile = () => {} }) {
  const { fileInfo, analysisStatus, actions } = useAnalysisStore();
  const { profile } = useAuthStore();
  const [isExpanded, setIsExpanded] = useState(true);

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const getStatusColor = () => {
    switch (analysisStatus) {
      case 'analyzing': return '#f59e0b';
      case 'complete': return '#10b981';
      case 'error': return '#ef4444';
      default: return '#64748b';
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <>
      <style>{`
        /* Sidebar Desktop & Tablet */
        .sidebar-container {
          position: relative;
          height: 100%;
          background: var(--bg-secondary);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          z-index: 50;
          flex-shrink: 0;
          transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        @media (min-width: 768px) {
          .sidebar-container { width: 228px; }
          .sidebar-container.collapsed { width: 72px; }
        }

        @media (max-width: 767px) {
          .sidebar-container { display: none; }
        }

        @media (min-width: 768px) and (max-width: 1024px) {
          .sidebar-container { width: 72px; }
          .sidebar-container.expanded { width: 228px; }
        }

        .nav-link {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 14px;
          color: var(--text-secondary);
          text-decoration: none;
          transition: var(--transition);
          border-left: 2px solid transparent;
          position: relative;
          border-radius: 10px;
        }
        
        .nav-link:hover {
          background: var(--bg-glass);
          color: var(--text-primary);
        }

        .nav-link.active {
          background: rgba(255, 255, 255, 0.05);
          color: white;
          border-left-color: var(--accent);
        }
        
        .nav-link.active .nav-icon {
          color: var(--accent);
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
        }
        
        .status-pulse {
          animation: statusPulse 2s infinite;
        }

        @keyframes statusPulse {
          0% { transform: scale(0.95); opacity: 0.5; }
          50% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(0.95); opacity: 0.5; }
        }

        .tooltip {
          position: absolute;
          left: 100%;
          margin-left: 12px;
          padding: 6px 12px;
          background: var(--bg-card);
          color: white;
          font-size: 12px;
          border-radius: 4px;
          white-space: nowrap;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.2s;
          box-shadow: var(--shadow-md);
          z-index: 100;
        }

        .sidebar-container.collapsed .nav-link:hover .tooltip {
          opacity: 1;
        }
      `}</style>

      {/* Desktop/Tablet Sidebar */}
      <aside className={`sidebar-container ${!isExpanded ? 'collapsed' : 'expanded'} desktop-only`}>
        {/* Top Section */}
        <div className="p-6">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-[var(--accent-gradient)] flex items-center justify-center shadow-lg">
              <Bot size={22} className="text-white" />
            </div>
            {isExpanded && (
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white bg-clip-text">Insyra</h1>
                <p className="text-[10px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">AI Data Analyser</p>
              </div>
            )}
          </div>
          {isExpanded && (
            <div className="mt-4">
              <span className="badge badge-accent px-2 py-0.5 text-[10px]">v1.0</span>
            </div>
          )}
        </div>

        {/* Toggle Button for Tablet */}
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="hidden md:flex absolute -right-3 top-20 w-6 h-6 bg-[var(--bg-card)] border border-[var(--border)] rounded-full items-center justify-center text-[var(--text-secondary)] hover:text-white transition-colors z-50"
        >
          {isExpanded ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>

        {/* Navigation Section */}
        <div className="px-3 mt-4 mb-2">
          {isExpanded && (
            <p className="px-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.2em] mb-4">Navigation</p>
          )}
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.path} to={item.path} className="nav-link">
                <Icon size={18} className="nav-icon shrink-0" />
                {isExpanded && <span className="font-medium text-sm">{item.name}</span>}
                {isExpanded && item.name === 'Overview' && (
                  <span 
                    className={`status-dot ml-auto ${analysisStatus === 'analyzing' ? 'status-pulse' : ''}`}
                    style={{ background: getStatusColor() }}
                  />
                )}
                {!isExpanded && <span className="tooltip">{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Section */}
        {isExpanded && (
          <div className="p-4 mt-auto border-t border-[var(--border)] bg-black/10">
            {profile && (
              <div className="flex items-center gap-3 mb-4 p-2 rounded-xl bg-white/5 border border-white/10">
                 <div className="w-8 h-8 rounded-full bg-[var(--accent-gradient)] flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden">
                   {profile.avatar_url ? (
                     <img src={profile.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                   ) : (
                     getInitials(profile.full_name)
                   )}
                 </div>
                 <div className="overflow-hidden">
                   <p className="text-sm font-medium text-white truncate">{profile.full_name || 'User'}</p>
                   <p className="text-[10px] text-[var(--text-muted)] truncate">{profile.email}</p>
                 </div>
              </div>
            )}
            
            <NavLink to="/settings" className="w-full btn btn-secondary py-2 text-xs flex items-center justify-center gap-2 mb-2 bg-white/5 hover:bg-white/10">
              <Settings size={14} />
              Settings
            </NavLink>

            {fileInfo && (
              <div className="mb-4 space-y-2">
                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="truncate flex-1">{fileInfo.file_name}</span>
                </div>
                <div className="badge badge-accent text-[10px] lowercase">{formatSize(fileInfo.size_bytes)}</div>
              </div>
            )}
            <button 
              onClick={() => actions.resetAll()}
              className="w-full btn btn-secondary py-2 text-xs flex items-center justify-center gap-2"
            >
              <RotateCcw size={14} />
              Reset Analysis
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <div className={`fixed inset-0 z-[120] md:hidden transition-opacity ${mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCloseMobile} />
        <aside className={`absolute left-0 top-0 h-full w-[280px] bg-[var(--bg-secondary)] border-r border-[var(--border)] shadow-2xl transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="p-5 border-b border-[var(--border)] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--accent-gradient)] flex items-center justify-center">
                <Bot size={20} className="text-white" />
              </div>
              <div>
                <h2 className="text-white font-bold">MAIDA</h2>
                <p className="text-[10px] text-[var(--text-muted)] uppercase">AI Data Analyser</p>
              </div>
            </div>
            <button onClick={onCloseMobile} className="p-2 rounded-lg text-[var(--text-muted)] hover:text-white hover:bg-white/5">
              <X size={16} />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onCloseMobile}
                  className="nav-link rounded-lg border-l-0"
                >
                  <Icon size={18} className="nav-icon shrink-0" />
                  <span className="font-medium text-sm">{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="p-4 mt-auto border-t border-[var(--border)]">
            {profile && (
              <div className="flex items-center gap-3 mb-4 p-2 rounded-xl bg-white/5 border border-white/10">
                 <div className="w-8 h-8 rounded-full bg-[var(--accent-gradient)] flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden">
                   {profile.avatar_url ? (
                     <img src={profile.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                   ) : (
                     getInitials(profile.full_name)
                   )}
                 </div>
                 <div className="overflow-hidden">
                   <p className="text-sm font-medium text-white truncate">{profile.full_name || 'User'}</p>
                   <p className="text-[10px] text-[var(--text-muted)] truncate">{profile.email}</p>
                 </div>
              </div>
            )}

            <NavLink to="/settings" onClick={onCloseMobile} className="w-full btn btn-secondary py-2 text-xs flex items-center justify-center gap-2 mb-2 bg-white/5 hover:bg-white/10">
              <Settings size={14} />
              Settings
            </NavLink>

            <button
              onClick={() => {
                actions.resetAll();
                onCloseMobile();
              }}
              className="w-full btn btn-secondary py-2 text-xs flex items-center justify-center gap-2"
            >
              <RotateCcw size={14} />
              Reset Analysis
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
