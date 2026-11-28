import { db } from '@/db';

export const BACKUP_FORMAT = 'invoicepro-database-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 100 * 1024 * 1024;

export const BACKUP_TABLES = [
  'products', 'customers', 'suppliers', 'invoices', 'expenses', 'stockLogs',
  'categories', 'brands', 'settings', 'loans', 'loanInstallments', 'loanPayments', 'coupons',
] as const;

export type BackupTable = typeof BACKUP_TABLES[number];
export type BackupData = Record<BackupTable, Record<string, unknown>[]>;

export interface DatabaseBackup {
  format: typeof BACKUP_FORMAT;
  app: 'InvoicePro';
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  counts: Record<BackupTable, number>;
  data: BackupData;
  clientPreferences?: string | null;
}

export async function createDatabaseBackup(): Promise<DatabaseBackup> {
  const tables = BACKUP_TABLES.map(name => db[name]);
  const records = await db.transaction('r', tables, async () => {
    const entries = await Promise.all(BACKUP_TABLES.map(async name => [name, await db[name].toArray()] as const));
    return Object.fromEntries(entries) as unknown as BackupData;
  });
  const counts = Object.fromEntries(BACKUP_TABLES.map(name => [name, records[name].length])) as Record<BackupTable, number>;
  let clientPreferences: string | null = null;
  try {
    clientPreferences = window.localStorage.getItem('invoicepro-settings');
  } catch {
    // IndexedDB business data can still be exported when browser storage is unavailable.
  }
  return { format: BACKUP_FORMAT, app: 'InvoicePro', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), counts, data: records, clientPreferences };
}

export function validateDatabaseBackup(input: unknown): DatabaseBackup {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Backup must be a JSON object.');
  const candidate = input as Record<string, unknown>;
  const isCurrent = candidate.app === 'InvoicePro' && candidate.format === BACKUP_FORMAT && candidate.version === BACKUP_VERSION;
  const isLegacyInvoicePro = candidate.app === 'InvoicePro' && candidate.version === 3;
  if (!isCurrent && !isLegacyInvoicePro) {
    throw new Error('This is not a supported InvoicePro backup file. Create a new backup from Settings → Database.');
  }
  if (!candidate.data || typeof candidate.data !== 'object' || Array.isArray(candidate.data)) throw new Error('Backup data is missing.');
  if (candidate.clientPreferences !== undefined && candidate.clientPreferences !== null && typeof candidate.clientPreferences !== 'string') {
    throw new Error('The backup contains invalid application preferences.');
  }
  if (typeof candidate.clientPreferences === 'string') {
    try {
      const parsed = JSON.parse(candidate.clientPreferences);
      if (!parsed || typeof parsed !== 'object' || !parsed.state || typeof parsed.state !== 'object') throw new Error();
    } catch {
      throw new Error('The backup contains unreadable application preferences.');
    }
  }

  let recordCount = 0;
  const data = {} as BackupData;
  const requiredFields: Partial<Record<BackupTable, string[]>> = {
    products: ['name', 'currentStock'], customers: ['name'], suppliers: ['name'],
    invoices: ['invoiceNumber', 'invoiceType', 'items', 'totalAmount'], expenses: ['date', 'amount'],
    stockLogs: ['productId', 'type', 'quantity'], categories: ['name'], brands: ['name'],
    loans: ['loanNumber', 'invoiceId'], loanInstallments: ['loanId', 'amount'],
    loanPayments: ['loanId', 'amountPaid'], coupons: ['code'],
  };
  for (const tableName of BACKUP_TABLES) {
    const records = (candidate.data as Record<string, unknown>)[tableName];
    if (!Array.isArray(records)) throw new Error(`Backup is missing the ${tableName} collection.`);
    recordCount += records.length;
    if (recordCount > 1_000_000) throw new Error('Backup contains too many records.');
    const ids = new Set<number>();
    for (const record of records) {
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error(`The ${tableName} collection contains an invalid record.`);
      const id = (record as { id?: unknown }).id;
      if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1 || ids.has(id)) {
        throw new Error(`The ${tableName} collection contains an invalid or duplicate record ID.`);
      }
      ids.add(id);

      for (const field of requiredFields[tableName] || []) {
        if (!(field in (record as Record<string, unknown>))) throw new Error(`A ${tableName} record is missing ${field}.`);
      }
      if (tableName === 'invoices' && !Array.isArray((record as Record<string, unknown>).items)) {
        throw new Error('An invoice record contains an invalid items list.');
      }
    }
    data[tableName] = records as Record<string, unknown>[];
  }

  return {
    format: BACKUP_FORMAT,
    app: 'InvoicePro',
    version: BACKUP_VERSION,
    exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : '',
    counts: Object.fromEntries(BACKUP_TABLES.map(name => [name, data[name].length])) as Record<BackupTable, number>,
    data,
    clientPreferences: typeof candidate.clientPreferences === 'string' ? candidate.clientPreferences : null,
  };
}

export async function restoreDatabaseBackup(backup: DatabaseBackup): Promise<boolean> {
  const tables = BACKUP_TABLES.map(name => db[name]);
  let preferencesUpdated = true;
  let previousPreferences: string | null = null;
  if (backup.clientPreferences !== undefined && backup.clientPreferences !== null) {
    try {
      previousPreferences = window.localStorage.getItem('invoicepro-settings');
      window.localStorage.setItem('invoicepro-settings', backup.clientPreferences);
    } catch {
      preferencesUpdated = false;
    }
  }
  try {
  await db.transaction('rw', tables, async () => {
      await Promise.all(BACKUP_TABLES.map(name => db[name].clear()));
      await Promise.all(BACKUP_TABLES.map(name => {
        const rows = backup.data[name];
        if (!rows.length) return Promise.resolve();
        const table = db[name] as unknown as { bulkPut: (items: Record<string, unknown>[]) => Promise<unknown> };
        return table.bulkPut(rows);
      }));
    });
  } catch (error) {
    if (preferencesUpdated && backup.clientPreferences != null) {
      try {
        if (previousPreferences === null) window.localStorage.removeItem('invoicepro-settings');
        else window.localStorage.setItem('invoicepro-settings', previousPreferences);
      } catch {
        // Preserve the database error as the primary restore failure.
      }
    }
    throw error;
  }
  return preferencesUpdated;
}

