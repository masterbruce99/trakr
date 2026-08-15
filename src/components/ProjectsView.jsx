import React, { useState } from 'react';
import { Plus, Trash2, DollarSign, Clock, Layers, Briefcase, Sparkles } from 'lucide-react';
import { formatDurationShort, formatCurrency } from '../utils';

const PROJECT_COLORS = [
  '#e57cd8', // Signature Pink
  '#4bc87f', // Green
  '#00b8d9', // Teal
  '#ffab00', // Yellow/Orange
  '#0052cc', // Blue
  '#6554c0', // Purple
  '#ff5630', // Coral/Red
  '#6b778c'  // Slate Grey
];

export default function ProjectsView({ projects, clients, addProject, deleteProject, timeEntries, userPlan, workspaceConfig }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [rate, setRate] = useState('0');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const currencySymbol = workspaceConfig?.currency || '$';

  const formatCustomCurrency = (amount) => {
    // Custom fallback to avoid hardcoding USD formatting
    return `${currencySymbol}${parseFloat(amount).toFixed(2)}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newProj = addProject({
      name: name.trim(),
      color,
      rate: parseFloat(rate) || 0,
      clientId: selectedClientId
    });

    if (newProj) {
      setName('');
      setColor(PROJECT_COLORS[0]);
      setRate('0');
      setSelectedClientId('');
      setIsCreating(false);
    }
  };

  const getProjectStats = (projectId) => {
    const entries = timeEntries.filter(entry => entry.projectId === projectId);
    const totalDuration = entries.reduce((sum, entry) => sum + entry.duration, 0);
    const totalEarnings = entries.reduce((sum, entry) => {
      if (entry.billable) {
        const project = projects.find(p => p.id === projectId);
        const ratePerHour = project ? project.rate : 0;
        return sum + (entry.duration / 3600) * ratePerHour;
      }
      return sum;
    }, 0);

    return {
      totalDuration,
      totalEarnings,
      entryCount: entries.length
    };
  };

  const hitLimit = userPlan === 'simulated_free' && projects.length >= 3;

  return (
    <div className="animate-slide-in">
      <div className="flex justify-between items-center" style={{ marginBottom: '24px' }}>
        <h1>Projects</h1>
        {!isCreating && (
          <button className="btn btn-primary" onClick={() => setIsCreating(true)}>
            <Plus size={16} />
            <span>New Project</span>
          </button>
        )}
      </div>

      {isCreating && (
        <div style={{ marginBottom: '32px', maxWidth: '600px' }}>
          {hitLimit ? (
            /* SIMULATED PRO PAYWALL BLOCKER FOR PROJECTS */
            <div className="glass-card flex-col items-center text-center animate-slide-in" style={{
              padding: '32px',
              border: '1px solid rgba(229,124,216,0.3)',
              background: 'linear-gradient(135deg, rgba(20, 20, 25, 0.9) 0%, rgba(25, 10, 25, 0.95) 100%)',
              borderRadius: 'var(--radius-md)',
              boxShadow: '0 8px 32px rgba(229, 124, 216, 0.1)'
            }}>
              <div style={{
                width: '54px',
                height: '54px',
                borderRadius: '50%',
                backgroundColor: 'rgba(229, 124, 216, 0.1)',
                color: 'var(--color-accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px'
              }}>
                <Sparkles size={26} />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>Unlock Unlimited Projects</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.5', marginBottom: '24px' }}>
                You have reached the Free Plan limit of **3 projects**. Upgrade to Pro to create unlimited projects, assign hourly billing rates, and get client-grouped tracking.
              </p>
              <div className="flex justify-center gap-3">
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreating(false)}>
                  Go Back
                </button>
                <button type="button" className="btn btn-primary" onClick={() => alert("Simulation Paywall: In a production environment, this opens the billing checkout portal.")}>
                  Upgrade for {currencySymbol}10/mo
                </button>
              </div>
            </div>
          ) : (
            /* PROJECT CREATOR FORM */
            <form onSubmit={handleSubmit} className="glass-card animate-slide-in">
              <h2 style={{ marginBottom: '16px' }}>Create New Project</h2>
              
              <div className="form-group">
                <label className="form-label">Project Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Design Redesign"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label">Client (Optional)</label>
                <select
                  className="form-input"
                  style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                >
                  <option value="">No Client</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Hourly Billing Rate ({currencySymbol})</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: '14px', top: '12px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                    {currencySymbol}
                  </span>
                  <input
                    type="number"
                    className="form-input"
                    style={{ paddingLeft: '32px' }}
                    placeholder="0.00"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Project Color</label>
                <div className="flex" style={{ gap: '10px', flexWrap: 'wrap', marginTop: '8px' }}>
                  {PROJECT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: c,
                        border: color === c ? '3px solid white' : '1px solid transparent',
                        cursor: 'pointer',
                        boxShadow: color === c ? '0 0 0 2px var(--color-accent)' : 'none',
                        transition: 'var(--transition-premium)'
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2" style={{ marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreating(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Project
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* PROJECTS LISTING */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
        gap: '20px'
      }}>
        {projects.map((project) => {
          const stats = getProjectStats(project.id);
          const client = clients.find(c => c.id === project.clientId);
          return (
            <div key={project.id} className="glass-card flex flex-col justify-between" style={{ minHeight: '180px' }}>
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: '8px' }}>
                  <div className="flex-col">
                    <div className="flex items-center gap-2">
                      <span style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        backgroundColor: project.color,
                        display: 'inline-block'
                      }} />
                      <h3 style={{ fontSize: '18px', fontWeight: '600' }}>{project.name}</h3>
                    </div>
                    {/* Client display */}
                    {client && (
                      <span className="flex items-center gap-1" style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: '20px', marginTop: '2px' }}>
                        <Briefcase size={10} />
                        {client.name}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => deleteProject(project.id)}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '4px',
                      borderRadius: 'var(--radius-sm)',
                      transition: 'var(--transition-premium)'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-danger)'}
                    onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex flex-col gap-2" style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '16px', marginTop: '12px' }}>
                  <div className="flex items-center gap-2">
                    <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                    <span>Total Tracked: <strong>{formatDurationShort(stats.totalDuration)}</strong></span>
                  </div>
                  {project.rate > 0 && (
                    <div className="flex items-center gap-2">
                      <span style={{ color: 'var(--text-muted)', width: '14px', display: 'inline-block', textAlign: 'center', fontWeight: 'bold' }}>
                        {currencySymbol}
                      </span>
                      <span>Rate: <strong>{formatCustomCurrency(project.rate)}/hr</strong></span>
                    </div>
                  )}
                </div>
              </div>

              {project.rate > 0 && stats.totalEarnings > 0 && (
                <div style={{
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '14px'
                }}>
                  <span style={{ color: 'var(--text-muted)' }}>Billable Amount:</span>
                  <span style={{ fontWeight: '600', color: 'var(--color-success)' }}>{formatCustomCurrency(stats.totalEarnings)}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
