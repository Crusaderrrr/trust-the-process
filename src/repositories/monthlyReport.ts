import { api } from '../api/client';

/** Whether this account is notified on the 1st that last month's report is ready. */
export async function getMonthlyReport(): Promise<boolean> {
  return (await api<{ monthlyReport: boolean }>('GET', '/settings')).monthlyReport;
}

export const setMonthlyReport = (enabled: boolean) => api('PUT', '/settings/monthly-report', { enabled });
