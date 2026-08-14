import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { DollarSign, Clock, Layers, Calendar } from 'lucide-react';
import { formatCurrency, formatDurationShort } from '../utils';

export default function ReportsView({ timeEntries, projects }) {
  
  // 1. CALCULATE SUMMARY STATS
  const totalSeconds = timeEntries.reduce((sum, e) => sum + e.duration, 0);
  
  const billableEntries = timeEntries.filter(e => e.billable);
  const billableSeconds = billableEntries.reduce((sum, e) => sum + e.duration, 0);
  
  const totalEarnings = timeEntries.reduce((sum, entry) => {
    if (entry.billable && entry.projectId) {
      const project = projects.find(p => p.id === entry.projectId);
      if (project && project.rate > 0) {
        return sum + (entry.duration / 3600) * project.rate;
      }
    }
    return sum;
  }, 0);

  const activeProjectIds = new Set(timeEntries.map(e => e.projectId).filter(Boolean));
  const activeProjectsCount = activeProjectIds.size;

  // 2. DATA FOR BAR CHART (Last 7 Days)
  const getDailyChartData = () => {
    const data = [];
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    // Generate last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayName = weekdays[d.getDay()];
      const dateStr = d.toDateString();
      
      // Calculate total duration for this day
      const daySeconds = timeEntries
        .filter(entry => new Date(entry.startTime).toDateString() === dateStr)
        .reduce((sum, entry) => sum + entry.duration, 0);
      
      // Convert to hours (rounded to 1 decimal place)
      const hours = Math.round((daySeconds / 3600) * 10) / 10;
      
      data.push({
        name: dayName,
        hours: hours,
        date: d.toLocaleDateString([], { month: 'short', day: 'numeric' })
      });
    }
    return data;
  };

  const dailyData = getDailyChartData();

  // 3. DATA FOR PIE CHART (Project Breakdown)
  const getProjectBreakdownData = () => {
    const dataMap = {};
    
    timeEntries.forEach(entry => {
      let projName = 'No Project';
      let color = '#6b778c'; // Slate Grey for No Project
      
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
      // Convert value from seconds to hours (rounded)
      const hours = Math.round((item.value / 3600) * 100) / 100;
      return {
        ...item,
        value: hours
      };
    }).filter(item => item.value > 0);
  };

  const pieData = getProjectBreakdownData();

  // Custom Tooltip for charts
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

  return (
    <div className="animate-slide-in flex-col" style={{ gap: '32px' }}>
      <h1>Reports & Analytics</h1>

      {/* SUMMARY STATISTICS CARDS */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: '20px'
      }}>
        {/* Total Time */}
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

        {/* Billable Time */}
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

        {/* Earnings */}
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
              {formatCurrency(totalEarnings)}
            </span>
          </div>
        </div>

        {/* Projects */}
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
  );
}
