import { db } from '@/db';

export async function convertPurchaseOrderToInvoice(invoiceId: number): Promise<{ invoiceNumber: string; stockedCount: number }> {
  return db.transaction('rw', db.invoices, db.products, db.stockLogs, async () => {
    const purchaseOrder = await db.invoices.get(invoiceId);
    if (!purchaseOrder || purchaseOrder.invoiceType !== 'purchase_order' || purchaseOrder.status === 'cancelled') {
      throw new Error('This purchase order is no longer available to convert.');
    }

    const now = Date.now();
    let stockedCount = 0;
    for (const item of purchaseOrder.items || []) {
      let product = item.productId ? await db.products.get(item.productId) : undefined;
      if (!product && item.description) product = await db.products.where('name').equals(item.description).first();
      if (!product?.id) continue;

      const quantity = item.quantity || 1;
      const previousStock = product.currentStock;
      const newStock = previousStock + quantity;
      await db.products.update(product.id, { currentStock: newStock, updatedAt: now });
      await db.stockLogs.add({
        productId: product.id,
        productName: product.name,
        type: 'in',
        quantity,
        previousStock,
        newStock,
        reference: purchaseOrder.invoiceNumber,
        referenceType: 'purchase_invoice',
        date: now,
      });
      stockedCount++;
    }

    await db.invoices.update(invoiceId, {
      invoiceType: 'purchase_invoice',
      notes: (purchaseOrder.notes ? `${purchaseOrder.notes} | ` : '') + `Converted from PO on ${new Date(now).toLocaleDateString()}`,
      updatedAt: now,
    });
    return { invoiceNumber: purchaseOrder.invoiceNumber, stockedCount };
  });
}
