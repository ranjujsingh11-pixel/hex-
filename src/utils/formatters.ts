export function formatINR(amount: number, showDecimals = false): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(abs);
  return `${amount < 0 ? '-' : ''}₹${formatted}`;
}

export function formatINRSigned(amount: number, type: 'income' | 'expense'): string {
  const prefix = type === 'income' ? '+' : '-';
  return `${prefix}${formatINR(Math.abs(amount), false)}`;
}

export function formatCompactK(amount: number): string {
  if (amount <= 0) return '0';
  if (amount >= 1000) {
    const val = amount / 1000;
    return `${val >= 10 ? val.toFixed(0) : val.toFixed(1)}k`;
  }
  return String(Math.round(amount));
}

export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year || 2026, (month || 12) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatMonthLong(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year || 2026, (month || 12) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatMonthShort(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year || 2026, (month || 12) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short' });
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year || 2026, (month || 12) - 1 + deltaMonths, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function buildAvailableMonthKeys(
  txMonthKeys: string[],
  currentMonthKey: string,
  minPastCount = 12
): string[] {
  const set = new Set<string>();
  for (let i = 0; i < minPastCount; i++) {
    set.add(shiftMonthKey(currentMonthKey, -i));
  }
  for (const mk of txMonthKeys) {
    if (/^\d{4}-\d{2}$/.test(mk)) {
      set.add(mk);
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateString(dateStr: string, deltaDays: number): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  parsed.setDate(parsed.getDate() + deltaDays);
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateHeader(occurredAt: string): string {
  const datePart = occurredAt.split(' ')[0];
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return occurredAt;
  const weekday = parsed.toLocaleDateString('en-US', { weekday: 'long' });
  const day = parsed.getDate();
  const month = parsed.toLocaleDateString('en-US', { month: 'short' });
  const year = parsed.getFullYear();
  return year !== 2026 ? `${weekday}, ${day} ${month} ${year}` : `${weekday}, ${day} ${month}`;
}

export function formatTimeDisplay(occurredAt: string): string {
  const parts = occurredAt.split(' ');
  const dateStr = parts[0] || '';
  const timeStr = parts[1] || '12:00';
  const [hhStr, mmStr] = timeStr.split(':');
  const hh = Number(hhStr) || 0;
  const mm = Number(mmStr) || 0;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  const minPad = String(mm).padStart(2, '0');
  if (dateStr === '2026-12-10' || dateStr === getTodayDateString()) {
    return `Today, ${hour12}:${minPad} ${suffix}`;
  }
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return `${hour12}:${minPad} ${suffix}`;
  const day = parsed.getDate();
  const month = parsed.toLocaleDateString('en-US', { month: 'short' });
  const year = parsed.getFullYear();
  return year !== 2026
    ? `${day} ${month} ${year}, ${hour12}:${minPad} ${suffix}`
    : `${day} ${month}, ${hour12}:${minPad} ${suffix}`;
}

export function formatClockOnly(occurredAt: string): string {
  const parts = occurredAt.split(' ');
  const timeStr = parts[1] || '12:00';
  const [hhStr, mmStr] = timeStr.split(':');
  const hh = Number(hhStr) || 0;
  const mm = Number(mmStr) || 0;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function formatShortDayMonth(occurredAt: string): string {
  const datePart = occurredAt.split(' ')[0];
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return datePart;
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = parsed.toLocaleDateString('en-US', { month: 'short' });
  return `${day} ${month}`;
}

export function sanitizeString(val: string, maxLength: number): string {
  return val.trim().slice(0, maxLength);
}

export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
