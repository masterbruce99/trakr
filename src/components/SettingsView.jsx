import React, { useState } from 'react';
import { Settings, Save, AlertTriangle, RefreshCw, Globe, Plus, Trash2, Activity } from 'lucide-react';

export default function SettingsView({ workspaceConfig, updateWorkspaceConfig, clearAllData, webhooks = [], setWebhooks }) {
  const [name, setName] = useState(workspaceConfig.name || "Wayne's Workspace");
  const [currency, setCurrency] = useState(workspaceConfig.currency || '$');
  const [defaultRate, setDefaultRate] = useState(workspaceConfig.defaultRate || 0);
  const [weeklyTarget, setWeeklyTarget] = useState(workspaceConfig.weeklyTarget || 40);

  // Webhooks Local Forms State
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookEvent, setWebhookEvent] = useState('*');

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

  const handleRegisterWebhook = (e) => {
    e.preventDefault();
    if (!webhookUrl.trim()) return;
    const newHook = {
      id: 'webhook_' + Math.random().toString(36).substr(2, 9),
      url: webhookUrl.trim(),
      event: webhookEvent
    };
    setWebhooks(prev => [...prev, newHook]);
    setWebhookUrl('');
    setWebhookEvent('*');
  };

  const handleDeleteWebhook = (hookId) => {
    setWebhooks(prev => prev.filter(w => w.id !== hookId));
  };

  const handleTestWebhook = async (url) => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        mode: 'no-cors', // Allow local/cross-origin posts to trigger webhook listeners silently
        body: JSON.stringify({
          event: 'time_entry.test',
          timestamp: new Date().toISOString(),
          data: { message: "Test notification from trakr. app backend." }
        })
      });
      alert(`Test payload dispatched successfully to: ${url}`);
    } catch (err) {
      alert(`Failed to connect to webhook target: ${err.message}`);
    }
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

      {/* Webhooks & API Integrations */}
      <div className="glass-card flex-col" style={{ gap: '20px', marginBottom: '32px' }}>
        <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Globe size={20} style={{ color: 'var(--color-accent)' }} />
          <span>Webhooks & API Integrations</span>
        </h2>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
          Configure background notifications. Whenever a time log starts, stops, or is deleted, our server dispatches an HTTP POST payload to your registered URLs.
        </p>

        <form onSubmit={handleRegisterWebhook} className="flex-col" style={{ gap: '12px', background: 'rgba(255,255,255,0.01)', padding: '16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)' }}>Add Webhook URL</div>
          <div className="flex" style={{ gap: '12px', flexWrap: 'wrap' }}>
            <input
              type="url"
              placeholder="https://your-service.com/webhook"
              className="form-input"
              style={{ flex: 1, minWidth: '220px' }}
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              required
            />
            <select
              className="form-input"
              style={{ width: '180px', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              value={webhookEvent}
              onChange={(e) => setWebhookEvent(e.target.value)}
            >
              <option value="*">All Events (*)</option>
              <option value="time_entry.started">Time Entry Started</option>
              <option value="time_entry.stopped">Time Entry Stopped</option>
              <option value="time_entry.deleted">Time Entry Deleted</option>
            </select>
            <button type="submit" className="btn btn-primary" style={{ height: '38px' }}>
              <Plus size={14} />
              <span>Add Hook</span>
            </button>
          </div>
        </form>

        {/* Active Webhooks List */}
        <div className="flex-col" style={{ gap: '10px' }}>
          <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)' }}>Active Webhooks ({webhooks.length})</div>
          {webhooks.length === 0 ? (
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic', padding: '8px 0' }}>No active webhooks configured.</div>
          ) : (
            <div className="flex-col" style={{ gap: '8px' }}>
              {webhooks.map(hook => (
                <div key={hook.id} className="flex justify-between items-center" style={{
                  padding: '10px 14px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '13px',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div className="flex-col" style={{ flex: 1, minWidth: '180px', gap: '4px' }}>
                    <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)', wordBreak: 'break-all' }}>{hook.url}</span>
                    <span style={{ fontSize: '11px', color: 'var(--color-accent)', fontWeight: '600' }}>Trigger: {hook.event}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary flex items-center gap-1.5"
                      style={{ padding: '6px 12px', fontSize: '11px' }}
                      onClick={() => handleTestWebhook(hook.url)}
                    >
                      <Activity size={12} />
                      <span>Test Connection</span>
                    </button>
                    <button
                      type="button"
                      className="btn"
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px' }}
                      onClick={() => handleDeleteWebhook(hook.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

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
