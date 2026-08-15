import React, { useState } from 'react';
import { Plus, Trash2, Briefcase, Clock, Layers } from 'lucide-react';
import { formatDurationShort } from '../utils';

export default function ClientsView({ clients, addClient, deleteClient, projects, timeEntries }) {
  const [clientName, setClientName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!clientName.trim()) return;

    if (clients.some(c => c.name.toLowerCase() === clientName.trim().toLowerCase())) {
      alert('Client already exists!');
      return;
    }

    addClient(clientName.trim());
    setClientName('');
  };

  // Calculate project count and total tracked time for each client
  const getClientStats = (clientId) => {
    const clientProjects = projects.filter(p => p.clientId === clientId);
    const projectIds = clientProjects.map(p => p.id);
    
    const clientEntries = timeEntries.filter(entry => projectIds.includes(entry.projectId));
    const totalDuration = clientEntries.reduce((sum, entry) => sum + entry.duration, 0);

    return {
      projectCount: clientProjects.length,
      totalDuration
    };
  };

  return (
    <div className="animate-slide-in" style={{ maxWidth: '700px' }}>
      <h1 style={{ marginBottom: '24px' }}>Clients</h1>

      <form onSubmit={handleSubmit} className="glass-card flex gap-2 items-center" style={{ marginBottom: '24px' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Briefcase size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: '36px' }}
            placeholder="Add a new client (e.g. Acme Corp)..."
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary" style={{ height: '40px' }}>
          <Plus size={16} />
          <span>Add Client</span>
        </button>
      </form>

      <div className="glass-card flex flex-col" style={{ gap: '12px', padding: '0' }}>
        {clients.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No clients created yet. Add one above to group your projects!
          </div>
        ) : (
          clients.map((client, index) => {
            const stats = getClientStats(client.id);
            return (
              <div
                key={client.id}
                className="flex justify-between items-center"
                style={{
                  padding: '16px 24px',
                  borderBottom: index === clients.length - 1 ? 'none' : '1px solid var(--border-color)',
                  transition: 'var(--transition-smooth)'
                }}
              >
                <div className="flex-col">
                  <div className="flex items-center gap-2" style={{ marginBottom: '4px' }}>
                    <Briefcase size={15} style={{ color: 'var(--color-accent)' }} />
                    <span style={{ fontWeight: '600', fontSize: '15px' }}>{client.name}</span>
                  </div>
                  
                  <div className="flex gap-4" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <span className="flex items-center gap-1">
                      <Layers size={12} style={{ color: 'var(--text-muted)' }} />
                      {stats.projectCount} Project{stats.projectCount !== 1 ? 's' : ''}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={12} style={{ color: 'var(--text-muted)' }} />
                      Tracked: {formatDurationShort(stats.totalDuration)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => deleteClient(client.id)}
                  style={{
                    border: 'none',
                    background: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '6px',
                    borderRadius: 'var(--radius-sm)',
                    transition: 'var(--transition-smooth)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-danger)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
