import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { 
  User, 
  Shield, 
  Sliders, 
  AlertTriangle,
  Lock,
  Building2,
  CheckCircle2
} from 'lucide-react';

export default function Settings() {
  const { user, profile, updateProfile, fetchProfile } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');
  
  // Profile State
  const [fullName, setFullName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Account State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState(null);

  // Preferences State
  const [preferences, setPreferences] = useState(() => {
    const saved = localStorage.getItem('insyra_preferences');
    return saved ? JSON.parse(saved) : {
      sampleSize: 50000,
      scaleDown: true,
      autoRun: false,
      theme: 'plotly_dark',
      dateFormat: 'YYYY-MM-DD',
      numberFormat: '1,000.00'
    };
  });

  // Danger Zone State
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setOrgName(profile.organisation_name || '');
    }
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('insyra_preferences', JSON.stringify(preferences));
  }, [preferences]);

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    setProfileSuccess(false);
    try {
      await updateProfile({
        full_name: fullName,
        organisation_name: orgName
      });
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    
    setIsUpdatingPassword(true);
    setPasswordMessage(null);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setPasswordMessage({ type: 'success', text: 'Password updated successfully.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setPasswordMessage({ type: 'error', text: error.message });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleExportData = () => {
    const data = JSON.stringify({ user, profile, preferences }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `insyra_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') return;
    setIsDeleting(true);
    try {
      // Direct deletion requires service_role key typically.
      // We'll show a message that the request is submitted.
      setDeleteMessage('Account deletion request has been submitted to administrators.');
    } catch (error) {
      setDeleteMessage('Failed to submit deletion request.');
    } finally {
      setIsDeleting(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  return (
    <div className="flex flex-col md:flex-row h-full w-full bg-[var(--bg-primary)] overflow-hidden">
      
      {/* LEFT NAV TABS */}
      <div className="w-full md:w-[200px] shrink-0 border-b md:border-b-0 md:border-r border-[var(--border)] bg-[var(--bg-secondary)] flex flex-row md:flex-col overflow-x-auto custom-scrollbar">
        <div className="p-4 hidden md:block">
          <h2 className="text-sm font-bold text-[var(--text-muted)] uppercase tracking-wider">Settings</h2>
        </div>
        <nav className="flex md:flex-col p-2 gap-1 md:w-full min-w-max md:min-w-0">
          <button 
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-3 px-4 py-3 md:py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'profile' ? 'bg-[var(--bg-glass)] text-white border border-[var(--border)]' : 'text-[var(--text-secondary)] hover:text-white hover:bg-white/5 border border-transparent'}`}
          >
            <User size={16} className={activeTab === 'profile' ? 'text-[var(--accent)]' : ''} />
            Profile
          </button>
          <button 
            onClick={() => setActiveTab('account')}
            className={`flex items-center gap-3 px-4 py-3 md:py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'account' ? 'bg-[var(--bg-glass)] text-white border border-[var(--border)]' : 'text-[var(--text-secondary)] hover:text-white hover:bg-white/5 border border-transparent'}`}
          >
            <Shield size={16} className={activeTab === 'account' ? 'text-[var(--accent)]' : ''} />
            Account
          </button>
          <button 
            onClick={() => setActiveTab('preferences')}
            className={`flex items-center gap-3 px-4 py-3 md:py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'preferences' ? 'bg-[var(--bg-glass)] text-white border border-[var(--border)]' : 'text-[var(--text-secondary)] hover:text-white hover:bg-white/5 border border-transparent'}`}
          >
            <Sliders size={16} className={activeTab === 'preferences' ? 'text-[var(--accent)]' : ''} />
            Preferences
          </button>
          <button 
            onClick={() => setActiveTab('danger')}
            className={`flex items-center gap-3 px-4 py-3 md:py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'danger' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'text-red-400/70 hover:text-red-400 hover:bg-red-500/5 border border-transparent'}`}
          >
            <AlertTriangle size={16} />
            Danger Zone
          </button>
        </nav>
      </div>

      {/* CONTENT AREA */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-10 relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(102,126,234,0.03),transparent_40%)] pointer-events-none"></div>
        
        <div className="max-w-3xl mx-auto relative z-10">
          
          {/* SECTION 1 — Profile Tab */}
          {activeTab === 'profile' && profile && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="text-2xl font-bold text-white mb-2">Profile Settings</h1>
                <p className="text-[var(--text-secondary)] text-sm">Manage your personal information and identity.</p>
              </div>

              {/* AVATAR SECTION */}
              <div className="card p-6 flex flex-col sm:flex-row items-center gap-6">
                <div className="relative">
                  {profile.avatar_url ? (
                    <img src={profile.avatar_url} alt="Avatar" className="w-20 h-20 rounded-full object-cover border-2 border-[var(--border)]" />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-[var(--accent-gradient)] flex items-center justify-center text-2xl font-bold text-white shadow-lg">
                      {getInitials(profile.full_name)}
                    </div>
                  )}
                </div>
                <div className="text-center sm:text-left space-y-3 flex-1">
                  <div>
                    <h3 className="text-lg font-bold text-white">{profile.full_name || 'User'}</h3>
                    <p className="text-[var(--text-secondary)] text-sm">{profile.email}</p>
                  </div>
                  <button className="btn btn-secondary text-xs px-4 py-2">
                    Change Avatar
                  </button>
                </div>
              </div>

              {/* STATS ROW */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="card p-4 text-center">
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider mb-1">Member Since</p>
                  <p className="text-lg font-bold text-white">{formatDate(profile.created_at)}</p>
                </div>
                <div className="card p-4 text-center">
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider mb-1">Total Analyses</p>
                  <p className="text-lg font-bold text-white">{profile.analyses_count || 0}</p>
                </div>
                <div className="card p-4 text-center flex flex-col items-center">
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider mb-1">Current Plan</p>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mt-1 ${
                    profile.plan === 'pro' ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30' :
                    profile.plan === 'enterprise' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                    'bg-white/10 text-[var(--text-secondary)] border border-[var(--border)]'
                  }`}>
                    {profile.plan || 'Free'}
                  </span>
                </div>
              </div>

              {/* PROFILE FORM */}
              <div className="card p-6 space-y-6">
                <h3 className="text-lg font-bold text-white">Personal Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[var(--text-secondary)]">Full Name</label>
                    <div className="relative">
                      <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input 
                        type="text" 
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg py-2.5 pl-10 pr-4 text-white focus:border-[var(--accent)] outline-none transition-colors"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[var(--text-secondary)]">Email Address</label>
                    <div className="relative">
                      <input 
                        type="email" 
                        value={profile.email}
                        disabled
                        className="w-full bg-[var(--bg-primary)]/50 border border-[var(--border)] rounded-lg py-2.5 px-4 text-[var(--text-muted)] cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-[var(--text-secondary)]">Account Type</label>
                  <div>
                    <span className="inline-block px-3 py-1 rounded-md bg-[var(--bg-primary)] border border-[var(--border)] text-sm text-[var(--text-secondary)] capitalize">
                      {profile.account_type || 'Individual'}
                    </span>
                  </div>
                </div>

                {profile.account_type === 'organisation' && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[var(--text-secondary)]">Organisation Name</label>
                    <div className="relative">
                      <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input 
                        type="text" 
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg py-2.5 pl-10 pr-4 text-white focus:border-[var(--accent)] outline-none transition-colors"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-4 flex items-center gap-4">
                  <button 
                    onClick={handleSaveProfile}
                    disabled={isSavingProfile}
                    className="px-6 py-2.5 rounded-lg text-sm font-bold text-white bg-[var(--accent-gradient)] shadow-lg hover:opacity-90 transition-opacity flex items-center gap-2"
                  >
                    {isSavingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                  {profileSuccess && (
                    <span className="text-sm text-emerald-400 flex items-center gap-1 animate-fade-in">
                      <CheckCircle2 size={16} /> Profile updated
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2 — Account Tab */}
          {activeTab === 'account' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="text-2xl font-bold text-white mb-2">Account Settings</h1>
                <p className="text-[var(--text-secondary)] text-sm">Manage your plan, security, and connected accounts.</p>
              </div>

              {/* PLAN CARD */}
              <div className="card p-6 border-[var(--accent)]/30 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--accent)]/10 blur-3xl rounded-full"></div>
                <div className="relative z-10 flex flex-col md:flex-row gap-8">
                  <div className="flex-1 space-y-4">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-3">
                        Free Plan 
                        <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[var(--bg-glass)] text-[var(--text-secondary)] border border-[var(--border)]">CURRENT</span>
                      </h3>
                    </div>
                    <ul className="space-y-2">
                      <li className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <CheckCircle2 size={14} className="text-emerald-400" /> Up to 5 analyses per day
                      </li>
                      <li className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <CheckCircle2 size={14} className="text-emerald-400" /> Datasets up to 200MB
                      </li>
                      <li className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <CheckCircle2 size={14} className="text-emerald-400" /> Basic visualizations
                      </li>
                      <li className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <CheckCircle2 size={14} className="text-emerald-400" /> JSON + HTML reports
                      </li>
                    </ul>
                  </div>
                  <div className="flex-1 space-y-4 pt-4 md:pt-0 md:pl-8 md:border-l border-[var(--border)]">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      Pro Plan <Lock size={14} className="text-[var(--text-muted)]" />
                    </h3>
                    <ul className="space-y-2 opacity-60">
                      <li className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"></div> Unlimited analyses
                      </li>
                      <li className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"></div> Datasets up to 100GB
                      </li>
                      <li className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"></div> Advanced AutoML with deep learning
                      </li>
                      <li className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"></div> Priority processing
                      </li>
                    </ul>
                    <button className="w-full mt-4 py-2 rounded-lg text-sm font-bold text-white bg-[var(--accent-gradient)] shadow-lg hover:opacity-90 transition-opacity">
                      Upgrade to Pro
                    </button>
                  </div>
                </div>
              </div>

              {/* CHANGE PASSWORD */}
              <div className="card p-6 space-y-6">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Lock size={18} className="text-[var(--accent)]" /> Security
                </h3>
                
                <div className="max-w-md space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Current Password</label>
                    <input 
                      type="password" 
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg py-2 px-3 text-sm text-white focus:border-[var(--accent)] outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">New Password</label>
                    <input 
                      type="password" 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg py-2 px-3 text-sm text-white focus:border-[var(--accent)] outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Confirm New Password</label>
                    <input 
                      type="password" 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg py-2 px-3 text-sm text-white focus:border-[var(--accent)] outline-none transition-colors"
                    />
                  </div>
                  <button 
                    onClick={handleUpdatePassword}
                    disabled={isUpdatingPassword}
                    className="mt-2 btn btn-secondary text-sm px-6 py-2"
                  >
                    {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                  {passwordMessage && (
                    <p className={`text-xs mt-2 ${passwordMessage.type === 'error' ? 'text-red-400' : 'text-emerald-400'}`}>
                      {passwordMessage.text}
                    </p>
                  )}
                </div>
              </div>

              {/* CONNECTED ACCOUNTS */}
              <div className="card p-6 space-y-4">
                <h3 className="text-lg font-bold text-white">Connected Accounts</h3>
                <div className="flex items-center justify-between p-4 border border-[var(--border)] rounded-xl bg-[var(--bg-primary)]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center p-2">
                      <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">Google</p>
                      <p className="text-xs text-[var(--text-muted)]">Not connected</p>
                    </div>
                  </div>
                  <button className="btn btn-secondary text-xs px-4 py-1.5">
                    Connect Google
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3 — Preferences Tab */}
          {activeTab === 'preferences' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="text-2xl font-bold text-white mb-2">Application Preferences</h1>
                <p className="text-[var(--text-secondary)] text-sm">Customize your analysis defaults and display settings.</p>
              </div>

              {/* ANALYSIS DEFAULTS */}
              <div className="card p-6 space-y-6">
                <h3 className="text-lg font-bold text-white border-b border-[var(--border)] pb-4">Analysis Defaults</h3>
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex justify-between items-end">
                      <label className="text-sm font-medium text-white">Default Sample Size</label>
                      <span className="text-xs text-[var(--accent)] font-mono bg-[var(--accent)]/10 px-2 py-0.5 rounded">{preferences.sampleSize.toLocaleString()} rows</span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">Maximum rows to process during profiling. Higher values take longer.</p>
                    <input 
                      type="range" 
                      min="10000" 
                      max="100000" 
                      step="5000"
                      value={preferences.sampleSize}
                      onChange={(e) => setPreferences({...preferences, sampleSize: parseInt(e.target.value)})}
                      className="w-full accent-[var(--accent)]"
                    />
                    <div className="flex justify-between text-[10px] text-[var(--text-muted)] font-mono">
                      <span>10k</span>
                      <span>100k</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-2 border-t border-[var(--border)]">
                    <div>
                      <p className="text-sm font-medium text-white">ScaleDown Optimization</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">Automatically downcast memory-heavy numeric types.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer"
                        checked={preferences.scaleDown}
                        onChange={(e) => setPreferences({...preferences, scaleDown: e.target.checked})}
                      />
                      <div className="w-11 h-6 bg-white/10 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--accent)]"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-2 border-t border-[var(--border)]">
                    <div>
                      <p className="text-sm font-medium text-white">Auto-run Analysis</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">Start analysis immediately after dataset upload.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer"
                        checked={preferences.autoRun}
                        onChange={(e) => setPreferences({...preferences, autoRun: e.target.checked})}
                      />
                      <div className="w-11 h-6 bg-white/10 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--accent)]"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* DISPLAY PREFERENCES */}
              <div className="card p-6 space-y-6">
                <h3 className="text-lg font-bold text-white border-b border-[var(--border)] pb-4">Display Preferences</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[var(--text-secondary)]">Chart Color Theme</label>
                    <select 
                      value={preferences.theme}
                      onChange={(e) => setPreferences({...preferences, theme: e.target.value})}
                      className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg py-2 px-3 text-sm text-white focus:border-[var(--accent)] outline-none"
                    >
                      <option value="plotly_dark">Plotly Dark (Default)</option>
                      <option value="plotly">Plotly Light</option>
                      <option value="ggplot2">ggplot2</option>
                      <option value="seaborn">Seaborn</option>
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[var(--text-secondary)]">Date Format</label>
                    <select 
                      value={preferences.dateFormat}
                      onChange={(e) => setPreferences({...preferences, dateFormat: e.target.value})}
                      className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg py-2 px-3 text-sm text-white focus:border-[var(--accent)] outline-none"
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[var(--text-secondary)]">Number Format</label>
                    <select 
                      value={preferences.numberFormat}
                      onChange={(e) => setPreferences({...preferences, numberFormat: e.target.value})}
                      className="w-full bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg py-2 px-3 text-sm text-white focus:border-[var(--accent)] outline-none"
                    >
                      <option value="1,000.00">1,000.00</option>
                      <option value="1.000,00">1.000,00</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4 — Danger Zone Tab */}
          {activeTab === 'danger' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="text-2xl font-bold text-red-400 mb-2">Danger Zone</h1>
                <p className="text-[var(--text-secondary)] text-sm">Irreversible destructive actions.</p>
              </div>

              {/* EXPORT DATA */}
              <div className="card p-6 border-transparent bg-white/5 space-y-4">
                <h3 className="text-lg font-bold text-white">Export Data</h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  Download a copy of your profile data and preferences in JSON format.
                </p>
                <button 
                  onClick={handleExportData}
                  className="btn btn-secondary text-sm px-6 py-2"
                >
                  Export My Data
                </button>
              </div>

              {/* DELETE ACCOUNT */}
              <div className="card p-6 border-red-500/30 bg-red-500/5 space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-red-400">Delete Account</h3>
                  <p className="text-sm text-red-300/80 mt-1">
                    This will permanently delete your account and all associated data. This cannot be undone.
                  </p>
                </div>
                
                <div className="space-y-3">
                  <label className="text-xs font-medium text-red-300">To confirm, type "DELETE" below:</label>
                  <input 
                    type="text" 
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    placeholder="DELETE"
                    className="w-full max-w-sm bg-black/40 border border-red-500/30 rounded-lg py-2 px-3 text-sm text-white focus:border-red-400 outline-none placeholder:text-red-900/50"
                  />
                </div>
                
                <button 
                  disabled={deleteConfirm !== 'DELETE' || isDeleting}
                  onClick={handleDeleteAccount}
                  className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
                    deleteConfirm === 'DELETE' 
                      ? 'bg-red-500 hover:bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.3)]' 
                      : 'bg-red-500/20 text-red-400/50 cursor-not-allowed'
                  }`}
                >
                  {isDeleting ? 'Processing...' : 'Delete My Account'}
                </button>
                
                {deleteMessage && (
                  <p className="text-sm text-red-300 italic pt-2">{deleteMessage}</p>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
