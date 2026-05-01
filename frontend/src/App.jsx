import React, { Suspense, lazy, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import JourneySteps from './components/JourneySteps';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';

// Lazy Loaded Pages
const Overview = lazy(() => import('./pages/Overview'));
const Visuals = lazy(() => import('./pages/Visuals'));
const Profiler = lazy(() => import('./pages/Profiler'));
const AutoML = lazy(() => import('./pages/AutoML'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));

const LoadingSpinner = () => (
  <div className="flex items-center justify-center w-full h-[60vh]">
    <div className="card p-8 flex flex-col items-center gap-4">
      <Loader2 size={40} className="text-[var(--accent)] animate-spin" />
      <span className="text-sm font-medium text-[var(--text-secondary)]">Loading...</span>
    </div>
  </div>
);

export default function App() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <ErrorBoundary>
      <Toast />
      <Routes>
        <Route path="/*" element={
          <div className="app-layout flex h-screen overflow-hidden bg-[var(--bg-primary)]">
            <Sidebar
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />
            
            <div className="main-content flex-1 flex flex-col min-w-0 overflow-hidden">
              <Navbar onOpenSidebar={() => setMobileSidebarOpen(true)} />
              <JourneySteps />

              <main className="flex-1 overflow-y-auto relative custom-scrollbar">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,107,61,0.03),transparent_40%)] pointer-events-none"></div>
                
                <Suspense fallback={<LoadingSpinner />}>
                  <div className="max-w-7xl mx-auto px-6 py-6">
                    <Routes>
                      <Route path="/" element={<Overview />} />
                      <Route path="/visuals" element={<Visuals />} />
                      <Route path="/profiler" element={<Profiler />} />
                      <Route path="/automl" element={<AutoML />} />
                      <Route path="/reports" element={<Reports />} />
                      <Route path="/settings" element={<Settings />} />
                    </Routes>
                  </div>
                </Suspense>
              </main>
            </div>
          </div>
        } />
      </Routes>
    </ErrorBoundary>
  );
}
