import React, { useState } from 'react';
import { Plus, Trash2, Briefcase, Clock, Layers, ChevronDown, ChevronUp, Mail, MapPin } from 'lucide-react';
import { formatDurationShort } from '../utils';

export default function ClientsView({ clients, addClient, deleteClient, projects, timeEntries }) {
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [expandedClientId, setExpandedClientId] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!clientName.trim()) return;

    if (clients.some(c => c.name.toLowerCase() === clientName.trim().toLowerCase())) {
      alert('Client already exists!');
      return;
    }

    addClient({
      name: clientName.trim(),
      email: clientEmail.trim(),
      address: clientAddress.trim()
    });

    setClientName('');
    setClientEmail('');
    setClientAddress('');
  };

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

  const toggleExpand = (id) => {
    setExpandedClientId(prev => prev === id ? null : id);
  };

  return (
    <div className="animate-slide-in" style={{ maxWidth: '700px' }}>
      <h1 style={{ marginBottom: '24px' }}>Clients</h1>

      <form onSubmit={handleSubmit} className="glass-card flex-col animate-slide-in" style={{ gap: '16px', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '8px' }}>Create New Client</h2>
        
        <div className="form-group">
          <label className="form-label">Client Name</label>
          <div style={{ position: 'relative' }}>
            <Briefcase size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '36px' }}
              placeholder="e.g. Acme Corp"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Contact Email</label>
          <div style={{ position: 'relative' }}>
            <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
            <input
              type="email"
              className="form-input"
              style={{ paddingLeft: '36px' }}
              placeholder="e.g. billing@acme.com"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Billing Address</label>
          <textarea
            className="form-input"
            style={{ minHeight: '80px', resize: 'vertical' }}
            placeholder="e.g. 123 Enterprise Way, Suite 400"
            value={clientAddress}
            onChange={(e) => setClientAddress(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ height: '40px', width: 'fit-content' }}>
          <Plus size={16} />
          <span>Add Client</span>
        </button>
      </form>

      <div className="glass-card flex flex-col" style={{ gap: '0', padding: '0' }}>
        {clients.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No clients created yet. Add one above to group your projects!
          </div>
        ) : (
          clients.map((client, index) => {
            const stats = getClientStats(client.id);
            const isExpanded = expandedClientId === client.id;
            return (
              <div
                key={client.id}
                style={{
                  borderBottom: index === clients.length - 1 ? 'none' : '1px solid var(--border-color)',
                  transition: 'var(--transition-premium)'
                }}
              >
                {/* Main Client Row */}
                <div
                  className="flex justify-between items-center"
                  style={{
                    padding: '16px 24px',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}
                  onClick={() => toggleExpand(client.id)}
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

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteClient(client.id);
                      }}
                      style={{
                        border: 'none',
                        background: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: 'var(--radius-sm)',
                        transition: 'var(--transition-premium)'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-danger)'}
                      onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                    >
                      <Trash2 size={16} />
                    </button>
                    {isExpanded ? <ChevronUp size={18} style={{ color: 'var(--text-secondary)' }} /> : <ChevronDown size={18} style={{ color: 'var(--text-secondary)' }} />}
                  </div>
                </div>

                {/* Collapsible Details */}
                {isExpanded && (
                  <div className="animate-slide-in" style={{
                    padding: '0 24px 20px 24px',
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    borderTop: '1px solid var(--border-color)',
                    paddingTop: '16px',
                    backgroundColor: 'rgba(255,255,255,0.01)'
                  }}>
                    {client.email && (
                      <div className="flex items-center gap-2">
                        <Mail size={14} style={{ color: 'var(--text-muted)' }} />
                        <span>Email: <a href={`mailto:${client.email}`} style={{ color: 'var(--color-accent)', textDecoration: 'none' }}>{client.email}</a></span>
                      </div>
                    )}
                    {client.address && (
                      <div className="flex items-start gap-2">
                        <MapPin size={14} style={{ color: 'var(--text-muted)', marginTop: '2px' }} />
                        <span>Address: <span style={{ color: 'var(--text-primary)' }}>{client.address}</span></span>
                      </div>
                    )}
                    {!client.email && !client.address && (
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No billing details provided for this client.</span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
