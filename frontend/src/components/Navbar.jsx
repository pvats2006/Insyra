import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Menu,
  CheckCircle2, 
  Clock, 
  Settings, 
  X, 
  Play, 
  AlertCircle,
  FileText,
  LogOut
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';
import { useAuthStore } from '../store/authStore';
import { startAnalysis } from '../api/client';

/**
 * PRODUCTION-READY CONSTANTS
 * Centralized mapping for route-based dynamic titling.
 */
const PAGE_TITLES = {
  '/': 'Overview',
  '/visuals': 'Visuals',
  '/profiler': 'Profiler',
  '/automl': 'AutoML',
  '/reports': 'Reports'
};

/**
 * SETTINGS MODAL COMPONENT
 * Extracted to optimize render cycles and maintain clean scope.
 */
const SettingsModal = ({ isOpen, onClose, settings = {}, actions = {} }) => {
  if (!isOpen) return null;

  // Defensive fallback values for production stability
  const currentTheme = settings?.theme || 'standard';
  const isCompact = settings?.compactMode ?? false;
  const isAutoScroll = settings?.autoScroll ?? false;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop with blur for depth */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
      />
      
      <div className="relative w-full max-w-md bg-[var(--bg-secondary)] border border-[var(--border)] rounded-[24px] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b border-[var(--border)] flex items-center justify-between bg-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
              <Settings size={20} />
            </div>
            <h3 className="text-lg font-bold text-white">System Settings</h3>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 rounded-full hover:bg-white/10 text-[var(--text-muted)] hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-8">
          {/* Theme Section */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">Interface Theme</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'deep', label: 'Deep Black' },
                { id: 'standard', label: 'Sleek Slate' }
              ].map(theme => (
                <button 
                  key={theme.id}
                  onClick={() => actions?.setSettings?.({ theme: theme.id })}
                  className={`p-3 rounded-xl border text-sm font-medium transition-all ${currentTheme === theme.id ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-white' : 'border-[var(--border)] bg-white/5 text-[var(--text-secondary)]'}`}
                >
                  {theme.label}
                </button>
              ))}
            </div>
          </div>

          {/* Density & Automation Section */}
          <div className="space-y-4">
            {[
              { 
                id: 'compactMode', 
                label: 'Compact Mode', 
                desc: 'Optimize for high-density screens', 
                value: isCompact 
              },
              { 
                id: 'autoScroll', 
                label: 'Auto-Scroll Results', 
                desc: 'Focus on findings automatically', 
                value: isAutoScroll 
              }
            ].map(toggle => (
              <div key={toggle.id} className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">{toggle.label}</h4>
                  <p className="text-xs text-[var(--text-muted)]">{toggle.desc}</p>
                </div>
                <button 
                  onClick={() => actions?.setSettings?.({ [toggle.id]: !toggle.value })}
                  className={`w-12 h-6 rounded-full transition-colors relative ${toggle.value ? 'bg-[var(--accent)]' : 'bg-white/10'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all ${toggle.value ? 'left-7' : 'left-1'}`} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 bg-black/20 flex justify-end">
          <button 
            onClick={onClose}
            className="btn btn-primary px-8 py-2.5 rounded-xl shadow-lg hover:shadow-[var(--accent)]/20 transition-all font-bold"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default function Navbar({ onOpenSidebar }) {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Logical UI State Grouping
  const [activeOverlay, setActiveOverlay] = useState(null); // Pattern for scalable UI (modals, dropdowns)
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const { profile, signOut } = useAuthStore();
  
  // Store integration with defensive destructuring
  const { 
    analysisStatus = 'idle', 
    currentStage = '', 
    fileInfo = null, 
    settings = {}, 
    startTime = null, 
    elapsedSeconds = 0, 
    jobId = null,
    targetColumn = null,
    cleaningOptions = {},
    actions = {} 
  } = useAnalysisStore();
  
  const timerRef = useRef(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  // Memoized page title for performance
  const title = useMemo(() => PAGE_TITLES[location.pathname] || 'Dashboard', [location.pathname]);

  // Production-grade timer management
  useEffect(() => {
    if (analysisStatus === 'analyzing') {
      if (!startTime) actions?.setStartTime?.(Date.now());
      
      timerRef.current = setInterval(() => {
        const currentStart = startTime || Date.now();
        actions?.setElapsedSeconds?.(Math.floor((Date.now() - currentStart) / 1000));
      }, 1000);
    } else {
      if (analysisStatus === 'idle') {
        actions?.setStartTime?.(null);
        actions?.setElapsedSeconds?.(0);
      }
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [analysisStatus, startTime, actions]);

  // Utility: Format seconds to MM:SS
  const formatTime = useCallback((seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  // Action: Restart the analysis pipeline
  const handleReRun = async () => {
    if (!jobId || !fileInfo?.file_path) return;
    
    try {
      actions?.setStatus?.('analyzing');
      actions?.setResults?.(null); 
      actions?.setStartTime?.(Date.now());
      actions?.setElapsedSeconds?.(0);
      
      await startAnalysis(jobId, fileInfo.file_path, targetColumn, false, cleaningOptions);
      
      actions?.addToast?.({
        type: 'info',
        title: 'Re-running Analysis',
        message: 'The pipeline has been restarted with current settings.'
      });
    } catch (err) {
      actions?.setStatus?.('complete');
      actions?.addToast?.({
        type: 'error',
        title: 'Re-run Failed',
        message: err?.message || 'Failed to restart analysis.'
      });
    }
  };

  const toggleSettings = () => setActiveOverlay(prev => prev === 'settings' ? null : 'settings');

  // Status indicator renderer with production fallbacks
  const renderStatus = () => {
    switch (analysisStatus) {
      case 'analyzing':
        return (
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 animate-fade-in">
            <div className="relative">
              <div className="w-2 h-2 bg-[var(--accent)] rounded-full animate-ping absolute"></div>
              <div className="w-2 h-2 bg-[var(--accent)] rounded-full relative"></div>
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-primary)]">
              {currentStage || 'Processing'}
            </span>
            <div className="h-4 w-[1px] bg-[var(--border)]"></div>
            <span className="text-xs font-mono text-[var(--accent)] flex items-center gap-1">
              <Clock size={12} />
              {formatTime(elapsedSeconds)}
            </span>
          </div>
        );
      case 'complete':
        return (
          <div className="flex items-center gap-2 text-emerald-400 animate-fade-in">
            <CheckCircle2 size={16} />
            <span className="text-sm font-medium">Analysis complete</span>
            <span className="text-[10px] text-[var(--text-muted)] font-mono ml-1">({formatTime(elapsedSeconds)})</span>
          </div>
        );
      case 'error':
        return (
          <div className="flex items-center gap-2 text-red-400 animate-fade-in">
            <AlertCircle size={16} />
            <span className="text-sm font-medium">System Error</span>
          </div>
        );
      default:
        return (
          <div className="text-sm text-[var(--text-muted)] font-medium italic animate-fade-in">
            Upload a dataset to begin
          </div>
        );
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full h-[60px] bg-[var(--bg-secondary)] border-b border-[var(--border)] flex items-center justify-between px-6">
        {/* Brand & Page Context */}
        <div className="flex items-center gap-4">
          <button
            className="md:hidden p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-glass)] text-[var(--text-secondary)] hover:text-white"
            onClick={onOpenSidebar}
            aria-label="Open sidebar"
          >
            <Menu size={16} />
          </button>
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-sm font-black tracking-tight text-transparent bg-clip-text bg-[var(--accent-gradient)] uppercase">
              Insyra
            </span>
            <span className="text-[var(--text-muted)]">/</span>
          </div>
          <h2 className="text-lg font-medium tracking-tight text-white">{title}</h2>
        </div>

        {/* Dynamic Status Indicator */}
        <div className="hidden md:flex items-center justify-center flex-1">
          {renderStatus()}
        </div>

        {/* Global Action Bar */}
        <div className="flex items-center gap-3">
          {fileInfo && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-[var(--bg-glass)] border border-[var(--border)] transition-all hover:border-[var(--accent)]/30 group">
              <FileText size={14} className="text-[var(--accent)]" />
              <span className="text-xs font-medium text-[var(--text-secondary)] truncate max-w-[120px]">
                {fileInfo?.file_name}
              </span>
              <button 
                onClick={() => actions?.resetAll?.()}
                className="p-0.5 rounded-md hover:bg-red-500/20 text-[var(--text-muted)] hover:text-red-400 transition-colors"
                title="Remove dataset"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {analysisStatus === 'complete' && (
            <button 
              className="btn btn-secondary px-3 py-1.5 text-xs flex items-center gap-2 animate-in slide-in-from-right-4 duration-300"
              onClick={handleReRun}
            >
              <Play size={12} fill="currentColor" />
              Re-run
            </button>
          )}

          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="w-8 h-8 rounded-full bg-[var(--accent-gradient)] flex items-center justify-center text-xs font-bold text-white shadow-sm border border-white/10 hover:border-white/30 transition-all overflow-hidden shrink-0"
              title="Account Options"
            >
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} className="w-full h-full object-cover" alt="avatar" />
              ) : (
                getInitials(profile?.full_name)
              )}
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 z-50">
                <div className="px-4 py-3 border-b border-[var(--border)] bg-black/10">
                  <p className="text-sm font-bold text-white truncate">{profile?.full_name || 'User'}</p>
                  <p className="text-[10px] text-[var(--text-muted)] truncate">{profile?.email}</p>
                </div>
                <div className="p-1">
                  <button 
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--text-secondary)] hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                  >
                    <Settings size={14} />
                    Settings
                  </button>
                  <button 
                    onClick={async () => {
                      setDropdownOpen(false);
                      await signOut();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-400/80 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                  >
                    <LogOut size={14} />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Scalable Modal Architecture */}
      <SettingsModal 
        isOpen={activeOverlay === 'settings'} 
        onClose={() => setActiveOverlay(null)} 
        settings={settings}
        actions={actions}
      />
    </>
  );
}
