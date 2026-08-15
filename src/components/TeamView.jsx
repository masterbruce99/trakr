import React, { useState } from 'react';
import { Plus, Trash2, Users, Shield, Briefcase, Clock, Mail } from 'lucide-react';
import { formatDurationShort } from '../utils';

export default function TeamView({ teamMembers, addTeamMember, deleteTeamMember, timeEntries, projects }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Member'); // 'Admin', 'Member', 'Contractor'
  const [isAdding, setIsAdding] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    if (teamMembers.some(m => m.email.toLowerCase() === email.trim().toLowerCase())) {
      alert('A team member with this email already exists!');
      return;
    }

    addTeamMember({
      name: name.trim(),
      email: email.trim(),
      role
    });

    setName('');
    setEmail('');
    setRole('Member');
    setIsAdding(false);
  };

  // Calculate statistics for each member
  const getMemberStats = (memberId) => {
    const memberEntries = timeEntries.filter(entry => entry.userId === memberId);
    const totalDuration = memberEntries.reduce((sum, entry) => sum + entry.duration, 0);
    const activeProjectIds = new Set(memberEntries.map(e => e.projectId).filter(Boolean));

    return {
      totalDuration,
      projectCount: activeProjectIds.size
    };
  };

  return (
    <div className="animate-slide-in" style={{ maxWidth: '800px' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px' }}>
        <h1>Team Management</h1>
        {!isAdding && (
          <button className="btn btn-primary" onClick={() => setIsAdding(true)}>
            <Plus size={16} />
            <span>Invite Member</span>
          </button>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="glass-card flex-col animate-slide-in" style={{ gap: '16px', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '18px', marginBottom: '8px' }}>Invite New Team Member</h2>
          
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="e.g. john.doe@trakr.app"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Workspace Role</label>
            <select
              className="form-input"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="Admin">Admin (Full Settings Access)</option>
              <option value="Member">Member (Standard Track Access)</option>
              <option value="Contractor">Contractor (Limited Access)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2" style={{ marginTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAdding(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Send Invitation
            </button>
          </div>
        </form>
      )}

      {/* TEAM MEMBERS LIST */}
      <div className="glass-card flex flex-col" style={{ gap: '0', padding: '0' }}>
        {teamMembers.map((member, index) => {
          const stats = getMemberStats(member.id);
          const isOwner = member.role === 'Owner';
          return (
            <div
              key={member.id}
              className="flex justify-between items-center"
              style={{
                padding: '16px 24px',
                borderBottom: index === teamMembers.length - 1 ? 'none' : '1px solid var(--border-color)',
                transition: 'var(--transition-premium)'
              }}
            >
              <div className="flex items-center gap-4">
                {/* Initials Avatar */}
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: isOwner 
                    ? 'linear-gradient(135deg, var(--color-accent) 0%, #7c3aed 100%)'
                    : 'var(--bg-hover)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '600',
                  fontSize: '14px',
                  boxShadow: isOwner ? '0 4px 10px rgba(124, 58, 237, 0.2)' : 'none'
                }}>
                  {member.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                </div>

                <div className="flex-col">
                  <div className="flex items-center gap-2" style={{ marginBottom: '2px' }}>
                    <span style={{ fontWeight: '600', fontSize: '15px' }}>{member.name}</span>
                    {/* Role badge */}
                    <span style={{
                      fontSize: '9px',
                      background: isOwner 
                        ? 'rgba(229,124,216,0.15)' 
                        : member.role === 'Admin'
                          ? 'rgba(16,185,129,0.15)'
                          : 'rgba(255,255,255,0.06)',
                      color: isOwner 
                        ? 'var(--color-accent)' 
                        : member.role === 'Admin'
                          ? 'var(--color-success)'
                          : 'var(--text-secondary)',
                      padding: '2px 6px',
                      borderRadius: 'var(--radius-sm)',
                      fontWeight: '700',
                      textTransform: 'uppercase'
                    }}>
                      {member.role}
                    </span>
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{member.email}</span>
                </div>
              </div>

              <div className="flex items-center gap-6">
                {/* Member stats */}
                <div className="flex gap-4" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <span className="flex items-center gap-1">
                    <Briefcase size={12} style={{ color: 'var(--text-muted)' }} />
                    {stats.projectCount} Project{stats.projectCount !== 1 ? 's' : ''}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={12} style={{ color: 'var(--text-muted)' }} />
                    {formatDurationShort(stats.totalDuration)}
                  </span>
                </div>

                {/* Delete button (owner cannot be deleted) */}
                {!isOwner ? (
                  <button
                    onClick={() => deleteTeamMember(member.id)}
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
                ) : (
                  <div style={{ width: '28px' }} />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
