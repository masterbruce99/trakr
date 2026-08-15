import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Folder, Tag as TagIcon, DollarSign, Trash2, Calendar, Plus, Clock, ListPlus, Check, Search, Filter } from 'lucide-react';
import { formatDuration, groupEntriesByDate } from '../utils';

// Helper to convert date to ISO string without seconds/timezone for input datetime-local
const toLocalDateTimeString = (date) => {
  const tzOffset = date.getTimezoneOffset() * 60000;
  return new Date(date - tzOffset).toISOString().slice(0, 16);
};

// Date/Time Parsing Helpers for Inputs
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
  // Timer Bar States
  const [desc, setDesc] = useState('');
  const [selectedProjId, setSelectedProjId] = useState('');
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

  // Dropdown States
  const [showProjDropdown, setShowProjDropdown] = useState(false);
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjClient, setNewProjClient] = useState('');
  const [newTagName, setNewTagName] = useState('');

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProjId, setFilterProjId] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [filterClientId, setFilterClientId] = useState('');

  // Refs for closing dropdowns on click outside
  const projDropdownRef = useRef(null);
  const tagDropdownRef = useRef(null);

  const currencySymbol = workspaceConfig?.currency || '$';

  // Sync Timer Bar states with activeTimer when it changes
  useEffect(() => {
    if (activeTimer) {
      setDesc(activeTimer.description || '');
      setSelectedProjId(activeTimer.projectId || '');
      setSelectedTags(activeTimer.tags || []);
      setBillable(activeTimer.billable || false);
      setIsManualMode(false);
    } else if (!isManualMode) {
      setDesc('');
      setSelectedProjId('');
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
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleStartStop = () => {
    if (activeTimer) {
      stopTimer({
        description: desc,
        projectId: selectedProjId,
        tags: selectedTags,
        billable: billable
      });
    } else {
      startTimer({
        description: desc,
        projectId: selectedProjId,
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
      tags: selectedTags,
      billable: billable,
      startTime: new Date(manualStart).toISOString(),
      endTime: new Date(manualEnd).toISOString(),
      duration: duration
    };

    addTimeEntry(newEntry);

    setDesc('');
    setSelectedProjId('');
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

  return (
    <div className="flex-col animate-slide-in" style={{ height: '100%' }}>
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
          placeholder="What are you working on?"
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
        <div className="flex items-center gap-4" style={{ flexWrap: 'wrap' }}>
          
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
                    if (activeTimer) updateTimeEntry(activeTimer.id, { projectId: '' });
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
                        if (activeTimer) updateTimeEntry(activeTimer.id, { projectId: proj.id });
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

      {/* SEARCH AND FILTERS BAR */}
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

        {/* Dropdown Filters */}
        <div className="flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
          {/* Project Filter */}
          <div className="flex items-center gap-1.5">
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Project:</span>
            <select
              className="form-input"
              style={{ padding: '4px 8px', fontSize: '12px', height: '32px', width: '130px', background: 'var(--bg-secondary)' }}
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
              style={{ padding: '4px 8px', fontSize: '12px', height: '32px', width: '130px', background: 'var(--bg-secondary)' }}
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
              style={{ padding: '4px 8px', fontSize: '12px', height: '32px', width: '110px', background: 'var(--bg-secondary)' }}
              value={filterTag}
              onChange={(e) => setFilterTag(e.target.value)}
            >
              <option value="">All Tags</option>
              {tags.map(t => (
                <option key={t.id} value={t.name}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 2. TIME LOG LIST */}
      <div className="flex-col" style={{ gap: '28px', flex: 1, overflowY: 'auto', paddingBottom: '40px' }}>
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
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between"
                      style={{
                        padding: '14px 24px',
                        borderBottom: index === group.entries.length - 1 ? 'none' : '1px solid var(--border-color)',
                        transition: 'var(--transition-premium)',
                        flexWrap: 'wrap',
                        gap: '12px'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      {/* Left: Description & Project + Client badge */}
                      <div className="flex items-center gap-4" style={{ flex: 1, minWidth: '260px' }}>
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
                            {client && <span style={{ color: 'var(--text-muted)', fontSize: '10px', marginLeft: '2px' }}>• {client.name}</span>}
                          </div>
                        ) : (
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', border: '1px dashed var(--border-color)', padding: '2px 8px', borderRadius: 'var(--radius-full)' }}>
                            No Project
                          </span>
                        )}
                      </div>

                      {/* Right: Tags, Billable, Time Editor, Actions */}
                      <div className="flex items-center gap-5" style={{ flexWrap: 'wrap' }}>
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
    </div>
  );
}
