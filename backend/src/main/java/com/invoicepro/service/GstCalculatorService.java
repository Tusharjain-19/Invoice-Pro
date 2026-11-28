package com.invoicepro.service;

import com.invoicepro.model.GstCalculationResult;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Core GST Calculation Engine for InvoicePro.
 * Implements intra-state (CGST + SGST) vs inter-state (IGST) taxation,
 * line-item discount rules, and tax-inclusive / tax-exclusive back-calculation.
 */
public class GstCalculatorService {

    /**
     * Calculates line item GST, applying discount and state logic.
     *
     * @param quantity       Sold quantity
     * @param rate           Unit price per item
     * @param discount       Discount value
     * @param discountType   'percentage' or 'amount'
     * @param gstRate        GST percentage slab (0, 0.25, 3, 5, 12, 18, 28)
     * @param isTaxInclusive true if rate already includes GST; false if exclusive
     * @param isInterState   true if buyer state differs from seller state (IGST); false if intra-state (CGST + SGST)
     * @return GstCalculationResult containing taxableAmount, cgst, sgst, igst, and total
     */
    public GstCalculationResult calculateItemGST(
            double quantity,
            double rate,
            double discount,
            String discountType,
            double gstRate,
            boolean isTaxInclusive,
            boolean isInterState) {

        double qty = Math.max(0.0, quantity);               // Node 1
        double unitRate = Math.max(0.0, rate);              // Node 2
        double disc = Math.max(0.0, discount);              // Node 3
        double lineTotal = qty * unitRate;                 // Node 4

        double discountAmount;
        if ("percentage".equalsIgnoreCase(discountType)) { // Node 5 (Decision D1)
            double clampedPct = Math.min(100.0, Math.max(0.0, disc));
            discountAmount = (lineTotal * clampedPct) / 100.0; // Node 6
        } else {
            discountAmount = Math.min(lineTotal, Math.max(0.0, disc)); // Node 7
        }

        double afterDiscount = Math.max(0.0, lineTotal - discountAmount); // Node 8

        double taxableAmount;
        double gstAmount;
        if (isTaxInclusive) {                               // Node 9 (Decision D2)
            taxableAmount = afterDiscount / (1.0 + (gstRate / 100.0));
            gstAmount = afterDiscount - taxableAmount;         // Node 10
        } else {
            taxableAmount = afterDiscount;
            gstAmount = (taxableAmount * gstRate) / 100.0;     // Node 11
        }

        double cgst = 0.0;
        double sgst = 0.0;
        double igst = 0.0;

        if (isInterState) {                                 // Node 12 (Decision D3)
            igst = gstAmount;                               // Node 13
        } else {
            cgst = gstAmount / 2.0;
            sgst = gstAmount / 2.0;                         // Node 14
        }

        double total = taxableAmount + gstAmount;           // Node 15

        return new GstCalculationResult(
                round(taxableAmount),
                round(cgst),
                round(sgst),
                round(igst),
                round(total)
        );                                                  // Node 16 (Exit)
    }

    /**
     * Determines whether transaction is inter-state or intra-state.
     */
    public boolean isInterState(String sellerState, String buyerState) {
        if (sellerState == null || buyerState == null) return false;
        return !sellerState.trim().equalsIgnoreCase(buyerState.trim());
    }

    private double round(double val) {
        return BigDecimal.valueOf(val).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }
}
