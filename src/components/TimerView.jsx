import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Folder, Tag as TagIcon, DollarSign, Trash2, Calendar, Plus } from 'lucide-react';
import { formatDuration, groupEntriesByDate } from '../utils';

export default function TimerView({
  timeEntries,
  projects,
  tags,
  addProject,
  addTag,
  addTimeEntry,
  deleteTimeEntry,
  updateTimeEntry,
  activeTimer,
  startTimer,
  stopTimer
}) {
  // Timer Bar States
  const [desc, setDesc] = useState('');
  const [selectedProjId, setSelectedProjId] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [billable, setBillable] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  // Dropdown States
  const [showProjDropdown, setShowProjDropdown] = useState(false);
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newTagName, setNewTagName] = useState('');

  // Refs for closing dropdowns on click outside
  const projDropdownRef = useRef(null);
  const tagDropdownRef = useRef(null);

  // Sync Timer Bar states with activeTimer when it changes
  useEffect(() => {
    if (activeTimer) {
      setDesc(activeTimer.description || '');
      setSelectedProjId(activeTimer.projectId || '');
      setSelectedTags(activeTimer.tags || []);
      setBillable(activeTimer.billable || false);
    } else {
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
      // Stop tracking
      stopTimer({
        description: desc,
        projectId: selectedProjId,
        tags: selectedTags,
        billable: billable
      });
    } else {
      // Start tracking
      startTimer({
        description: desc,
        projectId: selectedProjId,
        tags: selectedTags,
        billable: billable
      });
    }
  };

  const handleCreateProjectInline = (e) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    const colors = ['#e57cd8', '#4bc87f', '#00b8d9', '#ffab00', '#6554c0', '#ff5630'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    const newProj = addProject({
      name: newProjName.trim(),
      color: randomColor,
      rate: 0
    });
    setSelectedProjId(newProj.id);
    setNewProjName('');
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

  // Grouped Entries
  const groupedEntries = groupEntriesByDate(timeEntries);

  return (
    <div className="flex-col animate-slide-in" style={{ height: '100%' }}>
      {/* 1. TRACKER BAR */}
      <div className="glass-card flex items-center justify-between" style={{
        padding: '12px 24px',
        marginBottom: '32px',
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md)',
        boxShadow: activeTimer ? '0 0 15px rgba(229, 124, 216, 0.15)' : 'var(--shadow-sm)',
        borderColor: activeTimer ? 'var(--color-accent)' : 'var(--border-color)',
        transition: 'var(--transition-smooth)',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        {/* Description Input */}
        <input
          type="text"
          placeholder="What are you working on?"
          className="form-input"
          style={{
            flex: 1,
            minWidth: '200px',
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

                {projects.map(proj => (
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
                    </div>
                  </button>
                ))}

                <form onSubmit={handleCreateProjectInline} style={{
                  borderTop: '1px solid var(--border-color)',
                  marginTop: '8px',
                  paddingTop: '8px',
                  display: 'flex',
                  gap: '4px'
                }}>
                  <input
                    type="text"
                    placeholder="New project..."
                    className="form-input"
                    style={{ fontSize: '12px', padding: '6px' }}
                    value={newProjName}
                    onChange={(e) => setNewProjName(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '6px 8px' }}>
                    <Plus size={14} />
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
              transition: 'var(--transition-smooth)'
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

          {/* Timer Display */}
          <span style={{
            fontSize: '20px',
            fontFamily: 'monospace',
            fontWeight: '600',
            minWidth: '80px',
            textAlign: 'right'
          }}>
            {formatDuration(elapsed)}
          </span>

          {/* Start/Stop Button */}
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
              transition: 'var(--transition-smooth)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = activeTimer
                ? 'var(--color-danger-hover)'
                : 'var(--color-success-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = activeTimer
                ? 'var(--color-danger)'
                : 'var(--color-success)';
            }}
          >
            {activeTimer ? <Square size={16} fill="white" /> : <Play size={16} fill="white" style={{ marginLeft: '2px' }} />}
          </button>
        </div>
      </div>

      {/* 2. TIME LOG LIST */}
      <div className="flex-col" style={{ gap: '24px', flex: 1, overflowY: 'auto', paddingBottom: '40px' }}>
        {groupedEntries.length === 0 ? (
          <div style={{
            padding: '48px 24px',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            border: '2px dashed var(--border-color)',
            borderRadius: 'var(--radius-md)'
          }}>
            No tracked entries yet. Put in a description and hit Play to track your first task!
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
              <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
                {group.entries.map((entry, index) => {
                  const project = projects.find(p => p.id === entry.projectId);
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between"
                      style={{
                        padding: '12px 20px',
                        borderBottom: index === group.entries.length - 1 ? 'none' : '1px solid var(--border-color)',
                        transition: 'var(--transition-smooth)',
                        flexWrap: 'wrap',
                        gap: '12px'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      {/* Left: Description & Project */}
                      <div className="flex items-center gap-4" style={{ flex: 1, minWidth: '250px' }}>
                        {/* Borderless Editable Description */}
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

                        {/* Project Badge */}
                        {project ? (
                          <div className="flex items-center gap-1.5" style={{
                            fontSize: '12px',
                            fontWeight: '500',
                            color: project.color,
                            border: `1px solid ${project.color}33`,
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-full)',
                            backgroundColor: `${project.color}11`
                          }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: project.color }} />
                            {project.name}
                          </div>
                        ) : (
                          <button
                            className="flex items-center gap-1.5"
                            style={{
                              fontSize: '12px',
                              color: 'var(--text-muted)',
                              border: '1px dashed var(--border-color)',
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-full)',
                              background: 'none',
                              cursor: 'pointer'
                            }}
                            onClick={(e) => {
                              // We can open project dropdown here if desired, or let users assign via dashboard
                            }}
                          >
                            + Project
                          </button>
                        )}
                      </div>

                      {/* Right: Tags, Billable, Times, Actions */}
                      <div className="flex items-center gap-4" style={{ flexWrap: 'wrap' }}>
                        {/* Tags list */}
                        {entry.tags && entry.tags.length > 0 && (
                          <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                            {entry.tags.map(t => (
                              <span key={t} style={{
                                fontSize: '11px',
                                background: 'var(--bg-active)',
                                border: '1px solid var(--border-light)',
                                color: 'var(--text-secondary)',
                                padding: '1px 6px',
                                borderRadius: 'var(--radius-sm)'
                              }}>
                                {t}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Billable Status */}
                        {entry.billable && (
                          <DollarSign size={15} style={{ color: 'var(--color-accent)' }} />
                        )}

                        {/* Start - End Time */}
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', minWidth: '110px', textAlign: 'right' }}>
                          {new Date(entry.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {' - '}
                          {new Date(entry.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>

                        {/* Duration */}
                        <span style={{
                          fontFamily: 'monospace',
                          fontWeight: '600',
                          fontSize: '14px',
                          minWidth: '64px',
                          textAlign: 'right'
                        }}>
                          {formatDuration(entry.duration)}
                        </span>

                        {/* Inline Actions */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleRestartEntry(entry)}
                            style={{
                              border: 'none',
                              background: 'none',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              padding: '4px',
                              borderRadius: 'var(--radius-sm)'
                            }}
                            title="Start tracking this task again"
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
                              padding: '4px',
                              borderRadius: 'var(--radius-sm)'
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
