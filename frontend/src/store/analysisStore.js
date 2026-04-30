import { create } from 'zustand';

const initialState = {
  jobId: null,
  fileInfo: null,
  analysisStatus: 'idle', // idle|uploading|analyzing|complete|error
  progress: 0,
  currentStage: '',
  stageMessage: '',
  elapsedSeconds: 0,
  startTime: null,
  results: null,
  figures: {},
  error: null,
  targetColumn: null,
  cleaningOptions: {
    missing_strategy: 'median_mode',
    duplicate_strategy: 'drop',
    anomaly_strategy: 'keep',
  },
  cleaningSummary: null,
  cleanedPreview: null,
  cleanedArtifacts: null,
  toasts: [],
  settings: {
    theme: 'deep',
    compactMode: false,
    autoScroll: true,
  },
};

export const useAnalysisStore = create((set, get) => ({
  ...initialState,
  
  actions: {
    setJobId: (jobId) => set({ jobId }),
    setFileInfo: (fileInfo) => set({ fileInfo }),
    setStatus: (status) => set({ analysisStatus: status }),
    setProgress: (progress, stage, message) => set({ 
      progress, 
      currentStage: stage, 
      stageMessage: message 
    }),
    setStartTime: (time) => set({ startTime: time }),
    setElapsedSeconds: (seconds) => set({ elapsedSeconds: seconds }),
    setResults: (results) => set({ results }),
    setFigures: (figures) => set({ figures }),
    setError: (error) => set({ error, analysisStatus: 'error' }),
    setTargetColumn: (col) => set({ targetColumn: col }),
    setCleaningOptions: (options) => set((state) => ({ cleaningOptions: { ...state.cleaningOptions, ...options } })),
    setCleaningSummary: (cleaningSummary) => set({ cleaningSummary }),
    setCleanedPreview: (cleanedPreview) => set({ cleanedPreview }),
    setCleanedArtifacts: (cleanedArtifacts) => set({ cleanedArtifacts }),
    setSettings: (settings) => set((state) => ({ settings: { ...state.settings, ...settings } })),
    
    addToast: ({ type, title, message, duration = 4000 }) => {
      const id = Date.now();
      const toast = { id, type, title, message, duration };
      set((state) => ({ toasts: [...state.toasts, toast] }));
      
      setTimeout(() => {
        get().actions.removeToast(id);
      }, duration);
    },
    
    removeToast: (id) => set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    })),

    resetAll: () => set((state) => ({
      ...initialState,
      toasts: state.toasts // Keep active toasts visible during reset
    })),
  }
}));

export const useAnalysisActions = () => useAnalysisStore((state) => state.actions);
