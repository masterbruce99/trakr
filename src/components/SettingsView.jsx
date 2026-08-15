import React, { useState } from 'react';
import { Settings, Save, AlertTriangle, RefreshCw } from 'lucide-react';

export default function SettingsView({ workspaceConfig, updateWorkspaceConfig, clearAllData }) {
  const [name, setName] = useState(workspaceConfig.name || "Wayne's Workspace");
  const [currency, setCurrency] = useState(workspaceConfig.currency || '$');
  const [defaultRate, setDefaultRate] = useState(workspaceConfig.defaultRate || 0);
  const [weeklyTarget, setWeeklyTarget] = useState(workspaceConfig.weeklyTarget || 40);

  const handleSubmit = (e) => {
    e.preventDefault();
    updateWorkspaceConfig({
      name: name.trim(),
      currency,
      defaultRate: parseFloat(defaultRate) || 0,
      weeklyTarget: parseInt(weeklyTarget) || 40
    });
    alert('Settings saved successfully!');
  };

  const handleWipe = () => {
    if (window.confirm('⚠️ WARNING: This will permanently delete all your time entries, projects, tags, and clients. This action cannot be undone. Are you sure you want to proceed?')) {
      clearAllData();
    }
  };

  return (
    <div className="animate-slide-in" style={{ maxWidth: '600px' }}>
      <h1 style={{ marginBottom: '24px' }}>Workspace Settings</h1>

      {/* Profile & Basic Settings Form */}
      <form onSubmit={handleSubmit} className="glass-card flex-col" style={{ gap: '20px', marginBottom: '32px' }}>
        <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
          <Settings size={20} style={{ color: 'var(--color-accent)' }} />
          <span>General Preferences</span>
        </h2>

        <div className="form-group">
          <label className="form-label">Workspace Name</label>
          <input
            type="text"
            className="form-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Acme Workspace"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Workspace Currency</label>
          <select
            className="form-input"
            style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            <option value="$">$ (USD - Dollar)</option>
            <option value="€">€ (EUR - Euro)</option>
            <option value="£">£ (GBP - Pound)</option>
            <option value="¥">¥ (JPY - Yen)</option>
            <option value="₹">₹ (INR - Rupee)</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Default Project Hourly Rate</label>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '14px', top: '12px', color: 'var(--text-secondary)', fontWeight: '600' }}>
              {currency}
            </span>
            <input
              type="number"
              className="form-input"
              style={{ paddingLeft: '32px' }}
              value={defaultRate}
              onChange={(e) => setDefaultRate(e.target.value)}
              min="0"
              step="0.01"
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Weekly Hour Tracking Target</label>
          <input
            type="number"
            className="form-input"
            value={weeklyTarget}
            onChange={(e) => setWeeklyTarget(e.target.value)}
            min="1"
            max="168"
            required
            placeholder="e.g. 40"
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ marginTop: '12px', width: 'fit-content' }}>
          <Save size={16} />
          <span>Save Settings</span>
        </button>
      </form>

      {/* Danger Zone Wiping Database */}
      <div className="glass-card flex-col" style={{
        borderColor: 'rgba(239, 68, 68, 0.2)',
        background: 'linear-gradient(135deg, rgba(20,10,10,0.5) 0%, rgba(20,20,25,0.8) 100%)',
        gap: '16px'
      }}>
        <h2 style={{ fontSize: '18px', color: 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <AlertTriangle size={20} />
          <span>Danger Zone</span>
        </h2>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5', marginBottom: '8px' }}>
          Wiping your workspace database will clear all locally-persisted tracking data, resetting projects, tags, clients, and time cards. This action is instantaneous and irreversible.
        </p>
        <button
          type="button"
          onClick={handleWipe}
          className="btn btn-danger"
          style={{ width: 'fit-content' }}
        >
          <RefreshCw size={14} className="animate-spin-slow" />
          <span>Wipe Workspace Database</span>
        </button>
      </div>
    </div>
  );
}
