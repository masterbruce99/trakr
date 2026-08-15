import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Folder, Tag as TagIcon, DollarSign, Trash2, Calendar, Plus, Clock, ListPlus, Check, Search, Filter, Layers, Users, X, FileText, ChevronRight } from 'lucide-react';
import { formatDuration, groupEntriesByDate } from '../utils';

// Helpers to format date/time values for inputs
const toLocalDateTimeString = (date) => {
  const tzOffset = date.getTimezoneOffset() * 60000;
  return new Date(date - tzOffset).toISOString().slice(0, 16);
};

const formatTimeForInput = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  return [
    d.getHours().toString().padStart(2, '0'),
    d.getMinutes().toString().padStart(2, '0')
  ].join(':');
};

const formatDateForInput = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  return [
    d.getFullYear(),
    (d.getMonth() + 1).toString().padStart(2, '0'),
    d.getDate().toString().padStart(2, '0')
  ].join('-');
};

export default function TimerView({
  timeEntries,
  projects,
  tags,
  clients,
  tasks,
  teamMembers,
  addProject,
  addTag,
  addClient,
  addTimeEntry,
  deleteTimeEntry,
  updateTimeEntry,
  activeTimer,
  startTimer,
  stopTimer,
  userPlan,
  workspaceConfig
}) {
  // View toggle state ('list' vs 'calendar')
  const [viewMode, setViewMode] = useState('list');

  // Tracker Bar States
  const [desc, setDesc] = useState('');
  const [selectedProjId, setSelectedProjId] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [billable, setBillable] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  // Manual Mode States
  const [isManualMode, setIsManualMode] = useState(false);
  const [manualStart, setManualStart] = useState(() => {
    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - 1);
    return toLocalDateTimeString(oneHourAgo);
  });
  const [manualEnd, setManualEnd] = useState(() => toLocalDateTimeString(new Date()));

  // Dropdowns States
  const [showProjDropdown, setShowProjDropdown] = useState(false);
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [showTaskDropdown, setShowTaskDropdown] = useState(false);
  
  const [newProjName, setNewProjName] = useState('');
  const [newProjClient, setNewProjClient] = useState('');
  const [newTagName, setNewTagName] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProjId, setFilterProjId] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [filterClientId, setFilterClientId] = useState('');

  // Active edit side-pane state
  const [editingEntryId, setEditingEntryId] = useState(null);

  const projDropdownRef = useRef(null);
  const tagDropdownRef = useRef(null);
  const taskDropdownRef = useRef(null);

  const currencySymbol = workspaceConfig?.currency || '$';

  // Sync Timer Bar states
  useEffect(() => {
    if (activeTimer) {
      setDesc(activeTimer.description || '');
      setSelectedProjId(activeTimer.projectId || '');
      setSelectedTaskId(activeTimer.taskId || '');
      setSelectedTags(activeTimer.tags || []);
      setBillable(activeTimer.billable || false);
      setIsManualMode(false);
    } else if (!isManualMode) {
      setDesc('');
      setSelectedProjId('');
      setSelectedTaskId('');
      setSelectedTags([]);
      setBillable(false);
      setElapsed(0);
    }
  }, [activeTimer]);

  // Handle active timer ticking
  useEffect(() => {
    let interval = null;
    if (activeTimer) {
      const calculateElapsed = () => {
        const start = new Date(activeTimer.startTime).getTime();
        const now = new Date().getTime();
        setElapsed(Math.floor((now - start) / 1000));
      };
      
      calculateElapsed();
      interval = setInterval(calculateElapsed, 1000);
    } else {
      setElapsed(0);
    }
    return () => clearInterval(interval);
  }, [activeTimer]);

  // Click outside listener for dropdowns
  useEffect(() => {
    function handleClickOutside(event) {
      if (projDropdownRef.current && !projDropdownRef.current.contains(event.target)) {
        setShowProjDropdown(false);
      }
      if (tagDropdownRef.current && !tagDropdownRef.current.contains(event.target)) {
        setShowTagDropdown(false);
      }
      if (taskDropdownRef.current && !taskDropdownRef.current.contains(event.target)) {
        setShowTaskDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleStartStop = () => {
    if (activeTimer) {
      stopTimer({
        description: desc,
        projectId: selectedProjId,
        taskId: selectedTaskId,
        tags: selectedTags,
        billable: billable
      });
    } else {
      startTimer({
        description: desc,
        projectId: selectedProjId,
        taskId: selectedTaskId,
        tags: selectedTags,
        billable: billable
      });
    }
  };

  const handleManualAdd = (e) => {
    e.preventDefault();
    const startMs = new Date(manualStart).getTime();
    const endMs = new Date(manualEnd).getTime();
    
    if (isNaN(startMs) || isNaN(endMs)) {
      alert('Please select valid start and end dates/times.');
      return;
    }

    if (endMs <= startMs) {
      alert('End time must be after the start time.');
      return;
    }

    const duration = Math.floor((endMs - startMs) / 1000);

    const newEntry = {
      id: 'time_' + Math.random().toString(36).substr(2, 9),
      description: desc,
      projectId: selectedProjId,
      taskId: selectedTaskId,
      tags: selectedTags,
      billable: billable,
      startTime: new Date(manualStart).toISOString(),
      endTime: new Date(manualEnd).toISOString(),
      duration: duration,
      userId: 'master_wayne_owner'
    };

    addTimeEntry(newEntry);

    setDesc('');
    setSelectedProjId('');
    setSelectedTaskId('');
    setSelectedTags([]);
    setBillable(false);
    
    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - 1);
    setManualStart(toLocalDateTimeString(oneHourAgo));
    setManualEnd(toLocalDateTimeString(new Date()));
  };

  const handleCreateProjectInline = (e) => {
    e.preventDefault();
    if (!newProjName.trim()) return;

    if (userPlan === 'simulated_free' && projects.length >= 3) {
      alert("You have reached the Free Plan limit of 3 projects. Toggle Owner Mode in the sidebar or upgrade to create more projects!");
      return;
    }

    const colors = ['#e57cd8', '#4bc87f', '#00b8d9', '#ffab00', '#6554c0', '#ff5630'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    
    const newProj = addProject({
      name: newProjName.trim(),
      color: randomColor,
      rate: workspaceConfig.defaultRate || 0,
      clientId: newProjClient
    });

    if (newProj) {
      setSelectedProjId(newProj.id);
    }
    setNewProjName('');
    setNewProjClient('');
    setShowProjDropdown(false);
  };

  const handleCreateTagInline = (e) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    const exists = tags.some(t => t.name.toLowerCase() === newTagName.trim().toLowerCase());
    if (exists) {
      const existingTag = tags.find(t => t.name.toLowerCase() === newTagName.trim().toLowerCase());
      if (!selectedTags.includes(existingTag.name)) {
        setSelectedTags([...selectedTags, existingTag.name]);
      }
    } else {
      const newTag = addTag(newTagName.trim());
      setSelectedTags([...selectedTags, newTag.name]);
    }
    setNewTagName('');
  };

  const toggleTagSelection = (tagName) => {
    if (selectedTags.includes(tagName)) {
      setSelectedTags(selectedTags.filter(t => t !== tagName));
    } else {
      setSelectedTags([...selectedTags, tagName]);
    }
  };

  const handleRestartEntry = (entry) => {
    startTimer({
      description: entry.description,
      projectId: entry.projectId,
      taskId: entry.taskId,
      tags: entry.tags,
      billable: entry.billable
    });
  };

  // IN-PLACE TIME/DATE EDIT HANDLERS
  const handleEditStartTime = (id, currentStart, newTimeValue) => {
    const d = new Date(currentStart);
    const [hrs, mins] = newTimeValue.split(':').map(Number);
    d.setHours(hrs, mins, 0, 0);
    updateTimeEntry(id, { startTime: d.toISOString() });
  };

  const handleEditEndTime = (id, currentEnd, newTimeValue) => {
    const d = new Date(currentEnd);
    const [hrs, mins] = newTimeValue.split(':').map(Number);
    d.setHours(hrs, mins, 0, 0);
    updateTimeEntry(id, { endTime: d.toISOString() });
  };

  const handleEditDate = (id, currentStart, newDateValue) => {
    const [year, month, day] = newDateValue.split('-').map(Number);
    const start = new Date(currentStart);
    start.setFullYear(year, month - 1, day);
    
    const entry = timeEntries.find(e => e.id === id);
    if (entry) {
      const duration = entry.duration;
      const end = new Date(start.getTime() + duration * 1000);
      updateTimeEntry(id, { startTime: start.toISOString(), endTime: end.toISOString() });
    } else {
      updateTimeEntry(id, { startTime: start.toISOString() });
    }
  };

  // APPLY FILTERS TO TIME ENTRIES
  const filteredEntries = timeEntries.filter(entry => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      const descMatch = (entry.description || '').toLowerCase().includes(query);
      const project = projects.find(p => p.id === entry.projectId);
      const projMatch = project ? project.name.toLowerCase().includes(query) : false;
      const tagsMatch = (entry.tags || []).some(t => t.toLowerCase().includes(query));
      if (!descMatch && !projMatch && !tagsMatch) return false;
    }
    
    if (filterProjId && entry.projectId !== filterProjId) {
      return false;
    }
    
    if (filterTag && !(entry.tags || []).includes(filterTag)) {
      return false;
    }
    
    if (filterClientId) {
      const project = projects.find(p => p.id === entry.projectId);
      if (!project || project.clientId !== filterClientId) return false;
    }

    return true;
  });

  const groupedEntries = groupEntriesByDate(filteredEntries);
  const activeEditingEntry = timeEntries.find(e => e.id === editingEntryId) || (activeTimer?.id === editingEntryId ? activeTimer : null);

  // WEEKLY CALENDAR SLOTS DATA INGESTION
  const getCalendarDays = () => {
    const days = [];
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    // Last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({
        label: weekdays[d.getDay()],
        dateStr: d.toDateString(),
        dateObj: d
      });
    }
    return days;
  };

  const calendarDays = getCalendarDays();
  const calendarHours = Array.from({ length: 13 }, (_, i) => i + 8); // 8 AM to 8 PM (24h: 8 to 20)

  return (
    <div className="flex animate-slide-in" style={{ height: '100%', gap: '24px', overflow: 'hidden' }}>
      
      <div className="flex-col" style={{ flex: 1, minWidth: 0, height: '100%', overflowY: 'auto' }}>
        
        {/* 1. TRACKER BAR */}
        <div className="glass-card flex items-center justify-between" style={{
          padding: '12px 24px',
          marginBottom: '24px',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          boxShadow: activeTimer ? '0 0 20px rgba(229, 124, 216, 0.2)' : 'var(--shadow-sm)',
          borderColor: activeTimer ? 'var(--color-accent)' : 'var(--border-color)',
          transition: 'var(--transition-premium)',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          {/* Description Input */}
          <input
            type="text"
            placeholder="What are you working on? (Space outside inputs starts timer)"
            className="form-input"
            style={{
              flex: 1,
              minWidth: '220px',
              background: 'none',
              border: 'none',
              fontSize: '16px',
              color: 'var(--text-primary)',
              padding: '8px 0'
            }}
            value={desc}
            onChange={(e) => {
              setDesc(e.target.value);
              if (activeTimer) {
                updateTimeEntry(activeTimer.id, { description: e.target.value });
              }
            }}
          />

          {/* Tracker Controls */}
          <div className="flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
            
            {/* Project Picker */}
            <div style={{ position: 'relative' }} ref={projDropdownRef}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  color: selectedProjId ? 'var(--text-primary)' : 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                onClick={() => setShowProjDropdown(!showProjDropdown)}
              >
                <Folder size={16} style={{
                  color: selectedProjId
                    ? (projects.find(p => p.id === selectedProjId)?.color || 'var(--text-secondary)')
                    : 'var(--text-secondary)'
                }} />
                <span>
                  {selectedProjId
                    ? (projects.find(p => p.id === selectedProjId)?.name || 'Project')
                    : 'Project'}
                </span>
              </button>

              {showProjDropdown && (
                <div className="glass-card timer-dropdown animate-slide-in" style={{
                  position: 'absolute',
                  top: '40px',
                  right: '0',
                  zIndex: 100,
                  width: '260px',
                  padding: '10px',
                  maxHeight: '340px',
                  overflowY: 'auto'
                }}>
                  <div style={{
                    padding: '6px 8px',
                    fontSize: '11px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    borderBottom: '1px solid var(--border-color)',
                    marginBottom: '6px'
                  }}>
                    Projects
                  </div>
                  
                  <button
                    className="nav-item w-full"
                    style={{ background: 'none', border: 'none', textAlign: 'left', padding: '6px 8px', fontSize: '13px' }}
                    onClick={() => {
                      setSelectedProjId('');
                      setSelectedTaskId('');
                      if (activeTimer) updateTimeEntry(activeTimer.id, { projectId: '', taskId: '' });
                      setShowProjDropdown(false);
                    }}
                  >
                    No Project
                  </button>

                  {projects.map(proj => {
                    const client = clients.find(c => c.id === proj.clientId);
                    return (
                      <button
                        key={proj.id}
                        className="nav-item w-full flex items-center justify-between"
                        style={{ background: 'none', border: 'none', textAlign: 'left', padding: '6px 8px', fontSize: '13px' }}
                        onClick={() => {
                          setSelectedProjId(proj.id);
                          setSelectedTaskId('');
                          if (activeTimer) updateTimeEntry(activeTimer.id, { projectId: proj.id, taskId: '' });
                          setShowProjDropdown(false);
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: proj.color }} />
                          <span>{proj.name}</span>
                          {client && <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>({client.name})</span>}
                        </div>
                      </button>
                    );
                  })}

                  <form onSubmit={handleCreateProjectInline} style={{
                    borderTop: '1px solid var(--border-color)',
                    marginTop: '8px',
                    paddingTop: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}>
                    <div style={{ fontSize: '11px', fontWeight: '500', color: 'var(--text-muted)' }}>Create New Project:</div>
                    <input
                      type="text"
                      placeholder="Project name..."
                      className="form-input"
                      style={{ fontSize: '12px', padding: '6px 10px' }}
                      value={newProjName}
                      onChange={(e) => setNewProjName(e.target.value)}
                    />
                    <select
                      className="form-input"
                      style={{ fontSize: '12px', padding: '4px 8px', background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                      value={newProjClient}
                      onChange={(e) => setNewProjClient(e.target.value)}
                    >
                      <option value="">No Client</option>
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-primary" style={{ padding: '6px', fontSize: '12px' }}>
                      <Plus size={12} />
                      <span>Create</span>
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Sub-tasks Selector (Triggered if selectedProjId is set) */}
            {selectedProjId && (
              <div style={{ position: 'relative' }} ref={taskDropdownRef}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-sm)',
                    color: selectedTaskId ? 'var(--text-primary)' : 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                  onClick={() => setShowTaskDropdown(!showTaskDropdown)}
                >
                  <Layers size={15} />
                  <span>
                    {selectedTaskId
                      ? (tasks.find(t => t.id === selectedTaskId)?.name || 'Task')
                      : 'Task'}
                  </span>
                </button>

                {showTaskDropdown && (
                  <div className="glass-card timer-dropdown animate-slide-in" style={{
                    position: 'absolute',
                    top: '40px',
                    right: '0',
                    zIndex: 100,
                    width: '200px',
                    padding: '8px',
                    maxHeight: '260px',
                    overflowY: 'auto'
                  }}>
                    <div style={{
                      padding: '6px 8px',
                      fontSize: '11px',
                      fontWeight: '600',
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      borderBottom: '1px solid var(--border-color)',
                      marginBottom: '6px'
                    }}>
                      Sub-tasks
                    </div>
                    
                    <button
                      className="nav-item w-full"
                      style={{ background: 'none', border: 'none', textAlign: 'left', padding: '6px 8px', fontSize: '13px' }}
                      onClick={() => {
                        setSelectedTaskId('');
                        if (activeTimer) updateTimeEntry(activeTimer.id, { taskId: '' });
                        setShowTaskDropdown(false);
                      }}
                    >
                      No Task
                    </button>

                    {tasks.filter(t => t.projectId === selectedProjId).map(task => (
                      <button
                        key={task.id}
                        className="nav-item w-full flex items-center justify-between"
                        style={{ background: 'none', border: 'none', textAlign: 'left', padding: '6px 8px', fontSize: '13px' }}
                        onClick={() => {
                          setSelectedTaskId(task.id);
                          if (activeTimer) updateTimeEntry(activeTimer.id, { taskId: task.id });
                          setShowTaskDropdown(false);
                        }}
                      >
                        <span>{task.name}</span>
                      </button>
                    ))}
                    {tasks.filter(t => t.projectId === selectedProjId).length === 0 && (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', padding: '8px', display: 'block', fontStyle: 'italic' }}>
                        No tasks created for this project. Add one in the Projects view!
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Tag Picker */}
            <div style={{ position: 'relative' }} ref={tagDropdownRef}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  color: selectedTags.length > 0 ? 'var(--color-accent)' : 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                onClick={() => setShowTagDropdown(!showTagDropdown)}
              >
                <TagIcon size={16} />
                <span>
                  {selectedTags.length > 0 ? `${selectedTags.length} Tag${selectedTags.length > 1 ? 's' : ''}` : 'Tags'}
                </span>
              </button>

              {showTagDropdown && (
                <div className="glass-card timer-dropdown animate-slide-in" style={{
                  position: 'absolute',
                  top: '40px',
                  right: '0',
                  zIndex: 100,
                  width: '240px',
                  padding: '8px',
                  maxHeight: '300px',
                  overflowY: 'auto'
                }}>
                  <div style={{
                    padding: '6px 8px',
                    fontSize: '11px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    borderBottom: '1px solid var(--border-color)',
                    marginBottom: '6px'
                  }}>
                    Tags
                  </div>

                  {tags.map(t => (
                    <label
                      key={t.id}
                      className="flex items-center gap-2"
                      style={{
                        padding: '6px 8px',
                        cursor: 'pointer',
                        fontSize: '13px',
                        borderRadius: 'var(--radius-sm)',
                        transition: 'var(--transition-smooth)'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <input
                        type="checkbox"
                        checked={selectedTags.includes(t.name)}
                        onChange={() => {
                          toggleTagSelection(t.name);
                          if (activeTimer) {
                            const updated = selectedTags.includes(t.name)
                              ? selectedTags.filter(item => item !== t.name)
                              : [...selectedTags, t.name];
                            updateTimeEntry(activeTimer.id, { tags: updated });
                          }
                        }}
                        style={{ accentColor: 'var(--color-accent)' }}
                      />
                      <span>{t.name}</span>
                    </label>
                  ))}

                  <form onSubmit={handleCreateTagInline} style={{
                    borderTop: '1px solid var(--border-color)',
                    marginTop: '8px',
                    paddingTop: '8px',
                    display: 'flex',
                    gap: '4px'
                  }}>
                    <input
                      type="text"
                      placeholder="New tag..."
                      className="form-input"
                      style={{ fontSize: '12px', padding: '6px' }}
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary" style={{ padding: '6px 8px' }}>
                      <Plus size={14} />
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Billable Toggle */}
            <button
              type="button"
              className="btn"
              style={{
                background: 'none',
                border: 'none',
                padding: '6px',
                borderRadius: '50%',
                color: billable ? 'var(--color-accent)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'var(--transition-premium)'
              }}
              onClick={() => {
                setBillable(!billable);
                if (activeTimer) {
                  updateTimeEntry(activeTimer.id, { billable: !billable });
                }
              }}
            >
              <DollarSign size={18} />
            </button>

            {/* Mode Toggle Button */}
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!!activeTimer}
              title={activeTimer ? 'Stop active tracking to change modes' : 'Toggle Timer / Manual modes'}
              onClick={() => setIsManualMode(!isManualMode)}
              style={{
                padding: '6px',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                opacity: activeTimer ? 0.3 : 1
              }}
            >
              {isManualMode ? <Clock size={16} /> : <ListPlus size={16} />}
            </button>

            {/* Datetimes or ticking duration */}
            {isManualMode ? (
              <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
                <div className="flex items-center gap-1.5" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Start</span>
                  <input
                    type="datetime-local"
                    className="form-input"
                    style={{
                      padding: '4px 8px',
                      fontSize: '13px',
                      width: '180px',
                      background: 'var(--bg-secondary)'
                    }}
                    value={manualStart}
                    onChange={(e) => setManualStart(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-1.5" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>End</span>
                  <input
                    type="datetime-local"
                    className="form-input"
                    style={{
                      padding: '4px 8px',
                      fontSize: '13px',
                      width: '180px',
                      background: 'var(--bg-secondary)'
                    }}
                    value={manualEnd}
                    onChange={(e) => setManualEnd(e.target.value)}
                  />
                </div>

                <button
                  onClick={handleManualAdd}
                  className="btn btn-primary"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    padding: 0
                  }}
                  title="Log manual time entry"
                >
                  <Check size={16} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span style={{
                  fontSize: '22px',
                  fontFamily: 'monospace',
                  fontWeight: '600',
                  minWidth: '88px',
                  textAlign: 'right'
                }}>
                  {formatDuration(elapsed)}
                </span>

                <button
                  onClick={handleStartStop}
                  className={`btn ${activeTimer ? 'animate-pulse' : ''}`}
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    backgroundColor: activeTimer ? 'var(--color-danger)' : 'var(--color-success)',
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'var(--transition-premium)'
                  }}
                >
                  {activeTimer ? <Square size={16} fill="white" /> : <Play size={16} fill="white" style={{ marginLeft: '2px' }} />}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SEARCH AND FILTERS BAR WITH LIST/CALENDAR TOGGLE */}
        <div className="glass-card flex items-center justify-between" style={{
          padding: '10px 18px',
          marginBottom: '20px',
          background: 'var(--bg-primary)',
          borderColor: 'var(--border-color)',
          borderRadius: 'var(--radius-sm)',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          {/* Keyword Search */}
          <div style={{ position: 'relative', flex: 1, minWidth: '180px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search descriptions, tags..."
              className="form-input"
              style={{
                padding: '6px 12px 6px 30px',
                fontSize: '13px',
                height: '32px'
              }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Dropdown Filters & Toggle */}
          <div className="flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
            {/* Project Filter */}
            <div className="flex items-center gap-1.5">
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Project:</span>
              <select
                className="form-input"
                style={{ padding: '4px 8px', fontSize: '12px', height: '32px', width: '120px', background: 'var(--bg-secondary)' }}
                value={filterProjId}
                onChange={(e) => setFilterProjId(e.target.value)}
              >
                <option value="">All Projects</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {/* Client Filter */}
            <div className="flex items-center gap-1.5">
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Client:</span>
              <select
                className="form-input"
                style={{ padding: '4px 8px', fontSize: '12px', height: '32px', width: '120px', background: 'var(--bg-secondary)' }}
                value={filterClientId}
                onChange={(e) => setFilterClientId(e.target.value)}
              >
                <option value="">All Clients</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Tag Filter */}
            <div className="flex items-center gap-1.5">
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Tag:</span>
              <select
                className="form-input"
                style={{ padding: '4px 8px', fontSize: '12px', height: '32px', width: '100px', background: 'var(--bg-secondary)' }}
                value={filterTag}
                onChange={(e) => setFilterTag(e.target.value)}
              >
                <option value="">All Tags</option>
                {tags.map(t => (
                  <option key={t.id} value={t.name}>{t.name}</option>
                ))}
              </select>
            </div>

            {/* List / Calendar view toggler */}
            <div className="flex items-center" style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: '12px', gap: '4px' }}>
              <button
                type="button"
                className={`btn btn-secondary ${viewMode === 'list' ? 'active' : ''}`}
                style={{
                  padding: '6px',
                  borderRadius: 'var(--radius-sm)',
                  background: viewMode === 'list' ? 'var(--bg-active)' : 'none',
                  border: 'none',
                  color: viewMode === 'list' ? 'var(--text-primary)' : 'var(--text-secondary)'
                }}
                onClick={() => setViewMode('list')}
                title="List Log View"
              >
                <ListPlus size={16} />
              </button>
              <button
                type="button"
                className={`btn btn-secondary ${viewMode === 'calendar' ? 'active' : ''}`}
                style={{
                  padding: '6px',
                  borderRadius: 'var(--radius-sm)',
                  background: viewMode === 'calendar' ? 'var(--bg-active)' : 'none',
                  border: 'none',
                  color: viewMode === 'calendar' ? 'var(--text-primary)' : 'var(--text-secondary)'
                }}
                onClick={() => setViewMode('calendar')}
                title="Weekly Grid View"
              >
                <Calendar size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* 2. TIME LOG LIST / CALENDAR VIEW RENDER */}
        <div style={{ flex: 1, minHeight: 0 }}>
          
          {viewMode === 'calendar' ? (
            /* CALENDAR VIEW GRID */
            <div className="glass-card animate-slide-in flex-col" style={{ padding: '20px', height: '700px', overflowY: 'auto' }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '80px repeat(7, 1fr)',
                borderBottom: '1px solid var(--border-color)',
                paddingBottom: '8px',
                textAlign: 'center',
                fontWeight: '600',
                fontSize: '13px',
                color: 'var(--text-primary)'
              }}>
                <div>Time</div>
                {calendarDays.map(day => (
                  <div key={day.dateStr} style={{ color: day.dateObj.toDateString() === new Date().toDateString() ? 'var(--color-accent)' : 'var(--text-primary)' }}>
                    {day.label}
                    <div style={{ fontSize: '11px', fontWeight: '500', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {day.dateObj.getMonth() + 1}/{day.dateObj.getDate()}
                    </div>
                  </div>
                ))}
              </div>

              {/* Grid content */}
              <div style={{ display: 'grid', gridTemplateColumns: '80px repeat(7, 1fr)', position: 'relative', height: '780px' }}>
                {/* Hourly grid lines */}
                {calendarHours.map(hour => (
                  <React.Fragment key={hour}>
                    <div style={{
                      height: '60px',
                      borderBottom: '1px solid var(--border-color)',
                      borderRight: '1px solid var(--border-color)',
                      fontSize: '11px',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '500'
                    }}>
                      {hour > 12 ? `${hour - 12} PM` : hour === 12 ? '12 PM' : `${hour} AM`}
                    </div>
                    {/* Columns lines */}
                    {calendarDays.map(day => (
                      <div key={`${day.dateStr}-${hour}`} style={{
                        height: '60px',
                        borderBottom: '1px solid var(--border-color)',
                        borderRight: '1px solid var(--border-color)',
                        position: 'relative'
                      }} />
                    ))}
                  </React.Fragment>
                ))}

                {/* Render Time Blocks absolutely */}
                {filteredEntries.map(entry => {
                  const entryDate = new Date(entry.startTime);
                  const entryDateStr = entryDate.toDateString();
                  const dayIndex = calendarDays.findIndex(d => d.dateStr === entryDateStr);
                  if (dayIndex === -1) return null; // Outside last 7 days

                  const startHour = entryDate.getHours() + entryDate.getMinutes() / 60;
                  // Skip displaying entries before 8 AM or after 8 PM on calendar layout
                  if (startHour < 8 || startHour > 20) return null;

                  const durationHours = entry.duration / 3600;
                  const project = projects.find(p => p.id === entry.projectId);

                  // Calculate absolute sizing
                  // 80px left margin for hours column, 1fr width (divided into 7 columns)
                  const leftPercent = 80 + dayIndex * (100 - 80) / 7;
                  const colWidthPercent = (100 - 80) / 7;
                  
                  const topPx = (startHour - 8) * 60;
                  const heightPx = Math.max(26, durationHours * 60);

                  return (
                    <div
                      key={entry.id}
                      onClick={() => setEditingEntryId(entry.id)}
                      className="animate-slide-in"
                      style={{
                        position: 'absolute',
                        left: `calc(80px + ${dayIndex * 14.28}%)`,
                        width: '13.5%',
                        top: `${topPx}px`,
                        height: `${heightPx}px`,
                        backgroundColor: project ? `${project.color}25` : 'rgba(255, 255, 255, 0.04)',
                        borderLeft: `3px solid ${project ? project.color : 'var(--border-color)'}`,
                        borderRadius: '4px',
                        padding: '4px 8px',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        fontSize: '11px',
                        boxShadow: 'var(--shadow-sm)',
                        transition: 'var(--transition-premium)',
                        zIndex: 10
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = project ? `${project.color}35` : 'rgba(255, 255, 255, 0.08)';
                        e.currentTarget.style.transform = 'scale(1.02)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = project ? `${project.color}25` : 'rgba(255, 255, 255, 0.04)';
                        e.currentTarget.style.transform = 'none';
                      }}
                    >
                      <div style={{ fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {entry.description || 'No Description'}
                      </div>
                      {project && (
                        <div style={{ color: project.color, fontWeight: '700', fontSize: '9px', textTransform: 'uppercase', marginTop: '2px' }}>
                          {project.name}
                        </div>
                      )}
                      <div style={{ fontFamily: 'monospace', color: 'var(--text-secondary)', fontSize: '9px', marginTop: '2px' }}>
                        {formatDurationShort(entry.duration)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* STANDARD LIST LOG VIEW */
            <div className="flex-col" style={{ gap: '28px', flex: 1, paddingBottom: '40px' }}>
              {groupedEntries.length === 0 ? (
                <div style={{
                  padding: '56px 24px',
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                  border: '2px dashed var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255, 255, 255, 0.01)'
                }}>
                  {timeEntries.length > 0 ? "No entries match your search filters." : "No tracked entries yet. Log a task above using the Timer or Manual modes to begin!"}
                </div>
              ) : (
                groupedEntries.map((group) => (
                  <div key={group.label} className="animate-slide-in">
                    {/* Day Header */}
                    <div className="flex justify-between items-center" style={{
                      padding: '0 8px',
                      marginBottom: '10px',
                      fontSize: '14px',
                      color: 'var(--text-secondary)'
                    }}>
                      <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{group.label}</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: '500' }}>
                        Total: {formatDuration(group.totalDuration)}
                      </span>
                    </div>

                    {/* Entries Container */}
                    <div className="glass-card" style={{ padding: '0', overflow: 'visible' }}>
                      {group.entries.map((entry, index) => {
                        const project = projects.find(p => p.id === entry.projectId);
                        const client = project ? clients.find(c => c.id === project.clientId) : null;
                        const task = project ? tasks.find(t => t.id === entry.taskId) : null;
                        return (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between"
                            style={{
                              padding: '14px 24px',
                              borderBottom: index === group.entries.length - 1 ? 'none' : '1px solid var(--border-color)',
                              transition: 'var(--transition-premium)',
                              flexWrap: 'wrap',
                              gap: '12px',
                              cursor: 'pointer'
                            }}
                            onClick={() => setEditingEntryId(entry.id)}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                          >
                            {/* Left: Description & Project + Client badge */}
                            <div className="flex items-center gap-4" style={{ flex: 1, minWidth: '260px' }} onClick={(e) => e.stopPropagation()}>
                              <input
                                type="text"
                                className="form-input"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  padding: '4px 0',
                                  fontSize: '14px',
                                  fontWeight: '500',
                                  color: entry.description ? 'var(--text-primary)' : 'var(--text-muted)',
                                  flex: 1,
                                  minWidth: '150px'
                                }}
                                value={entry.description || ''}
                                placeholder="No description"
                                onChange={(e) => updateTimeEntry(entry.id, { description: e.target.value })}
                              />

                              {project ? (
                                <div className="flex items-center gap-1.5" style={{
                                  fontSize: '12px',
                                  fontWeight: '500',
                                  color: project.color,
                                  border: `1px solid ${project.color}25`,
                                  padding: '3px 10px',
                                  borderRadius: 'var(--radius-full)',
                                  backgroundColor: `${project.color}08`
                                }}>
                                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: project.color }} />
                                  <span>{project.name}</span>
                                  {task && <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}> : {task.name}</span>}
                                  {client && <span style={{ color: 'var(--text-muted)', fontSize: '10px', marginLeft: '2px' }}>• {client.name}</span>}
                                </div>
                              ) : (
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)', border: '1px dashed var(--border-color)', padding: '2px 8px', borderRadius: 'var(--radius-full)' }}>
                                  No Project
                                </span>
                              )}
                            </div>

                            {/* Right: Tags, Billable, Time Editor, Actions */}
                            <div className="flex items-center gap-5" style={{ flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                              {entry.tags && entry.tags.length > 0 && (
                                <div className="flex gap-1.5" style={{ flexWrap: 'wrap' }}>
                                  {entry.tags.map(t => (
                                    <span key={t} style={{
                                      fontSize: '11px',
                                      background: 'var(--bg-active)',
                                      border: '1px solid var(--border-color)',
                                      color: 'var(--text-secondary)',
                                      padding: '2px 8px',
                                      borderRadius: 'var(--radius-sm)'
                                    }}>
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {entry.billable && (
                                <DollarSign size={15} style={{ color: 'var(--color-accent)' }} />
                              )}

                              {/* IN-PLACE TIME & DATE EDITOR FIELDS */}
                              <div className="flex items-center gap-1" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                <input
                                  type="time"
                                  className="form-input"
                                  style={{
                                    padding: '2px 4px',
                                    fontSize: '11px',
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--text-secondary)',
                                    width: '64px',
                                    cursor: 'pointer',
                                    textAlign: 'center'
                                  }}
                                  value={formatTimeForInput(entry.startTime)}
                                  onChange={(e) => handleEditStartTime(entry.id, entry.startTime, e.target.value)}
                                />
                                <span style={{ color: 'var(--text-muted)' }}>-</span>
                                <input
                                  type="time"
                                  className="form-input"
                                  style={{
                                    padding: '2px 4px',
                                    fontSize: '11px',
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--text-secondary)',
                                    width: '64px',
                                    cursor: 'pointer',
                                    textAlign: 'center'
                                  }}
                                  value={formatTimeForInput(entry.endTime)}
                                  onChange={(e) => handleEditEndTime(entry.id, entry.endTime, e.target.value)}
                                />
                                <input
                                  type="date"
                                  className="form-input"
                                  style={{
                                    padding: '2px 4px',
                                    fontSize: '11px',
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--text-muted)',
                                    width: '92px',
                                    cursor: 'pointer',
                                    textAlign: 'center',
                                    marginLeft: '4px'
                                  }}
                                  value={formatDateForInput(entry.startTime)}
                                  onChange={(e) => handleEditDate(entry.id, entry.startTime, e.target.value)}
                                />
                              </div>

                              {/* Duration */}
                              <span style={{
                                fontFamily: 'monospace',
                                fontWeight: '600',
                                fontSize: '14px',
                                minWidth: '68px',
                                textAlign: 'right'
                              }}>
                                {formatDuration(entry.duration)}
                              </span>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleRestartEntry(entry)}
                                  style={{
                                    border: 'none',
                                    background: 'none',
                                    color: 'var(--text-muted)',
                                    cursor: 'pointer',
                                    padding: '6px',
                                    borderRadius: 'var(--radius-sm)',
                                    transition: 'var(--transition-premium)'
                                  }}
                                  title="Start tracking again"
                                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-success)'}
                                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                                >
                                  <Play size={15} fill="currentColor" />
                                </button>

                                <button
                                  onClick={() => deleteTimeEntry(entry.id)}
                                  style={{
                                    border: 'none',
                                    background: 'none',
                                    color: 'var(--text-muted)',
                                    cursor: 'pointer',
                                    padding: '6px',
                                    borderRadius: 'var(--radius-sm)',
                                    transition: 'var(--transition-premium)'
                                  }}
                                  title="Delete entry"
                                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-danger)'}
                                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                                >
                                  <Trash2 size={15} />
                                </button>

                                <ChevronRight size={16} style={{ color: 'var(--text-muted)', marginLeft: '2px' }} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. LOG ENTRY DETAIL SIDE-PANE DRAWER */}
      {activeEditingEntry && (
        <div className="glass-card animate-slide-in flex-col" style={{
          width: '320px',
          borderLeft: '1px solid var(--border-light)',
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-md)',
          padding: '20px',
          height: '100%',
          overflowY: 'auto',
          position: 'relative'
        }}>
          {/* Close button */}
          <button
            onClick={() => setEditingEntryId(null)}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              border: 'none',
              background: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={18} />
          </button>

          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={18} style={{ color: 'var(--color-accent)' }} />
            <span>Time Entry Details</span>
          </h2>

          <div className="flex-col" style={{ gap: '16px' }}>
            {/* Description */}
            <div className="form-group">
              <label className="form-label">Description</label>
              <input
                type="text"
                className="form-input"
                value={activeEditingEntry.description || ''}
                placeholder="No description"
                onChange={(e) => updateTimeEntry(activeEditingEntry.id, { description: e.target.value })}
              />
            </div>

            {/* Project selection */}
            <div className="form-group">
              <label className="form-label">Project</label>
              <select
                className="form-input"
                style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                value={activeEditingEntry.projectId || ''}
                onChange={(e) => {
                  updateTimeEntry(activeEditingEntry.id, { projectId: e.target.value, taskId: '' });
                }}
              >
                <option value="">No Project</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {/* Task selection */}
            {activeEditingEntry.projectId && (
              <div className="form-group animate-slide-in">
                <label className="form-label">Sub-task</label>
                <select
                  className="form-input"
                  style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  value={activeEditingEntry.taskId || ''}
                  onChange={(e) => {
                    updateTimeEntry(activeEditingEntry.id, { taskId: e.target.value });
                  }}
                >
                  <option value="">No Task</option>
                  {tasks.filter(t => t.projectId === activeEditingEntry.projectId).map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Assignee / Team member */}
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select
                className="form-input"
                style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                value={activeEditingEntry.userId || 'master_wayne_owner'}
                onChange={(e) => {
                  updateTimeEntry(activeEditingEntry.id, { userId: e.target.value });
                }}
              >
                {teamMembers.map(m => (
                  <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                ))}
              </select>
            </div>

            {/* Tags checkboxes */}
            <div className="form-group">
              <label className="form-label" style={{ marginBottom: '8px' }}>Tags</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '120px', overflowY: 'auto', border: '1px solid var(--border-color)', padding: '8px', borderRadius: 'var(--radius-sm)' }}>
                {tags.map(t => {
                  const hasTag = (activeEditingEntry.tags || []).includes(t.name);
                  return (
                    <label key={t.id} className="flex items-center gap-2" style={{ cursor: 'pointer', fontSize: '12px' }}>
                      <input
                        type="checkbox"
                        checked={hasTag}
                        onChange={() => {
                          const updated = hasTag
                            ? (activeEditingEntry.tags || []).filter(item => item !== t.name)
                            : [...(activeEditingEntry.tags || []), t.name];
                          updateTimeEntry(activeEditingEntry.id, { tags: updated });
                        }}
                        style={{ accentColor: 'var(--color-accent)' }}
                      />
                      <span>{t.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Billable toggle */}
            <div className="flex items-center justify-between" style={{ padding: '8px 0' }}>
              <span className="form-label" style={{ marginBottom: 0 }}>Billable</span>
              <button
                type="button"
                className="btn"
                style={{
                  background: activeEditingEntry.billable ? 'rgba(229,124,216,0.15)' : 'none',
                  border: activeEditingEntry.billable ? '1px solid var(--color-accent)' : '1px solid var(--border-color)',
                  color: activeEditingEntry.billable ? 'var(--color-accent)' : 'var(--text-muted)',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '12px',
                  fontWeight: '600'
                }}
                onClick={() => updateTimeEntry(activeEditingEntry.id, { billable: !activeEditingEntry.billable })}
              >
                {activeEditingEntry.billable ? 'Yes (Billable)' : 'No (Non-billable)'}
              </button>
            </div>

            {/* Notes custom textarea */}
            <div className="form-group">
              <label className="form-label">Notes & Comments</label>
              <textarea
                className="form-input"
                style={{ minHeight: '80px', resize: 'vertical', fontSize: '13px' }}
                placeholder="Add custom notes..."
                value={activeEditingEntry.notes || ''}
                onChange={(e) => updateTimeEntry(activeEditingEntry.id, { notes: e.target.value })}
              />
            </div>

            {/* Danger delete card */}
            <button
              onClick={() => {
                if (window.confirm('Delete this time entry?')) {
                  deleteTimeEntry(activeEditingEntry.id);
                  setEditingEntryId(null);
                }
              }}
              className="btn btn-danger w-full"
              style={{ marginTop: '12px' }}
            >
              <Trash2 size={14} />
              <span>Delete Time Log</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
