'use client';

import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import type { Expense, Invoice, InvoiceItem } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ArrowDownToLine, BookOpen, Building2, Calculator, ClipboardCheck, FileSpreadsheet,
  Landmark, ReceiptText, ShieldCheck, Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type WorkTab = 'overview' | 'gst' | 'books' | 'itr';
type Direction = 'outward' | 'inward';

const SALES_TYPES = new Set(['tax_invoice', 'retail_invoice', 'credit_note', 'debit_note']);
const PURCHASE_TYPES = new Set(['purchase_invoice']);
const isCancelled = (invoice: Invoice) => invoice.status === 'cancelled';

function csvCell(value: unknown) {
  const text = value == null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCsv(fileName: string, rows: unknown[][]) {
  const csv = rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function amount(value: number) {
  return Number((Number.isFinite(value) ? value : 0).toFixed(2));
}

function money(value: number) {
  return formatCurrency(amount(value));
}

function invoiceDirection(invoice: Invoice): Direction {
  return PURCHASE_TYPES.has(invoice.invoiceType) ? 'inward' : 'outward';
}

function signedValue(invoice: Invoice, value: number) {
  return invoice.invoiceType === 'credit_note' ? -value : value;
}

function invoiceRows(invoices: Invoice[]) {
  const heading = [
    'Direction', 'Document type', 'Document number', 'Date', 'Party', 'GSTIN', 'Place of supply',
    'Taxable value', 'CGST', 'SGST', 'IGST', 'Total GST', 'Invoice total', 'Paid', 'Balance due',
  ];
  return [heading, ...invoices.map(invoice => [
    invoiceDirection(invoice), invoice.invoiceType, invoice.invoiceNumber,
    new Date(invoice.date).toLocaleDateString('en-IN'),
    invoiceDirection(invoice) === 'outward' ? invoice.customerName : invoice.supplierName,
    invoiceDirection(invoice) === 'outward' ? invoice.customerGstin : invoice.supplierGstin,
    invoiceDirection(invoice) === 'outward' ? invoice.customerState : '',
    signedValue(invoice, invoice.taxableAmount), signedValue(invoice, invoice.cgst),
    signedValue(invoice, invoice.sgst), signedValue(invoice, invoice.igst),
    signedValue(invoice, invoice.totalTax), signedValue(invoice, invoice.totalAmount),
    invoice.paidAmount, invoice.balanceDue,
  ])];
}

function expenseRows(expenses: Expense[]) {
  return [
    ['Date', 'Category', 'Description', 'Payment mode', 'Reference', 'Amount'],
    ...expenses.map(expense => [
      new Date(expense.date).toLocaleDateString('en-IN'), expense.category, expense.description,
      expense.paymentMode, expense.reference, expense.amount,
    ]),
  ];
}

function StatCard({ label, value, detail, icon: Icon }: {
  label: string; value: string; detail: string; icon: typeof Wallet;
}) {
  return (
    <Card className="border-border/80 shadow-sm">
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 truncate text-2xl font-semibold tracking-tight">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
        </div>
        <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Icon className="h-5 w-5" /></span>
      </CardContent>
    </Card>
  );
}

export default function AccountsPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray()) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray()) ?? [];
  const settings = useLiveQuery(() => db.settings.toCollection().first());
  const [tab, setTab] = useState<WorkTab>('overview');
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();
  const currentFyStart = currentMonth >= 3 ? currentYear : currentYear - 1;
  const [fyStart, setFyStart] = useState(currentFyStart);
  const availableFyStarts = useMemo(() => {
    const years = new Set<number>([currentFyStart]);
    for (const invoice of invoices) {
      const date = new Date(invoice.date);
      years.add(date.getMonth() < 3 ? date.getFullYear() - 1 : date.getFullYear());
    }
    for (const expense of expenses) {
      const date = new Date(expense.date);
      years.add(date.getMonth() < 3 ? date.getFullYear() - 1 : date.getFullYear());
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [currentFyStart, invoices, expenses]);

  const period = useMemo(() => ({
    start: new Date(fyStart, 3, 1).getTime(),
    end: new Date(fyStart + 1, 3, 1).getTime(),
  }), [fyStart]);

  const result = useMemo(() => {
    const inPeriod = (date: number) => date >= period.start && date < period.end;
    const activeInvoices = invoices.filter(invoice => !isCancelled(invoice) && inPeriod(invoice.date));
    const sales = activeInvoices.filter(invoice => SALES_TYPES.has(invoice.invoiceType));
    const purchases = activeInvoices.filter(invoice => PURCHASE_TYPES.has(invoice.invoiceType));
    const periodExpenses = expenses.filter(expense => inPeriod(expense.date));
    const total = (items: Invoice[], key: 'taxableAmount' | 'cgst' | 'sgst' | 'igst' | 'totalTax' | 'totalAmount' | 'balanceDue') =>
      amount(items.reduce((sum, invoice) => sum + signedValue(invoice, invoice[key] || 0), 0));
    const taxByRate = new Map<number, { taxable: number; cgst: number; sgst: number; igst: number; count: number }>();

    for (const invoice of sales) {
      const sign = invoice.invoiceType === 'credit_note' ? -1 : 1;
      for (const item of invoice.items || []) {
        const row = taxByRate.get(item.gstRate) || { taxable: 0, cgst: 0, sgst: 0, igst: 0, count: 0 };
        row.taxable += sign * (item.taxableAmount || 0);
        row.cgst += sign * (item.cgst || 0);
        row.sgst += sign * (item.sgst || 0);
        row.igst += sign * (item.igst || 0);
        row.count += 1;
        taxByRate.set(item.gstRate, row);
      }
    }

    const b2b = sales.filter(invoice => Boolean(invoice.customerGstin?.trim()));
    const b2c = sales.filter(invoice => !invoice.customerGstin?.trim());
    const gstr3bRows = [
      ['GST workpaper', 'Taxable value', 'CGST', 'SGST / UTGST', 'IGST', 'Total tax'],
      ['Outward supplies (recorded sales)', total(sales, 'taxableAmount'), total(sales, 'cgst'), total(sales, 'sgst'), total(sales, 'igst'), total(sales, 'totalTax')],
      ['Purchase documents recorded (review ITC eligibility separately)', total(purchases, 'taxableAmount'), total(purchases, 'cgst'), total(purchases, 'sgst'), total(purchases, 'igst'), total(purchases, 'totalTax')],
    ];
    const byRateRows = [
      ['Supply direction', 'GST rate %', 'Taxable value', 'CGST', 'SGST / UTGST', 'IGST', 'Total tax', 'Line count'],
      ...Array.from(taxByRate.entries()).sort(([a], [b]) => a - b).map(([rate, row]) => [
        'Outward', rate, amount(row.taxable), amount(row.cgst), amount(row.sgst), amount(row.igst), amount(row.cgst + row.sgst + row.igst), row.count,
      ]),
    ];
    const expensesTotal = amount(periodExpenses.reduce((sum, expense) => sum + (expense.amount || 0), 0));
    return {
      activeInvoices, sales, purchases, periodExpenses, b2b, b2c, taxByRate,
      salesTaxable: total(sales, 'taxableAmount'), salesTax: total(sales, 'totalTax'),
      outputCgst: total(sales, 'cgst'), outputSgst: total(sales, 'sgst'), outputIgst: total(sales, 'igst'),
      purchaseTaxable: total(purchases, 'taxableAmount'), purchaseTax: total(purchases, 'totalTax'),
      expensesTotal, receivables: total(sales, 'balanceDue'), payables: total(purchases, 'balanceDue'),
      gstr3bRows, byRateRows,
    };
  }, [invoices, expenses, period]);

  const tabs: { id: WorkTab; label: string; icon: typeof Wallet }[] = [
    { id: 'overview', label: 'Overview', icon: Landmark },
    { id: 'gst', label: 'GST workpapers', icon: ReceiptText },
    { id: 'books', label: 'Books & ledgers', icon: BookOpen },
    { id: 'itr', label: 'ITR preparation', icon: ClipboardCheck },
  ];
  const taxPrepCards: { label: string; detail: string; icon: LucideIcon }[] = [
    { label: 'GST sales register', detail: `${result.sales.length} documents · ${money(result.salesTaxable)} taxable`, icon: ReceiptText },
    { label: 'Purchase register', detail: `${result.purchases.length} documents · ${money(result.purchaseTaxable)} taxable`, icon: FileSpreadsheet },
    { label: 'Operating expenses', detail: `${result.periodExpenses.length} records · ${money(result.expensesTotal)}`, icon: Wallet },
    { label: 'Customer balances due', detail: money(result.receivables), icon: Landmark },
  ];

  const exportSales = () => downloadCsv(`InvoicePro-sales-register-FY-${fyStart}-${fyStart + 1}.csv`, invoiceRows(result.sales));
  const exportPurchases = () => downloadCsv(`InvoicePro-purchase-register-FY-${fyStart}-${fyStart + 1}.csv`, invoiceRows(result.purchases));
  const exportExpense = () => downloadCsv(`InvoicePro-expense-register-FY-${fyStart}-${fyStart + 1}.csv`, expenseRows(result.periodExpenses));
  const exportTaxSummary = () => downloadCsv(`InvoicePro-GST-summary-FY-${fyStart}-${fyStart + 1}.csv`, result.gstr3bRows);
  const exportCAReview = () => downloadCsv(`InvoicePro-CA-review-pack-FY-${fyStart}-${fyStart + 1}.csv`, [
    ...invoiceRows([...result.sales, ...result.purchases]),
    [],
    ...expenseRows(result.periodExpenses),
  ]);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 pb-12 md:p-7">
      <header className="flex flex-col justify-between gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground"><Building2 className="h-4 w-4" /> Accounts</div>
          <h1 className="text-3xl font-semibold tracking-tight">Accounts &amp; Tax</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Review your recorded books, prepare GST workpapers, and export year-wise records for your tax professional.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={String(fyStart)} onValueChange={value => setFyStart(Number(value))}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>{availableFyStarts.map(year => (
              <SelectItem key={year} value={String(year)}>FY {year}–{String(year + 1).slice(-2)}</SelectItem>
            ))}</SelectContent>
          </Select>
          <Button variant="outline" onClick={exportCAReview}><ArrowDownToLine className="mr-2 h-4 w-4" /> Export review pack</Button>
        </div>
      </header>

      <nav aria-label="Accounts sections" className="flex gap-1 overflow-x-auto rounded-xl border bg-card p-1">
        {tabs.map(item => {
          const Icon = item.icon;
          return <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${tab === item.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}><Icon className="h-4 w-4" />{item.label}</button>;
        })}
      </nav>

      {tab === 'overview' && <>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Recorded sales taxable value" value={money(result.salesTaxable)} detail="Invoices and notes for this financial year" icon={ReceiptText} />
          <StatCard label="Output GST recorded" value={money(result.salesTax)} detail="CGST, SGST / UTGST, and IGST" icon={Calculator} />
          <StatCard label="Customer balances due" value={money(result.receivables)} detail="Open balances on recorded sales" icon={Wallet} />
          <StatCard label="Operating expenses entered" value={money(result.expensesTotal)} detail={`${result.periodExpenses.length} expense records`} icon={Landmark} />
        </section>
        <section className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-base">Account balances from recorded documents</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {[
                ['Sales and service income', money(result.salesTaxable), 'Income', 'Revenue before GST'],
                ['Output GST payable', money(result.salesTax), 'Liability', 'Recorded on sales documents'],
                ['Purchase GST recorded', money(result.purchaseTax), 'Review', 'Not confirmed as eligible input tax credit'],
                ['Trade receivables', money(result.receivables), 'Asset', 'Open customer invoice balances'],
                ['Trade payables', money(result.payables), 'Liability', 'Open supplier purchase invoice balances'],
              ].map(([name, balance, group, note]) => <div key={name} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                <div><p className="text-sm font-medium">{name}</p><p className="text-xs text-muted-foreground">{note}</p></div>
                <div className="flex items-center gap-3"><Badge variant="secondary">{group}</Badge><span className="min-w-28 text-right text-sm font-semibold tabular-nums">{balance}</span></div>
              </div>)}
              <p className="rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">This is a document-derived management view, not a double-entry trial balance. Cash, bank, stock valuation, depreciation, journal adjustments, and unentered transactions are not included.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Business tax profile</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div><span className="text-xs text-muted-foreground">Legal / trade name</span><p className="font-medium">{settings?.companyName || 'Add business name in Settings'}</p></div>
              <div><span className="text-xs text-muted-foreground">GSTIN</span><p className="font-mono font-medium">{settings?.companyGstin || 'Not entered'}</p></div>
              <div><span className="text-xs text-muted-foreground">PAN</span><p className="font-mono font-medium">{settings?.companyPan || 'Not entered'}</p></div>
              <div><span className="text-xs text-muted-foreground">Registered state</span><p className="font-medium">{settings?.companyState || 'Not entered'}</p></div>
              <p className="flex gap-2 rounded-lg border border-border p-3 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Keep GST registration, PAN, filing frequency, and financial records current in Settings and original source documents.</p>
            </CardContent>
          </Card>
        </section>
      </>}

      {tab === 'gst' && <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <div><h2 className="font-semibold">GST return workpapers</h2><p className="mt-1 max-w-3xl text-sm text-muted-foreground">Prepare a review of recorded outward supplies and purchase tax. Reconcile with GST portal data, GSTR-2B, amendments, reverse charge, place of supply, and credit eligibility before filing.</p></div>
          <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={exportSales}><FileSpreadsheet className="mr-2 h-4 w-4" />Sales register CSV</Button><Button variant="outline" size="sm" onClick={exportPurchases}><FileSpreadsheet className="mr-2 h-4 w-4" />Purchase register CSV</Button><Button variant="outline" size="sm" onClick={exportTaxSummary}><ArrowDownToLine className="mr-2 h-4 w-4" />GST summary CSV</Button></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="B2B sales documents" value={String(result.b2b.length)} detail={`Taxable value ${money(result.b2b.reduce((sum, invoice) => sum + signedValue(invoice, invoice.taxableAmount), 0))}`} icon={Building2} />
          <StatCard label="Unregistered sales documents" value={String(result.b2c.length)} detail={`Taxable value ${money(result.b2c.reduce((sum, invoice) => sum + signedValue(invoice, invoice.taxableAmount), 0))}`} icon={ReceiptText} />
          <StatCard label="Outward GST recorded" value={money(result.salesTax)} detail={`CGST ${money(result.outputCgst)} · SGST ${money(result.outputSgst)} · IGST ${money(result.outputIgst)}`} icon={Calculator} />
          <StatCard label="Purchase GST recorded" value={money(result.purchaseTax)} detail="Review against portal data before claiming ITC" icon={FileSpreadsheet} />
        </div>
        <Card>
          <CardHeader><CardTitle className="text-base">Outward supplies by GST rate</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 pr-4">GST rate</th><th className="py-2 pr-4 text-right">Taxable</th><th className="py-2 pr-4 text-right">CGST</th><th className="py-2 pr-4 text-right">SGST / UTGST</th><th className="py-2 pr-4 text-right">IGST</th><th className="py-2 text-right">Lines</th></tr></thead>
              <tbody>{Array.from(result.taxByRate.entries()).sort(([a], [b]) => a - b).map(([rate, row]) => <tr key={rate} className="border-b border-border/50 last:border-0"><td className="py-3 pr-4 font-medium">{rate}%</td><td className="py-3 pr-4 text-right tabular-nums">{money(row.taxable)}</td><td className="py-3 pr-4 text-right tabular-nums">{money(row.cgst)}</td><td className="py-3 pr-4 text-right tabular-nums">{money(row.sgst)}</td><td className="py-3 pr-4 text-right tabular-nums">{money(row.igst)}</td><td className="py-3 text-right">{row.count}</td></tr>)}
                {result.taxByRate.size === 0 && <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No GST sales recorded for this year.</td></tr>}</tbody>
            </table>
          </CardContent>
        </Card>
        <Card><CardHeader><CardTitle className="text-base">GSTR-3B review totals</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b text-xs text-muted-foreground">{result.gstr3bRows[0].map(label => <th key={String(label)} className="py-2 pr-4">{String(label)}</th>)}</tr></thead><tbody>{result.gstr3bRows.slice(1).map(row => <tr key={String(row[0])} className="border-b border-border/50 last:border-0">{row.map((value, index) => <td key={index} className={`py-3 pr-4 ${index ? 'tabular-nums' : 'font-medium'}`}>{index === 0 ? value : money(Number(value))}</td>)}</tr>)}</tbody></table></CardContent></Card>
      </section>}

      {tab === 'books' && <section className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Sales taxable value" value={money(result.salesTaxable)} detail={`${result.sales.length} sales documents`} icon={ReceiptText} /><StatCard label="Purchases recorded" value={money(result.purchaseTaxable)} detail={`${result.purchases.length} purchase invoices`} icon={FileSpreadsheet} /><StatCard label="Expenses recorded" value={money(result.expensesTotal)} detail={`${result.periodExpenses.length} expense entries`} icon={Wallet} /></div>
        <Card><CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3"><CardTitle className="text-base">Books and ledgers</CardTitle><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={exportSales}>Export sales</Button><Button variant="outline" size="sm" onClick={exportPurchases}>Export purchases</Button><Button variant="outline" size="sm" onClick={exportExpense}>Export expenses</Button></div></CardHeader><CardContent className="space-y-3 text-sm">
          {[
            ['Sales register', 'Tax and retail invoices, credit notes, and debit notes.', result.sales.length],
            ['Purchase register', 'Supplier purchase invoices recorded in the app.', result.purchases.length],
            ['Expense register', 'Operating expenses entered with category, payment mode, and reference.', result.periodExpenses.length],
          ].map(([title, detail, count]) => <div key={String(title)} className="flex items-center justify-between gap-3 rounded-lg border p-4"><div><p className="font-medium">{title}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></div><Badge variant="secondary">{count} records</Badge></div>)}
          <p className="rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">Payments are represented by each document’s paid amount and current balance. This app does not yet maintain a full dated bank/cash journal or double-entry journal, so use these exports as source registers and reconcile them before producing statutory accounts.</p>
        </CardContent></Card>
      </section>}

      {tab === 'itr' && <section className="space-y-4">
        <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><ClipboardCheck className="h-4 w-4 text-primary" />Income tax preparation pack</CardTitle></CardHeader><CardContent className="space-y-4">
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">Collect year-wise records for review by the taxpayer or tax professional. This is not an ITR computation or filing utility: regime, return form, deductions, depreciation, inventory valuation, TDS, capital gains, and other income require information not stored in this billing app.</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{taxPrepCards.map(({ label, detail, icon: ItemIcon }) => <div key={label} className="rounded-xl border p-4"><ItemIcon className="mb-3 h-4 w-4 text-primary" /><p className="text-sm font-medium">{label}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></div>)}</div>
          <div className="rounded-xl border p-4"><h3 className="text-sm font-semibold">Before you or your CA finalize the return</h3><ul className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">{[
            'Reconcile sales and purchase records with GST portal statements.',
            'Add bank statements, cashbook, and payment proofs.',
            'Review stock at year-end, cost of goods, and fixed assets.',
            'Add depreciation, TDS, loans, other income, and tax deductions.',
            'Confirm PAN, business constitution, tax regime, and applicable ITR form.',
            'Review adjustments, credit notes, reverse charge, and eligible input tax credit.',
          ].map(item => <li key={item} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{item}</li>)}</ul></div>
          <Button onClick={exportCAReview}><ArrowDownToLine className="mr-2 h-4 w-4" /> Download year review pack</Button>
        </CardContent></Card>
      </section>}

      <footer className="flex items-start gap-3 rounded-xl border bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>InvoicePro works offline and creates local review exports. It does not connect to GSTN or the Income Tax e-Filing portal and does not submit returns. Official invoice particulars and return requirements depend on the business and current rules; review with authoritative portal data and a qualified professional.</p></footer>
    </main>
  );
}
