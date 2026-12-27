export function parseDateToIso(dateInput: any): string | null {
  if (!dateInput) return null;
  const str = String(dateInput).trim();
  if (!str) return null;

  const cleanStr = str.split('T')[0].trim();

  // 1. YYYYMMDD
  if (/^\d{8}$/.test(cleanStr)) {
    const y = cleanStr.substring(0, 4);
    const m = cleanStr.substring(4, 6);
    const d = cleanStr.substring(6, 8);
    return `${y}-${m}-${d}`;
  }

  // 2. YYYY-MM-DD or YYYY/MM/DD
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(cleanStr)) {
    const parts = cleanStr.split(/[-/]/);
    const y = parts[0];
    const m = parts[1].padStart(2, '0');
    const d = parts[2].padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // 3. DD-MM-YYYY or DD/MM/YYYY or D-M-YYYY
  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/.test(cleanStr)) {
    const parts = cleanStr.split(/[-/]/);
    const d = parts[0].padStart(2, '0');
    const m = parts[1].padStart(2, '0');
    const y = parts[2];
    return `${y}-${m}-${d}`;
  }

  // 4. Fallback Date constructor
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return null;
}

export function isDateInPeriod(dateStr: string | undefined | null, periodStr: string): boolean {
  if (!periodStr || periodStr === 'ALL') return true;
  if (!dateStr) return true; // Keep records if date is missing
  
  const cleanDate = parseDateToIso(dateStr);
  if (!cleanDate) return true;

  // 1. Date Range "YYYY-MM-DD:YYYY-MM-DD"
  if (periodStr.includes(':')) {
    const [start, end] = periodStr.split(':');
    if (start && end) {
      return cleanDate >= start && cleanDate <= end;
    }
    if (start) return cleanDate >= start;
    if (end) return cleanDate <= end;
  }

  // 2. Month "YYYY-MM"
  if (/^\d{4}-\d{2}$/.test(periodStr)) {
    return cleanDate.startsWith(periodStr);
  }

  // 3. Year "YYYY"
  if (/^\d{4}$/.test(periodStr)) {
    return cleanDate.startsWith(periodStr);
  }

  return cleanDate.startsWith(periodStr.substring(0, 7));
}

export function formatPeriodLabel(periodStr: string): string {
  if (!periodStr || periodStr === 'ALL') return 'All Time / Consolidated';

  if (periodStr.includes(':')) {
    const [start, end] = periodStr.split(':');
    return `${start} to ${end}`;
  }

  if (/^\d{4}-\d{2}$/.test(periodStr)) {
    const [year, month] = periodStr.split('-');
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const mName = monthNames[parseInt(month, 10) - 1] || month;
    return `${mName} ${year}`;
  }

  return periodStr;
}
