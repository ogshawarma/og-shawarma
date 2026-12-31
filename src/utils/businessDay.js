export function getBusinessDate(dateInput = new Date()) {
  const d = new Date(dateInput);
  // Business day runs 11:00 AM to 3:00 AM next day (shift back 3 hours)
  const shifted = new Date(d.getTime() - 3 * 60 * 60 * 1000);
  const year = shifted.getFullYear();
  const month = String(shifted.getMonth() + 1).padStart(2, '0');
  const day = String(shifted.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatBusinessDayLabel(businessDate) {
  if (!businessDate) return '';
  const [y, m, d] = businessDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}
