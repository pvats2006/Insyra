import React, { useEffect, useState, useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  Table, 
  Grid, 
  Database, 
  CheckCircle, 
  Loader2,
  Trash2
} from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';
import { uploadFile } from '../api/client';

export default function FileUploader() {
  const { 
    fileInfo, 
    analysisStatus, 
    actions 
  } = useAnalysisStore();
  
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const openUploadDialog = () => fileInputRef.current?.click();
    window.addEventListener('maida-open-upload', openUploadDialog);
    return () => window.removeEventListener('maida-open-upload', openUploadDialog);
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) processFile(file);
  };

  const processFile = async (file) => {
    // Basic Validation
    const allowedExtensions = ['csv', 'xlsx', 'xls', 'parquet', 'json'];
    const extension = file.name.split('.').pop().toLowerCase();
    
    if (!allowedExtensions.includes(extension)) {
      actions.addToast({
        type: 'error',
        title: 'Invalid File Type',
        message: 'Supported formats: CSV, Excel, Parquet, JSON.'
      });
      return;
    }

    if (file.size > 100 * 1024 * 1024) { // 100MB limit for demo
      actions.addToast({
        type: 'warning',
        title: 'Large File',
        message: 'Files over 100MB may take longer to process.'
      });
    }

    try {
      actions.setStatus('uploading');
      setUploadProgress(0);
      
      const response = await uploadFile(file, (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(percentCompleted);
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
        message: err.message
      });
    }
  };

  const getFileIcon = (ext) => {
    if (ext === 'csv') return <Table size={32} className="text-blue-400" />;
    if (ext?.includes('xls')) return <Grid size={32} className="text-emerald-400" />;
    if (ext === 'parquet') return <Database size={32} className="text-amber-400" />;
    return <FileText size={32} className="text-slate-400" />;
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {!fileInfo && analysisStatus !== 'uploading' ? (
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current.click()}
          className={`relative min-h-[220px] border-2 border-dashed rounded-[var(--radius-xl)] bg-[var(--bg-glass)] flex flex-col items-center justify-center p-6 md:p-10 transition-colors cursor-pointer group max-w-3xl mx-auto ${
            isDragging ? 'border-[var(--accent)] bg-[var(--accent)]/5 scale-[1.01]' : 'border-[var(--border)] hover:border-[var(--border-hover)]'
          }`}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileSelect} 
            className="hidden" 
            accept=".csv,.xlsx,.xls,.parquet,.json"
          />
          
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent2)] flex items-center justify-center shadow-lg mb-4 group-hover:scale-110 transition-transform">
            <UploadCloud size={32} className="text-white" />
          </div>
          
          <h3 className="text-lg font-bold text-white mb-1">
            {isDragging ? 'Release to upload' : 'Drag & drop your dataset here'}
          </h3>
          <p className="text-[var(--text-secondary)] text-sm mb-6">or click to browse files</p>
          
          <div className="flex gap-2">
            {['CSV', 'Excel', 'Parquet', 'JSON'].map(fmt => (
              <span key={fmt} className="badge badge-accent text-[10px] px-2 py-0.5">{fmt}</span>
            ))}
          </div>
        </div>
      ) : analysisStatus === 'uploading' ? (
        <div className="card p-8 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--accent)]/10 flex items-center justify-center mb-4">
            <Loader2 size={24} className="text-[var(--accent)] animate-spin" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Uploading Dataset</h3>
          <div className="w-full max-w-xs h-2 bg-white/5 rounded-full overflow-hidden mb-2">
            <div 
              className="h-full bg-[var(--accent-gradient)] transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <div className="flex items-center justify-between w-full max-w-xs text-xs">
            <span className="text-[var(--text-secondary)]">{uploadProgress}% complete</span>
            <button onClick={() => window.location.reload()} className="text-red-400 hover:underline">Cancel</button>
          </div>
        </div>
      ) : (
        <div className="space-y-4 animate-fade-in max-w-3xl mx-auto">
          <div className="card p-4 flex items-center gap-4 relative">
            <div className="p-3 rounded-xl bg-white/5">
              {getFileIcon(fileInfo.file_name.split('.').pop())}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-bold text-white truncate">{fileInfo.file_name}</h4>
              <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] mt-1">
                <span>{formatSize(fileInfo.size_bytes)}</span>
                {fileInfo.rows && <span>• ~{fileInfo.rows.toLocaleString()} rows</span>}
              </div>
              <p className="text-xs text-[var(--accent)] mt-1">
                Dataset uploaded successfully. Continue from the control panel above.
              </p>
            </div>
            <div className="badge badge-success flex gap-1 items-center px-3 py-1">
              <CheckCircle size={12} />
              Ready
            </div>
            <button 
              onClick={() => actions.resetAll()}
              className="p-2 rounded-lg hover:bg-red-500/10 text-[var(--text-muted)] hover:text-red-400 transition-colors"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
