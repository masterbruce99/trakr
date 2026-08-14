/**
 * Formats a duration in seconds to HH:MM:SS
 */
export function formatDuration(seconds) {
  if (isNaN(seconds) || seconds < 0) return '00:00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return [
    hrs.toString().padStart(2, '0'),
    mins.toString().padStart(2, '0'),
    secs.toString().padStart(2, '0')
  ].join(':');
}

/**
 * Formats a duration in seconds to human readable short string (e.g. 2h 15m)
 */
export function formatDurationShort(seconds) {
  if (isNaN(seconds) || seconds <= 0) return '0m';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return `${mins}m`;
  }
  return `${secs}s`;
}

/**
 * Formats value as currency
 */
export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
}

/**
 * Group time entries by date (Today, Yesterday, Date string)
 */
export function groupEntriesByDate(entries) {
  const groups = {};
  
  entries.forEach(entry => {
    const dateStr = new Date(entry.startTime).toDateString();
    
    // Normalize date description
    let label = dateStr;
    const entryDate = new Date(entry.startTime);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    
    if (entryDate.toDateString() === today.toDateString()) {
      label = 'Today';
    } else if (entryDate.toDateString() === yesterday.toDateString()) {
      label = 'Yesterday';
    } else {
      // e.g. "Thu, Aug 14, 2026"
      label = entryDate.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
    
    if (!groups[label]) {
      groups[label] = {
        label,
        rawDate: entryDate,
        entries: [],
        totalDuration: 0
      };
    }
    
    groups[label].entries.push(entry);
    groups[label].totalDuration += entry.duration;
  });
  
  // Sort entries within each group by start time descending
  Object.keys(groups).forEach(key => {
    groups[key].entries.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
  });
  
  // Sort date groups descending
  return Object.values(groups).sort((a, b) => b.rawDate - a.rawDate);
}
