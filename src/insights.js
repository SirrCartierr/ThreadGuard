// Preserve local calendar days across DST and month boundaries.
export function weekDays(now = Date.now()) {
  const end = new Date(now);
  return Array.from({length:7}, (_,i) => {
    const date = new Date(end.getFullYear(),end.getMonth(),end.getDate() + i - 6,12);
    const pad = n => String(n).padStart(2,'0');
    return {
      day: [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-'),
      label: date.toLocaleDateString(undefined,{weekday:'short'}),
      title: date.toLocaleDateString(undefined,{month:'short',day:'numeric'})
    };
  });
}

export function totals(items) {
  return {
    total:items.length,
    flagged:items.filter(m => m.alert || m.warnings.length || m.matches).length,
    pending:items.filter(m => m.suggested === 'review').length,
    promotions:items.filter(m => m.category === 'promotional').length
  };
}

export function recordSnapshot(state, items) {
  if (state.mode !== 'live' || state.insightsOff || !items.length) return;
  const days = weekDays(state.lastScan).map(d => d.day);
  const today = days.pop();
  const earlier = (state.history || []).filter(s => days.includes(s.day));
  state.history = [...earlier, {day:today,...totals(items)}];
}

export function weekView(state, messages, now = Date.now()) {
  const days = weekDays(now);
  // The demo never reads or writes real scan history.
  if (state.mode === 'demo') {
    const sample = [[22,4,8,7],[14,2,5,4],null,[19,5,8,6],[26,3,7,5],[16,2,6,4]];
    return days.map((day,i) => {
      if (i === 6) return {...day,...totals(messages)};
      if (!sample[i]) return day;
      const [total,flagged,pending,promotions] = sample[i];
      return {...day,total,flagged,pending,promotions};
    });
  }
  return days.map(day => ({...day,...(state.insightsOff ? null : state.history?.find(s => s.day === day.day))}));
}
