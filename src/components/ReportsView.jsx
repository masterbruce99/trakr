import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { DollarSign, Clock, Layers, Calendar, Sparkles, Lock, Download, ArrowRight, Users } from 'lucide-react';
import { formatDurationShort } from '../utils';

export default function ReportsView({ timeEntries, projects, teamMembers, userPlan, workspaceConfig }) {
  // Filtering States
  const [dateRangeMode, setDateRangeMode] = useState('week'); // 'today', 'yesterday', 'week', 'month', 'custom'
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  
  // Workspace Logs Auditor state
  const [activeAuditTab, setActiveAuditTab] = useState(null); // null, 'projects', 'tags', 'durations'
  
  // Team filter
  const [filterUserId, setFilterUserId] = useState('');

  const currencySymbol = workspaceConfig?.currency || '$';

  const formatCustomCurrency = (amount) => {
    return `${currencySymbol}${parseFloat(amount).toFixed(2)}`;
  };

  // FILTER ENTRIES DYNAMICALLY
  const getFilteredEntries = () => {
    const today = new Date();
    
    const todayMidnight = new Date(today);
    todayMidnight.setHours(0, 0, 0, 0);

    const yesterdayMidnight = new Date(todayMidnight);
    yesterdayMidnight.setDate(yesterdayMidnight.getDate() - 1);

    return timeEntries.filter(entry => {
      // 1. Filter by Team User
      if (filterUserId && entry.userId !== filterUserId) {
        return false;
      }

      // 2. Filter by Date Range
      const entryDate = new Date(entry.startTime);
      const entryTimeMs = entryDate.getTime();

      switch (dateRangeMode) {
        case 'today':
          return entryDate.toDateString() === today.toDateString();
          
        case 'yesterday':
          return entryDate.toDateString() === yesterdayMidnight.toDateString();
          
        case 'week': {
          const sevenDaysAgo = new Date(todayMidnight);
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          return entryDate >= sevenDaysAgo;
        }
          
        case 'month': {
          const thirtyDaysAgo = new Date(todayMidnight);
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          return entryDate >= thirtyDaysAgo;
        }
          
        case 'custom': {
          const startMs = customStart ? new Date(customStart).getTime() : 0;
          const endMs = customEnd ? new Date(customEnd).getTime() + (24 * 3600000 - 1) : Infinity;
          return entryTimeMs >= startMs && entryTimeMs <= endMs;
        }
          
        default:
          return true;
      }
    });
  };

  const filteredEntries = getFilteredEntries();

  // 1. CALCULATE SUMMARY STATS
  const totalSeconds = filteredEntries.reduce((sum, e) => sum + e.duration, 0);
  
  const billableEntries = filteredEntries.filter(e => e.billable);
  const billableSeconds = billableEntries.reduce((sum, e) => sum + e.duration, 0);
  
  const totalEarnings = filteredEntries.reduce((sum, entry) => {
    if (entry.billable && entry.projectId) {
      const project = projects.find(p => p.id === entry.projectId);
      if (project && project.rate > 0) {
        return sum + (entry.duration / 3600) * project.rate;
      }
    }
    return sum;
  }, 0);

  const activeProjectIds = new Set(filteredEntries.map(e => e.projectId).filter(Boolean));
  const activeProjectsCount = activeProjectIds.size;

  // 2. DATA FOR BAR CHART
  const getBarChartData = () => {
    const data = [];
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    let daysToInclude = 7;
    if (dateRangeMode === 'today') daysToInclude = 1;
    else if (dateRangeMode === 'yesterday') daysToInclude = 1;
    else if (dateRangeMode === 'month') daysToInclude = 30;
    else if (dateRangeMode === 'custom') {
      if (customStart && customEnd) {
        const diffTime = Math.abs(new Date(customEnd) - new Date(customStart));
        daysToInclude = Math.min(30, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1);
      } else {
        daysToInclude = 7;
      }
    }

    for (let i = daysToInclude - 1; i >= 0; i--) {
      const d = new Date();
      if (dateRangeMode === 'yesterday') {
        d.setDate(d.getDate() - 1);
      } else if (dateRangeMode === 'custom' && customEnd) {
        const endDate = new Date(customEnd);
        d.setTime(endDate.getTime() - i * 24 * 3600000);
      } else {
        d.setDate(d.getDate() - i);
      }

      const label = daysToInclude > 10 
        ? `${d.getMonth() + 1}/${d.getDate()}`
        : weekdays[d.getDay()];

      const dateStr = d.toDateString();
      
      const daySeconds = filteredEntries
        .filter(entry => new Date(entry.startTime).toDateString() === dateStr)
        .reduce((sum, entry) => sum + entry.duration, 0);
      
      const hours = Math.round((daySeconds / 3600) * 10) / 10;
      
      data.push({
        name: label,
        hours: hours,
        date: d.toLocaleDateString([], { month: 'short', day: 'numeric' })
      });
    }
    return data;
  };

  const dailyData = getBarChartData();

  // 3. DATA FOR PIE CHART (Project Breakdown)
  const getProjectBreakdownData = () => {
    const dataMap = {};
    
    filteredEntries.forEach(entry => {
      let projName = 'No Project';
      let color = '#6b778c';
      
      if (entry.projectId) {
        const project = projects.find(p => p.id === entry.projectId);
        if (project) {
          projName = project.name;
          color = project.color;
        }
      }
      
      if (!dataMap[projName]) {
        dataMap[projName] = {
          name: projName,
          value: 0,
          color: color
        };
      }
      dataMap[projName].value += entry.duration;
    });

    return Object.values(dataMap).map(item => {
      const hours = Math.round((item.value / 3600) * 100) / 100;
      return {
        ...item,
        value: hours
      };
    }).filter(item => item.value > 0);
  };

  const pieData = getProjectBreakdownData();

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-light)',
          padding: '10px 14px',
          borderRadius: 'var(--radius-sm)',
          boxShadow: 'var(--shadow-md)'
        }}>
          <p style={{ fontWeight: '600', fontSize: '13px', margin: 0, color: 'var(--text-primary)' }}>{payload[0].name}</p>
          <p style={{ color: 'var(--color-accent)', fontSize: '14px', fontWeight: 'bold', margin: '4px 0 0' }}>
            {payload[0].value} hrs
          </p>
        </div>
      );
    }
    return null;
  };

  // CSV EXPORTER
  const exportToCSV = () => {
    if (userPlan !== 'owner') {
      alert("Only the workspace Owner can download CSV exports. Please switch to Owner Mode.");
      return;
    }
    const pwd = prompt("Enter owner password to download this CSV report:");
    if (pwd !== 'helloworld') {
      alert("Incorrect owner password. Access denied.");
      return;
    }

    if (filteredEntries.length === 0) {
      alert("No time entries recorded in the selected period to export.");
      return;
    }

    const headers = ['Description', 'Project', 'Client', 'Team Member', 'Tags', 'Billable', 'Start Time', 'End Time', 'Duration (Seconds)', 'Duration (Formatted)'];
    const rows = filteredEntries.map(entry => {
      const project = projects.find(p => p.id === entry.projectId);
      const projName = project ? project.name : 'No Project';
      const clientName = project ? (projects.find(c => c.id === project.clientId)?.name || 'No Client') : 'No Client';
      const member = teamMembers.find(m => m.id === entry.userId);
      const memberName = member ? member.name : 'Master Wayne';
      const tagsStr = (entry.tags || []).join('; ');
      
      const formatTime = (iso) => new Date(iso).toLocaleString();

      return [
        `"${(entry.description || 'No Description').replace(/"/g, '""')}"`,
        `"${projName.replace(/"/g, '""')}"`,
        `"${clientName.replace(/"/g, '""')}"`,
        `"${memberName.replace(/"/g, '""')}"`,
        `"${tagsStr.replace(/"/g, '""')}"`,
        entry.billable ? 'Yes' : 'No',
        `"${formatTime(entry.startTime)}"`,
        `"${formatTime(entry.endTime)}"`,
        entry.duration,
        `"${formatDurationShort(entry.duration)}"`
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `trakr_report_${dateRangeMode}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const showPaywall = userPlan === 'simulated_free';

  return (
    <div className="animate-slide-in flex-col" style={{ gap: '32px', position: 'relative' }}>
      
      {/* HEADER ROW */}
      <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '16px' }}>
        <h1>Reports & Analytics</h1>
        
        <button 
          onClick={exportToCSV}
          disabled={showPaywall} 
          className="btn btn-secondary"
          style={{ height: '40px', opacity: showPaywall ? 0.3 : 1 }}
        >
          <Download size={15} />
          <span>Export CSV</span>
        </button>
      </div>

      {/* FILTER CONTROL BAR */}
      <div className="glass-card flex items-center justify-between" style={{
        padding: '12px 20px',
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-color)',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        {/* Date Ranges & Team selectors */}
        <div className="flex items-center gap-4" style={{ flexWrap: 'wrap' }}>
          {/* Quick select range */}
          <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
            {['today', 'yesterday', 'week', 'month', 'custom'].map((mode) => (
              <button
                key={mode}
                className="btn"
                disabled={showPaywall}
                style={{
                  padding: '6px 12px',
                  fontSize: '13px',
                  borderRadius: 'var(--radius-sm)',
                  background: dateRangeMode === mode ? 'var(--bg-active)' : 'transparent',
                  color: dateRangeMode === mode ? 'var(--text-primary)' : 'var(--text-secondary)',
                  border: dateRangeMode === mode ? '1px solid var(--border-light)' : '1px solid transparent',
                  cursor: 'pointer',
                  transition: 'var(--transition-premium)',
                  textTransform: 'capitalize'
                }}
                onClick={() => setDateRangeMode(mode)}
              >
                {mode === 'week' ? 'This Week' : mode === 'month' ? 'Last 30 Days' : mode}
              </button>
            ))}
          </div>

          {/* Team Member selection filter */}
          <div className="flex items-center gap-1.5" style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: '16px' }}>
            <Users size={14} style={{ color: 'var(--text-secondary)' }} />
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Member:</span>
            <select
              className="form-input"
              disabled={showPaywall}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                height: '32px',
                width: '150px',
                background: 'var(--bg-primary)'
              }}
              value={filterUserId}
              onChange={(e) => setFilterUserId(e.target.value)}
            >
              <option value="">All Team Members</option>
              {teamMembers.map(m => (
                <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
              ))}
            </select>
          </div>
        </div>

        {/* Custom Range Fields */}
        {dateRangeMode === 'custom' && !showPaywall && (
          <div className="flex items-center gap-2 animate-slide-in" style={{ flexWrap: 'wrap' }}>
            <input
              type="date"
              className="form-input"
              style={{ padding: '6px 10px', fontSize: '13px', width: '140px', background: 'var(--bg-primary)' }}
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
            />
            <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
            <input
              type="date"
              className="form-input"
              style={{ padding: '6px 10px', fontSize: '13px', width: '140px', background: 'var(--bg-primary)' }}
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* PAYWALL BLUR */}
      {showPaywall && (
        <div style={{
          position: 'absolute',
          top: '150px',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 10,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '40px 20px'
        }}>
          <div className="glass-card flex-col items-center text-center" style={{
            maxWidth: '520px',
            padding: '40px',
            border: '1px solid rgba(229,124,216,0.3)',
            background: 'linear-gradient(135deg, rgba(15,15,20,0.95) 0%, rgba(20,10,25,0.98) 100%)',
            boxShadow: '0 12px 40px rgba(229, 124, 216, 0.15)',
            backdropFilter: 'blur(24px)'
          }}>
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              backgroundColor: 'rgba(229, 124, 216, 0.1)',
              color: 'var(--color-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px'
            }}>
              <Lock size={28} />
            </div>
            
            <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '12px' }}>Unlock Pro Reports & Analytics</h2>
            
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', marginBottom: '28px' }}>
              Detailed date-range tracking filters, project breakdown visualizers, and offline CSV exporting are Pro features. Upgrade your workspace to get unlimited insights.
            </p>
            
            <div className="flex-col gap-3 items-center">
              <button 
                className="btn btn-primary" 
                style={{ width: '100%', maxWidth: '300px' }}
                onClick={() => alert("Simulation Paywall: Stripe checkout portal runs here in production.")}
              >
                <Sparkles size={16} />
                <span>Upgrade Workspace to Pro</span>
              </button>
              
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
                💡 Owner Override: Toggle <strong>Simulate Free Plan</strong> off in your sidebar profile to bypass this screen.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* DASHBOARD CHARTS */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '32px',
        filter: showPaywall ? 'blur(10px)' : 'none',
        pointerEvents: showPaywall ? 'none' : 'auto',
        userSelect: showPaywall ? 'none' : 'auto',
        transition: 'var(--transition-premium)'
      }}>
        {/* SUMMARY CARDS */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: '20px'
        }}>
          <div className="glass-card flex items-center gap-4">
            <div style={{
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(229, 124, 216, 0.1)',
              color: 'var(--color-accent)'
            }}>
              <Clock size={24} />
            </div>
            <div className="flex-col">
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Total Time</span>
              <span style={{ fontSize: '22px', fontWeight: '700' }}>{formatDurationShort(totalSeconds)}</span>
            </div>
          </div>

          <div className="glass-card flex items-center gap-4">
            <div style={{
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(75, 200, 127, 0.1)',
              color: 'var(--color-success)'
            }}>
              <Calendar size={24} />
            </div>
            <div className="flex-col">
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Billable Time</span>
              <span style={{ fontSize: '22px', fontWeight: '700' }}>{formatDurationShort(billableSeconds)}</span>
            </div>
          </div>

          <div className="glass-card flex items-center gap-4">
            <div style={{
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(255, 171, 0, 0.1)',
              color: 'var(--color-warning)'
            }}>
              <DollarSign size={24} />
            </div>
            <div className="flex-col">
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Billable Amount</span>
              <span style={{ fontSize: '22px', fontWeight: '700', color: 'var(--color-success)' }}>
                {formatCustomCurrency(totalEarnings)}
              </span>
            </div>
          </div>

          <div className="glass-card flex items-center gap-4">
            <div style={{
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(0, 184, 217, 0.1)',
              color: '#00b8d9'
            }}>
              <Layers size={24} />
            </div>
            <div className="flex-col">
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Active Projects</span>
              <span style={{ fontSize: '22px', fontWeight: '700' }}>{activeProjectsCount}</span>
            </div>
          </div>
        </div>

        {/* WORKSPACE LOGS AUDITOR PANEL */}
        {(() => {
          const noProj = filteredEntries.filter(e => !e.projectId);
          const noTags = filteredEntries.filter(e => !e.tags || e.tags.length === 0);
          const anomalies = filteredEntries.filter(e => e.duration < 60 || e.duration > 43200);

          return (
            <div className="glass-card flex-col animate-slide-in" style={{ gap: '16px' }}>
              <h2 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Sparkles size={18} style={{ color: 'var(--color-accent)' }} />
                <span>Workspace Logs Auditor</span>
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                Review formatting consistency and spot anomalous durations in your tracked cards.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginTop: '4px' }}>
                <button
                  onClick={() => setActiveAuditTab(activeAuditTab === 'projects' ? null : 'projects')}
                  className="btn flex-col items-center text-center"
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    background: activeAuditTab === 'projects' ? 'var(--bg-active)' : 'rgba(255,255,255,0.01)',
                    cursor: 'pointer',
                    gap: '6px'
                  }}
                >
                  <span style={{ fontSize: '24px', fontWeight: '800', color: noProj.length > 0 ? 'var(--color-warning)' : 'var(--color-success)' }}>
                    {noProj.length}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Missing Projects</span>
                </button>

                <button
                  onClick={() => setActiveAuditTab(activeAuditTab === 'tags' ? null : 'tags')}
                  className="btn flex-col items-center text-center"
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    background: activeAuditTab === 'tags' ? 'var(--bg-active)' : 'rgba(255,255,255,0.01)',
                    cursor: 'pointer',
                    gap: '6px'
                  }}
                >
                  <span style={{ fontSize: '24px', fontWeight: '800', color: noTags.length > 0 ? 'var(--color-warning)' : 'var(--color-success)' }}>
                    {noTags.length}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Missing Tags</span>
                </button>

                <button
                  onClick={() => setActiveAuditTab(activeAuditTab === 'durations' ? null : 'durations')}
                  className="btn flex-col items-center text-center"
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    background: activeAuditTab === 'durations' ? 'var(--bg-active)' : 'rgba(255,255,255,0.01)',
                    cursor: 'pointer',
                    gap: '6px'
                  }}
                >
                  <span style={{ fontSize: '24px', fontWeight: '800', color: anomalies.length > 0 ? '#ff5630' : 'var(--color-success)' }}>
                    {anomalies.length}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Anomalous Durations</span>
                </button>
              </div>

              {/* Auditor Expansion Results list */}
              {activeAuditTab && (
                <div className="animate-slide-in flex-col" style={{
                  marginTop: '12px',
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '16px',
                  gap: '8px'
                }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Audit Results: {activeAuditTab === 'projects' ? 'Missing Projects' : activeAuditTab === 'tags' ? 'Missing Tags' : 'Anomalous Durations'}
                  </div>

                  {(() => {
                    const list = activeAuditTab === 'projects' ? noProj : activeAuditTab === 'tags' ? noTags : anomalies;
                    if (list.length === 0) {
                      return <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>No logs flagged in this category.</div>;
                    }
                    return (
                      <div className="flex-col" style={{ gap: '6px', maxHeight: '200px', overflowY: 'auto' }}>
                        {list.map(entry => (
                          <div key={entry.id} className="flex justify-between items-center" style={{
                            padding: '8px 12px',
                            background: 'rgba(255,255,255,0.01)',
                            border: '1px solid var(--border-color)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '13px'
                          }}>
                            <div className="flex-col" style={{ gap: '2px' }}>
                              <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{entry.description || 'No Description'}</span>
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                {new Date(entry.startTime).toLocaleDateString()} at {new Date(entry.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <span style={{ fontFamily: 'monospace', fontWeight: '500', color: 'var(--text-secondary)' }}>
                              {formatDurationShort(entry.duration)}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          );
        })()}

        {/* CHARTS CONTAINER */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px'
        }}>
          {/* Weekly Hours Bar Chart */}
          <div className="glass-card">
            <h2 style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '20px' }}>Activity (Hours / Day)</h2>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={12} tickLine={false} />
                  <YAxis stroke="var(--text-secondary)" fontSize={12} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} />
                  <Bar dataKey="hours" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Project Allocation Pie Chart */}
          <div className="glass-card">
            <h2 style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '20px' }}>Projects Breakdown</h2>
            <div style={{ width: '100%', height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {pieData.length === 0 ? (
                <span style={{ color: 'var(--text-muted)' }}>No project details to display</span>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            {/* Pie Chart Legend */}
            <div className="flex" style={{ flexWrap: 'wrap', gap: '12px 16px', justifyContent: 'center', marginTop: '16px' }}>
              {pieData.map((item) => (
                <div key={item.name} className="flex items-center gap-1.5" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: item.color }} />
                  <span>{item.name}</span>
                  <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>({item.value}h)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
