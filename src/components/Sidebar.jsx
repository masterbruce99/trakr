import React from 'react';
import { Clock, Layers, Tag, BarChart2, Sun, Moon, Sparkles, Briefcase, ShieldCheck, Settings, Users } from 'lucide-react';

export default function Sidebar({ currentView, setCurrentView, theme, toggleTheme, userPlan, togglePlanMode, workspaceConfig, teamMembers }) {
  const navItems = [
    { id: 'timer', label: 'Timer', icon: Clock },
    { id: 'projects', label: 'Projects', icon: Layers },
    { id: 'clients', label: 'Clients', icon: Briefcase },
    { id: 'tags', label: 'Tags', icon: Tag },
    { id: 'reports', label: 'Reports', icon: BarChart2 },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Find owner dynamically
  const owner = teamMembers?.find(m => m.role === 'Owner') || { name: 'Master Wayne', email: 'wayne@trakr.app' };
  const initials = owner.name.split(' ').map(n => n[0]).join('').toUpperCase();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px', marginBottom: '32px' }}>
        <div className="flex items-center gap-2">
          <Sparkles size={22} className="animate-pulse" />
          <span style={{ fontSize: '20px', fontWeight: '700' }}>trakr<span>.</span></span>
        </div>
        <span style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text-muted)', paddingLeft: '8px', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%', whiteSpace: 'nowrap' }}>
          {workspaceConfig.name || "Wayne's Workspace"}
        </span>
      </div>

      <nav className="nav-links">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${currentView === item.id ? 'active' : ''}`}
              onClick={() => setCurrentView(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button className="nav-item" onClick={toggleTheme} style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left' }}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <div className="user-profile" style={{ alignItems: 'flex-start' }}>
          <div className="user-avatar" style={{ marginTop: '4px' }}>
            {initials}
          </div>
          <div className="flex-col" style={{ gap: '2px' }}>
            <div className="flex items-center gap-1">
              <span className="user-name">{owner.name}</span>
              {userPlan === 'owner' && (
                <span style={{
                  fontSize: '9px',
                  background: 'rgba(229,124,216,0.15)',
                  color: 'var(--color-accent)',
                  padding: '1px 5px',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '2px'
                }}>
                  <ShieldCheck size={10} />
                  Owner
                </span>
              )}
            </div>
            <span className="user-email">{owner.email}</span>
            <span style={{
              fontSize: '11px',
              fontWeight: '500',
              color: userPlan === 'owner' ? 'var(--color-success)' : 'var(--color-warning)'
            }}>
              {userPlan === 'owner' ? 'Lifetime Free Plan' : 'Free Tier (Simulated)'}
            </span>
          </div>
        </div>

        <button 
          onClick={togglePlanMode}
          className="btn"
          style={{ 
            background: 'rgba(255, 255, 255, 0.02)', 
            fontSize: '11px',
            padding: '8px 12px',
            width: '100%',
            color: 'var(--text-secondary)',
            border: '1px dashed var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            cursor: 'pointer',
            marginTop: '8px',
            transition: 'var(--transition-premium)'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          {userPlan === 'owner' ? '🕵️‍♂️ Simulate Free Plan' : '⚡ Return to Owner Mode'}
        </button>
      </div>
    </aside>
  );
}
