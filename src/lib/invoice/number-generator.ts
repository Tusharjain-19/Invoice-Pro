import { db } from '@/db';
import type { InvoiceType } from '@/types';
import { INVOICE_PREFIXES } from '@/types';

/**
 * Generate the next invoice number for a given type.
 * Format: PREFIX-XXXX (e.g., INV-0001, QUO-0001)
 */
export async function generateInvoiceNumber(
  invoiceType: InvoiceType,
  customPrefix?: string
): Promise<string> {
  const prefix = customPrefix || INVOICE_PREFIXES[invoiceType];

  // Use the highest existing suffix; creation timestamps and custom numbers
  // are not guaranteed to follow invoice-number order.
  const invoices = await db.invoices.where('invoiceType').equals(invoiceType).toArray();
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const numberPattern = new RegExp(`^${escapedPrefix}-(\\d+)$`);
  const highestNumber = invoices.reduce((highest, invoice) => {
    const match = invoice.invoiceNumber.match(numberPattern);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  const nextNumber = highestNumber + 1;

  // Pad the number with leading zeros to ensure it is at least 7 digits long
  const formattedNumber = String(nextNumber).padStart(7, '0');

  return `${prefix}-${formattedNumber}`;
}

/**
 * Check if an invoice number already exists.
 */
export async function isInvoiceNumberUnique(invoiceNumber: string): Promise<boolean> {
  const existing = await db.invoices
    .where('invoiceNumber')
    .equals(invoiceNumber)
    .first();
  return !existing;
}
