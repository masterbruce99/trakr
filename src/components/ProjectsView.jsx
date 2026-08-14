import React, { useState } from 'react';
import { Plus, Trash2, DollarSign, Clock, Tag } from 'lucide-react';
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

export default function ProjectsView({ projects, addProject, deleteProject, timeEntries }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [rate, setRate] = useState('0');
  const [isCreating, setIsCreating] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    addProject({
      name: name.trim(),
      color,
      rate: parseFloat(rate) || 0
    });

    setName('');
    setColor(PROJECT_COLORS[0]);
    setRate('0');
    setIsCreating(false);
  };

  // Calculate stats per project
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
        <form onSubmit={handleSubmit} className="glass-card animate-slide-in" style={{ marginBottom: '24px', maxWidth: '600px' }}>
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
            <label className="form-label">Hourly Billing Rate ($)</label>
            <div style={{ position: 'relative' }}>
              <DollarSign size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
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
                    transition: 'var(--transition-smooth)'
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

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: '20px'
      }}>
        {projects.map((project) => {
          const stats = getProjectStats(project.id);
          return (
            <div key={project.id} className="glass-card flex flex-col justify-between" style={{ minHeight: '160px' }}>
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: '12px' }}>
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
                  <button
                    onClick={() => deleteProject(project.id)}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '4px',
                      borderRadius: 'var(--radius-sm)',
                      transition: 'var(--transition-smooth)'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-danger)'}
                    onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex flex-col gap-2" style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '16px' }}>
                  <div className="flex items-center gap-2">
                    <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                    <span>Total Tracked: <strong>{formatDurationShort(stats.totalDuration)}</strong></span>
                  </div>
                  {project.rate > 0 && (
                    <div className="flex items-center gap-2">
                      <DollarSign size={14} style={{ color: 'var(--text-muted)' }} />
                      <span>Rate: <strong>{formatCurrency(project.rate)}/hr</strong></span>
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
                  <span style={{ fontWeight: '600', color: 'var(--color-success)' }}>{formatCurrency(stats.totalEarnings)}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
