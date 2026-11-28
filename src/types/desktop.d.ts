export interface DesktopBackupConfig {
  backupFolder: string;
  promptDismissed: boolean;
  lastDailyBackupAt: number;
  lastMonthlyBackupMonth: string;
  lastAppVersion: string;
  lastKnownBackupFiles?: string[];
}

export interface DesktopSystemPrinter {
  name: string;
  displayName: string;
  description: string;
  status: number;
  isDefault: boolean;
}

export interface InvoiceProDesktopAPI {
  isDesktop: boolean;
  getAppInfo: () => Promise<{ version: string; userDataPath: string; defaultBackupFolder: string }>;
  getBackupConfig: () => Promise<DesktopBackupConfig>;
  setBackupConfig: (partial: Partial<DesktopBackupConfig>) => Promise<DesktopBackupConfig>;
  selectBackupFolder: () => Promise<{ canceled: boolean; config: DesktopBackupConfig }>;
  writeAutoBackup: (payload: {
    kind: 'daily-backups' | 'monthly-backups' | 'pre-update-backups' | 'manual-backups';
    fileName: string;
    jsonContent: string;
  }) => Promise<{ ok: boolean; filePath: string; folder: string }>;
  openBackupFolder: () => Promise<{ ok: boolean; folder: string; error?: string }>;
  getSystemPrinters: () => Promise<DesktopSystemPrinter[]>;
  printWindow: (options?: {
    deviceName?: string;
    silent?: boolean;
    copies?: number;
  }) => Promise<{ success: boolean; error?: string }>;
}

declare global {
  interface Window {
    invoiceProDesktop?: InvoiceProDesktopAPI;
  }
}
