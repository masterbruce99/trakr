import React from 'react';
import { Clock, Layers, Tag, BarChart2, Sun, Moon, Sparkles, Briefcase, ShieldCheck, Settings, Users } from 'lucide-react';

export default function Sidebar({
  currentView,
  setCurrentView,
  theme,
  toggleTheme,
  userPlan,
  togglePlanMode,
  workspaceConfig,
  teamMembers,
  workspaces = [],
  activeWorkspaceId,
  setActiveWorkspaceId,
  createWorkspace
}) {
  const [showWorkspaceDropdown, setShowWorkspaceDropdown] = React.useState(false);
  const [newWsName, setNewWsName] = React.useState('');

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
  const activeWorkspace = workspaces.find(w => w.id === activeWorkspaceId) || workspaces[0] || workspaceConfig;

  return (
    <aside className="sidebar">
      <div className="sidebar-logo" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px', marginBottom: '32px', position: 'relative' }}>
        <div className="flex items-center gap-2">
          <Sparkles size={22} className="animate-pulse" style={{ color: 'var(--color-accent)' }} />
          <span style={{ fontSize: '20px', fontWeight: '700' }}>trakr<span>.</span></span>
        </div>
        
        {/* Workspace Dropdown Switcher Button */}
        <button
          onClick={() => setShowWorkspaceDropdown(!showWorkspaceDropdown)}
          className="flex items-center justify-between"
          style={{
            background: 'rgba(255,255,255,0.01)',
            border: '1px solid var(--border-color)',
            padding: '4px 10px',
            borderRadius: 'var(--radius-sm)',
            cursor: 'pointer',
            color: 'var(--text-muted)',
            fontSize: '11px',
            fontWeight: '500',
            width: '100%',
            maxWidth: '180px',
            transition: 'var(--transition-smooth)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
            e.currentTarget.style.color = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.01)';
            e.currentTarget.style.color = 'var(--text-muted)';
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {activeWorkspace.name}
          </span>
          <span style={{ fontSize: '9px', marginLeft: '6px', opacity: 0.7 }}>▼</span>
        </button>

        {showWorkspaceDropdown && (
          <div className="glass-card animate-slide-in" style={{
            position: 'absolute',
            top: '56px',
            left: '0',
            width: '190px',
            zIndex: 1000,
            padding: '8px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-lg)'
          }}>
            <div style={{ fontSize: '9px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px', padding: '0 4px', letterSpacing: '0.5px' }}>
              Workspaces
            </div>
            
            <div className="flex-col" style={{ gap: '4px', maxHeight: '160px', overflowY: 'auto' }}>
              {workspaces.map(ws => (
                <button
                  key={ws.id}
                  onClick={() => {
                    setActiveWorkspaceId(ws.id);
                    setShowWorkspaceDropdown(false);
                  }}
                  className="nav-item w-full flex items-center justify-between"
                  style={{
                    background: ws.id === activeWorkspaceId ? 'var(--bg-active)' : 'none',
                    border: 'none',
                    textAlign: 'left',
                    padding: '6px 8px',
                    fontSize: '12px',
                    borderRadius: 'var(--radius-sm)',
                    color: ws.id === activeWorkspaceId ? 'var(--color-accent)' : 'var(--text-primary)',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ws.name}</span>
                  {ws.id === activeWorkspaceId && <span style={{ fontSize: '10px' }}>✓</span>}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newWsName.trim()) return;
                createWorkspace(newWsName.trim());
                setNewWsName('');
                setShowWorkspaceDropdown(false);
              }}
              style={{
                borderTop: '1px solid var(--border-color)',
                marginTop: '8px',
                paddingTop: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <input
                type="text"
                placeholder="New workspace..."
                className="form-input"
                style={{ fontSize: '11px', padding: '5px 8px' }}
                value={newWsName}
                onChange={(e) => setNewWsName(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" style={{ padding: '5px', fontSize: '11px', justifyContent: 'center' }}>
                + Create
              </button>
            </form>
          </div>
        )}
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
