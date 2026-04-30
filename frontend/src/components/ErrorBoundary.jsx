import React from 'react';
import { XCircle, RefreshCcw, Home } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--bg-primary)] p-6">
          <div className="card p-12 max-w-lg w-full text-center border-red-500/20 shadow-2xl animate-fade-in">
            <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6">
              <XCircle size={48} className="text-red-500" />
            </div>
            
            <h2 className="text-2xl font-black text-white mb-2">Something went wrong</h2>
            <p className="text-[var(--text-secondary)] mb-6 leading-relaxed">
              The application encountered an unexpected error. Our systems have been notified.
            </p>

            {this.state.error && (
              <div className="mb-8 p-4 bg-black/40 rounded-lg border border-white/5 text-left">
                <code className="text-xs text-red-400 font-mono break-all">
                  {this.state.error.message}
                </code>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={() => this.setState({ hasError: false, error: null })}
                className="btn btn-primary flex-1 py-3 flex items-center justify-center gap-2"
              >
                <RefreshCcw size={18} />
                Try Again
              </button>
              <button 
                onClick={() => window.location.href = '/'}
                className="btn btn-secondary flex-1 py-3 flex items-center justify-center gap-2"
              >
                <Home size={18} />
                Go Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
