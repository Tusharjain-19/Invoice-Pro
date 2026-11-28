package com.invoicepro;

import com.invoicepro.model.GstCalculationResult;
import com.invoicepro.service.GstCalculatorService;

/**
 * Standalone Java Verification Test Suite Runner.
 * Executes all Equivalence Partitioning (EP), Boundary Value Analysis (BVA),
 * and White-Box Basis Path tests (V(G) = 4) without requiring external Maven plugins.
 */
public class StandaloneTestRunner {

    public static void main(String[] args) {
        System.out.println("========================================================================");
        System.out.println("[TEST RUNNER] InvoicePro: Java GST Calculation Verification Suite");
        System.out.println("              Method Under Test: GstCalculatorService.calculateItemGST(...)");
        System.out.println("========================================================================\n");

        GstCalculatorService service = new GstCalculatorService();
        int passed = 0;
        int total = 0;

        // 1. WHITE-BOX BASIS PATH COVERAGE (V(G) = 4)
        System.out.println("--- 1. WHITE-BOX BASIC PATH COVERAGE (McCabe's V(G) = 4) ---");
        
        // Path 1
        total++;
        GstCalculationResult p1 = service.calculateItemGST(2.0, 590.0, 10.0, "percentage", 18.0, true, true);
        if (assertResult("TC-WB-01 (Path 1: % Disc, Incl, Inter-State [IGST])", p1, 900.0, 0.0, 0.0, 162.0, 1062.0)) passed++;

        // Path 2
        total++;
        GstCalculationResult p2 = service.calculateItemGST(3.0, 400.0, 100.0, "amount", 12.0, false, false);
        if (assertResult("TC-WB-02 (Path 2: Flat Disc, Excl, Intra-State [CGST+SGST])", p2, 1100.0, 66.0, 66.0, 0.0, 1232.0)) passed++;

        // Path 3
        total++;
        GstCalculationResult p3 = service.calculateItemGST(1.0, 2000.0, 25.0, "percentage", 5.0, false, true);
        if (assertResult("TC-WB-03 (Path 3: % Disc, Excl, Inter-State [IGST])", p3, 1500.0, 0.0, 0.0, 75.0, 1575.0)) passed++;

        // Path 4
        total++;
        GstCalculationResult p4 = service.calculateItemGST(1.0, 1416.0, 236.0, "amount", 18.0, true, false);
        if (assertResult("TC-WB-04 (Path 4: Flat Disc, Incl, Intra-State [CGST+SGST])", p4, 1000.0, 90.0, 90.0, 0.0, 1180.0)) passed++;

        // 2. BLACK-BOX EQUIVALENCE PARTITIONING
        System.out.println("\n--- 2. BLACK-BOX EQUIVALENCE PARTITIONING (EP) ---");
        total++;
        GstCalculationResult ep1 = service.calculateItemGST(2.0, 500.0, 0.0, "amount", 18.0, false, false);
        if (assertResult("TC-EP-01 (Standard Intra-State Exclusive)", ep1, 1000.0, 90.0, 90.0, 0.0, 1180.0)) passed++;

        total++;
        GstCalculationResult ep4 = service.calculateItemGST(5.0, 200.0, 0.0, "amount", 0.0, false, false);
        if (assertResult("TC-EP-04 (Exempted 0% GST Goods)", ep4, 1000.0, 0.0, 0.0, 0.0, 1000.0)) passed++;

        total++;
        GstCalculationResult ep5 = service.calculateItemGST(1.0, 1000.0, 0.0, "amount", 28.0, false, false);
        if (assertResult("TC-EP-05 (Luxury 28% GST Slab)", ep5, 1000.0, 140.0, 140.0, 0.0, 1280.0)) passed++;

        total++;
        GstCalculationResult ep6 = service.calculateItemGST(1.0, 500.0, 100.0, "percentage", 18.0, false, false);
        if (assertResult("TC-EP-06 (100% Full Line Discount)", ep6, 0.0, 0.0, 0.0, 0.0, 0.0)) passed++;

        total++;
        GstCalculationResult ep7 = service.calculateItemGST(1.0, 100.0, 250.0, "amount", 18.0, false, false);
        if (assertResult("TC-EP-07 (Excessive Flat Discount Clamped)", ep7, 0.0, 0.0, 0.0, 0.0, 0.0)) passed++;

        // 3. BLACK-BOX BOUNDARY VALUE ANALYSIS
        System.out.println("\n--- 3. BLACK-BOX BOUNDARY VALUE ANALYSIS (BVA) ---");
        total++;
        GstCalculationResult bva1 = service.calculateItemGST(0.01, 1000.0, 0.0, "amount", 18.0, false, false);
        if (assertResult("TC-BVA-01 (Min Quantity 0.01)", bva1, 10.0, 0.90, 0.90, 0.0, 11.80)) passed++;

        total++;
        GstCalculationResult bva7 = service.calculateItemGST(1.0, 1000.0, 145.0, "percentage", 18.0, false, false);
        if (assertResult("TC-BVA-07 (Excess % Discount Clamped)", bva7, 0.0, 0.0, 0.0, 0.0, 0.0)) passed++;

        total++;
        GstCalculationResult bva8 = service.calculateItemGST(1.0, 10000.0, 0.0, "amount", 0.25, false, false);
        if (assertResult("TC-BVA-08 (Lowest GST Slab 0.25%)", bva8, 10000.0, 12.50, 12.50, 0.0, 10025.0)) passed++;

        System.out.println("\n========================================================================");
        System.out.println(String.format("[RESULTS] Test Suite Execution Completed: %d / %d Tests Passed (%.1f%%)",
                passed, total, ((double) passed / total) * 100));
        System.out.println("========================================================================");
    }

    private static boolean assertResult(String testName, GstCalculationResult res,
                                        double expTaxable, double expCgst, double expSgst, double expIgst, double expTotal) {
        double delta = 0.01;
        boolean pass = Math.abs(res.getTaxableAmount() - expTaxable) <= delta &&
                       Math.abs(res.getCgst() - expCgst) <= delta &&
                       Math.abs(res.getSgst() - expSgst) <= delta &&
                       Math.abs(res.getIgst() - expIgst) <= delta &&
                       Math.abs(res.getTotal() - expTotal) <= delta;

        if (pass) {
            System.out.println(String.format("  [PASS] %-55s", testName));
        } else {
            System.out.println(String.format("  [FAIL] %-55s", testName));
            System.out.println(String.format("     Expected: Taxable=%.2f, CGST=%.2f, SGST=%.2f, IGST=%.2f, Total=%.2f",
                    expTaxable, expCgst, expSgst, expIgst, expTotal));
            System.out.println(String.format("     Actual  : Taxable=%.2f, CGST=%.2f, SGST=%.2f, IGST=%.2f, Total=%.2f",
                    res.getTaxableAmount(), res.getCgst(), res.getSgst(), res.getIgst(), res.getTotal()));
        }
        return pass;
    }
}
