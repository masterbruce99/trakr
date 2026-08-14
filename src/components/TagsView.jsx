import React, { useState } from 'react';
import { Plus, Trash2, Tag } from 'lucide-react';

export default function TagsView({ tags, addTag, deleteTag }) {
  const [tagName, setTagName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!tagName.trim()) return;

    // Check if tag already exists
    if (tags.some(t => t.name.toLowerCase() === tagName.trim().toLowerCase())) {
      alert('Tag already exists!');
      return;
    }

    addTag(tagName.trim());
    setTagName('');
  };

  return (
    <div className="animate-slide-in" style={{ maxWidth: '600px' }}>
      <h1 style={{ marginBottom: '24px' }}>Tags</h1>

      <form onSubmit={handleSubmit} className="glass-card flex gap-2 items-center" style={{ marginBottom: '24px' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Tag size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: '36px' }}
            placeholder="Add a new tag..."
            value={tagName}
            onChange={(e) => setTagName(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary" style={{ height: '40px' }}>
          <Plus size={16} />
          <span>Add Tag</span>
        </button>
      </form>

      <div className="glass-card flex flex-col" style={{ gap: '12px', padding: '0' }}>
        {tags.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No tags created yet. Create one above!
          </div>
        ) : (
          tags.map((tag, index) => (
            <div
              key={tag.id || index}
              className="flex justify-between items-center"
              style={{
                padding: '12px 20px',
                borderBottom: index === tags.length - 1 ? 'none' : '1px solid var(--border-color)',
                transition: 'var(--transition-smooth)'
              }}
            >
              <div className="flex items-center gap-2">
                <Tag size={14} style={{ color: 'var(--color-accent)' }} />
                <span style={{ fontWeight: '500' }}>{tag.name}</span>
              </div>
              <button
                onClick={() => deleteTag(tag.id)}
                style={{
                  border: 'none',
                  background: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: 'var(--radius-sm)',
                  transition: 'var(--transition-smooth)'
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-danger)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
