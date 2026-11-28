import { db } from '@/db';
import { createDatabaseBackup } from '@/lib/databaseBackup';
import type { DesktopBackupConfig } from '@/types/desktop';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEB_CONFIG_KEY = 'invoicepro-auto-backup-config-v1';

export interface MonthlyGrowthSummary {
  monthKey: string;
  monthLabel: string;
  prevMonthLabel: string;
  revenue: number;
  prevRevenue: number;
  revenueGrowthPct: number | null;
  expenses: number;
  netProfit: number;
  prevNetProfit: number;
  profitGrowthPct: number | null;
  invoiceCount: number;
  prevInvoiceCount: number;
  gstCollected: number;
  newCustomers: number;
  topProductName: string;
}

export function getDesktopApi() {
  if (typeof window === 'undefined') return null;
  return window.invoiceProDesktop?.isDesktop ? window.invoiceProDesktop : null;
}

export function getWebBackupConfig(): DesktopBackupConfig {
  if (typeof window === 'undefined') {
    return {
      backupFolder: '',
      promptDismissed: false,
      lastDailyBackupAt: 0,
      lastMonthlyBackupMonth: '',
      lastAppVersion: '',
    };
  }
  try {
    const raw = window.localStorage.getItem(WEB_CONFIG_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage read errors.
  }
  return {
    backupFolder: '',
    promptDismissed: false,
    lastDailyBackupAt: 0,
    lastMonthlyBackupMonth: '',
    lastAppVersion: '',
  };
}

export function saveWebBackupConfig(partial: Partial<DesktopBackupConfig>): DesktopBackupConfig {
  const updated = { ...getWebBackupConfig(), ...partial };
  try {
    window.localStorage.setItem(WEB_CONFIG_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage write errors.
  }
  return updated;
}

function getMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getMonthBounds(year: number, monthZeroIndexed: number) {
  const start = new Date(year, monthZeroIndexed, 1, 0, 0, 0, 0).getTime();
  const end = new Date(year, monthZeroIndexed + 1, 0, 23, 59, 59, 999).getTime();
  const label = new Date(year, monthZeroIndexed, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  return { start, end, label };
}

export async function computeMonthlyGrowthSummary(now = new Date()): Promise<MonthlyGrowthSummary> {
  // Summarize the just-finished calendar month vs the month before it
  const targetRef = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const priorRef = new Date(now.getFullYear(), now.getMonth() - 2, 1);

  const cur = getMonthBounds(targetRef.getFullYear(), targetRef.getMonth());
  const prev = getMonthBounds(priorRef.getFullYear(), priorRef.getMonth());

  const [invoices, expenses, customers] = await Promise.all([
    db.invoices.toArray(),
    db.expenses.toArray(),
    db.customers.toArray(),
  ]);

  const isSale = (type: string) => type === 'tax_invoice' || type === 'retail_invoice';

  const curInvoices = invoices.filter(
    inv => inv.status !== 'cancelled' && isSale(inv.invoiceType) && inv.date >= cur.start && inv.date <= cur.end
  );
  const prevInvoices = invoices.filter(
    inv => inv.status !== 'cancelled' && isSale(inv.invoiceType) && inv.date >= prev.start && inv.date <= prev.end
  );

  const revenue = curInvoices.reduce((s, inv) => s + (Number(inv.totalAmount) || 0), 0);
  const prevRevenue = prevInvoices.reduce((s, inv) => s + (Number(inv.totalAmount) || 0), 0);

  const curExpenses = expenses
    .filter(e => e.date >= cur.start && e.date <= cur.end)
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const prevExpenses = expenses
    .filter(e => e.date >= prev.start && e.date <= prev.end)
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const netProfit = revenue - curExpenses;
  const prevNetProfit = prevRevenue - prevExpenses;

  const gstCollected = curInvoices.reduce(
    (s, inv) => s + (Number(inv.totalTax) || ((Number(inv.cgst) || 0) + (Number(inv.sgst) || 0) + (Number(inv.igst) || 0))),
    0
  );

  const newCustomers = customers.filter(
    c => (c.createdAt || 0) >= cur.start && (c.createdAt || 0) <= cur.end
  ).length;

  const productTotals = new Map<string, number>();
  for (const inv of curInvoices) {
    for (const item of inv.items || []) {
      const key = item.description || 'Unknown';
      productTotals.set(key, (productTotals.get(key) || 0) + (Number(item.total) || 0));
    }
  }
  let topProductName = 'N/A';
  let topVal = -1;
  for (const [name, val] of productTotals.entries()) {
    if (val > topVal) {
      topVal = val;
      topProductName = name;
    }
  }

  const revenueGrowthPct = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : null;
  const profitGrowthPct = prevNetProfit !== 0 ? ((netProfit - prevNetProfit) / Math.abs(prevNetProfit)) * 100 : null;

  return {
    monthKey: getMonthKey(targetRef),
    monthLabel: cur.label,
    prevMonthLabel: prev.label,
    revenue,
    prevRevenue,
    revenueGrowthPct,
    expenses: curExpenses,
    netProfit,
    prevNetProfit,
    profitGrowthPct,
    invoiceCount: curInvoices.length,
    prevInvoiceCount: prevInvoices.length,
    gstCollected,
    newCustomers,
    topProductName,
  };
}

export async function runManualFolderBackup(): Promise<{ ok: boolean; filePath?: string; message: string }> {
  const desktop = getDesktopApi();
  const backup = await createDatabaseBackup();
  const jsonContent = JSON.stringify(backup, null, 2);
  const stamp = new Date().toISOString().slice(0, 10);

  if (desktop) {
    const res = await desktop.writeAutoBackup({
      kind: 'manual-backups',
      fileName: `invoicepro-backup-${stamp}-${Date.now()}.json`,
      jsonContent,
    });
    await db.backupLogs.add({
      type: 'export',
      date: Date.now(),
      size: jsonContent.length,
      status: 'success',
      notes: `Saved manual backup to ${res.filePath}`,
    });
    return { ok: true, filePath: res.filePath, message: `Backup saved to ${res.filePath}` };
  }

  return { ok: false, message: 'Desktop folder backup is available in the Windows offline app.' };
}

export async function runAutoBackupCycle(options?: { forceDaily?: boolean }): Promise<{
  dailyRan: boolean;
  dailyPath?: string;
  monthlySummary: MonthlyGrowthSummary | null;
  monthlyPath?: string;
}> {
  const desktop = getDesktopApi();
  const now = Date.now();
  const currentMonthKey = getMonthKey(new Date(now));

  if (desktop) {
    const config = await desktop.getBackupConfig();
    if (!config.backupFolder) {
      return { dailyRan: false, monthlySummary: null };
    }

    let dailyRan = false;
    let dailyPath: string | undefined;
    let monthlySummary: MonthlyGrowthSummary | null = null;
    let monthlyPath: string | undefined;

    const shouldRunDaily = options?.forceDaily || !config.lastDailyBackupAt || now - config.lastDailyBackupAt >= DAY_MS;
    const isNewMonth = Boolean(config.lastMonthlyBackupMonth && config.lastMonthlyBackupMonth !== currentMonthKey);

    if (shouldRunDaily || isNewMonth || !config.lastMonthlyBackupMonth) {
      const backup = await createDatabaseBackup();
      const dateStr = new Date(now).toISOString().slice(0, 10);

      if (shouldRunDaily) {
        const jsonContent = JSON.stringify(backup, null, 2);
        const res = await desktop.writeAutoBackup({
          kind: 'daily-backups',
          fileName: `invoicepro-daily-${dateStr}.json`,
          jsonContent,
        });
        await desktop.setBackupConfig({ lastDailyBackupAt: now });
        await db.backupLogs.add({
          type: 'export',
          date: now,
          size: jsonContent.length,
          status: 'success',
          notes: `Auto 24h backup saved (${res.filePath})`,
        });
        dailyRan = true;
        dailyPath = res.filePath;
      }

      if (!config.lastMonthlyBackupMonth) {
        await desktop.setBackupConfig({ lastMonthlyBackupMonth: currentMonthKey });
      } else if (isNewMonth) {
        monthlySummary = await computeMonthlyGrowthSummary(new Date(now));
        const monthlyPayload = JSON.stringify({ ...backup, monthlyGrowthSummary: monthlySummary }, null, 2);
        const res = await desktop.writeAutoBackup({
          kind: 'monthly-backups',
          fileName: `invoicepro-monthly-${monthlySummary.monthKey}.json`,
          jsonContent: monthlyPayload,
        });
        await desktop.setBackupConfig({ lastMonthlyBackupMonth: currentMonthKey });
        await db.backupLogs.add({
          type: 'export',
          date: now,
          size: monthlyPayload.length,
          status: 'success',
          notes: `Monthly growth archive (${monthlySummary.monthLabel}) saved to ${res.filePath}`,
        });
        monthlyPath = res.filePath;
      }
    }

    return { dailyRan, dailyPath, monthlySummary, monthlyPath };
  }

  // Web browser mode: track 24h/new-month status in localStorage and compute monthly growth on new month
  const webConfig = getWebBackupConfig();
  let monthlySummary: MonthlyGrowthSummary | null = null;
  if (!webConfig.lastMonthlyBackupMonth) {
    saveWebBackupConfig({ lastMonthlyBackupMonth: currentMonthKey, lastDailyBackupAt: webConfig.lastDailyBackupAt || now });
  } else if (webConfig.lastMonthlyBackupMonth !== currentMonthKey) {
    monthlySummary = await computeMonthlyGrowthSummary(new Date(now));
    saveWebBackupConfig({ lastMonthlyBackupMonth: currentMonthKey });
  }

  return { dailyRan: false, monthlySummary };
}
