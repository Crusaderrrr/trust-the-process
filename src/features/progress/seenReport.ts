// The newest report opened on this device, so the tab can mark one not read yet.
const KEY = 'ttp-seen-report';

export const seenReport = () => localStorage.getItem(KEY) ?? '';

export function markReportSeen(month: string) {
  if (month > seenReport()) localStorage.setItem(KEY, month);
}
