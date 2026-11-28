package com.invoicepro.service;

import com.invoicepro.model.GstCalculationResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.*;

/**
 * JUnit 5 Verification Test Suite for GstCalculatorService.
 * Validates Equivalence Partitioning (EP), Boundary Value Analysis (BVA),
 * and 100% White-Box Basic Path Coverage (V(G) = 4).
 */
public class GstCalculatorServiceTest {

    private GstCalculatorService service;

    @BeforeEach
    void setUp() {
        service = new GstCalculatorService();
    }

    // ==========================================================
    // 1. WHITE-BOX BASIC PATH COVERAGE (V(G) = 4)
    // ==========================================================

    @Test
    @DisplayName("TC-WB-01: Path 1 -> Percentage Discount, Tax-Inclusive, Inter-State (IGST)")
    void testPath1_PercentageDiscount_TaxInclusive_InterState() {
        GstCalculationResult res = service.calculateItemGST(2.0, 590.0, 10.0, "percentage", 18.0, true, true);
        assertEquals(900.00, res.getTaxableAmount(), 0.01);
        assertEquals(0.00, res.getCgst(), 0.01);
        assertEquals(0.00, res.getSgst(), 0.01);
        assertEquals(162.00, res.getIgst(), 0.01);
        assertEquals(1062.00, res.getTotal(), 0.01);
    }

    @Test
    @DisplayName("TC-WB-02: Path 2 -> Flat Amount Discount, Tax-Exclusive, Intra-State (CGST + SGST)")
    void testPath2_FlatDiscount_TaxExclusive_IntraState() {
        GstCalculationResult res = service.calculateItemGST(3.0, 400.0, 100.0, "amount", 12.0, false, false);
        assertEquals(1100.00, res.getTaxableAmount(), 0.01);
        assertEquals(66.00, res.getCgst(), 0.01);
        assertEquals(66.00, res.getSgst(), 0.01);
        assertEquals(0.00, res.getIgst(), 0.01);
        assertEquals(1232.00, res.getTotal(), 0.01);
    }

    @Test
    @DisplayName("TC-WB-03: Path 3 -> Percentage Discount, Tax-Exclusive, Inter-State (IGST)")
    void testPath3_PercentageDiscount_TaxExclusive_InterState() {
        GstCalculationResult res = service.calculateItemGST(1.0, 2000.0, 25.0, "percentage", 5.0, false, true);
        assertEquals(1500.00, res.getTaxableAmount(), 0.01);
        assertEquals(0.00, res.getCgst(), 0.01);
        assertEquals(0.00, res.getSgst(), 0.01);
        assertEquals(75.00, res.getIgst(), 0.01);
        assertEquals(1575.00, res.getTotal(), 0.01);
    }

    @Test
    @DisplayName("TC-WB-04: Path 4 -> Flat Amount Discount, Tax-Inclusive, Intra-State (CGST + SGST)")
    void testPath4_FlatDiscount_TaxInclusive_IntraState() {
        GstCalculationResult res = service.calculateItemGST(1.0, 1416.0, 236.0, "amount", 18.0, true, false);
        assertEquals(1000.00, res.getTaxableAmount(), 0.01);
        assertEquals(90.00, res.getCgst(), 0.01);
        assertEquals(90.00, res.getSgst(), 0.01);
        assertEquals(0.00, res.getIgst(), 0.01);
        assertEquals(1180.00, res.getTotal(), 0.01);
    }

    // ==========================================================
    // 2. BLACK-BOX EQUIVALENCE PARTITIONING (EP)
    // ==========================================================

    @Test
    @DisplayName("TC-EP-01: Standard Intra-State Tax-Exclusive")
    void testEP01_StandardIntraStateExclusive() {
        GstCalculationResult res = service.calculateItemGST(2.0, 500.0, 0.0, "amount", 18.0, false, false);
        assertEquals(1000.00, res.getTaxableAmount(), 0.01);
        assertEquals(90.00, res.getCgst(), 0.01);
        assertEquals(90.00, res.getSgst(), 0.01);
        assertEquals(0.00, res.getIgst(), 0.01);
        assertEquals(1180.00, res.getTotal(), 0.01);
    }

    @Test
    @DisplayName("TC-EP-04: Exempted Zero-Rated Goods (0%)")
    void testEP04_ZeroRatedGoods() {
        GstCalculationResult res = service.calculateItemGST(5.0, 200.0, 0.0, "amount", 0.0, false, false);
        assertEquals(1000.00, res.getTaxableAmount(), 0.01);
        assertEquals(0.00, res.getCgst(), 0.01);
        assertEquals(0.00, res.getSgst(), 0.01);
        assertEquals(0.00, res.getIgst(), 0.01);
        assertEquals(1000.00, res.getTotal(), 0.01);
    }

    @Test
    @DisplayName("TC-EP-05: Highest Luxury GST Slab (28%)")
    void testEP05_Luxury28Percent() {
        GstCalculationResult res = service.calculateItemGST(1.0, 1000.0, 0.0, "amount", 28.0, false, false);
        assertEquals(1000.00, res.getTaxableAmount(), 0.01);
        assertEquals(140.00, res.getCgst(), 0.01);
        assertEquals(140.00, res.getSgst(), 0.01);
        assertEquals(1280.00, res.getTotal(), 0.01);
    }

    @Test
    @DisplayName("TC-EP-06: 100% Full Line Discount")
    void testEP06_FullDiscount() {
        GstCalculationResult res = service.calculateItemGST(1.0, 500.0, 100.0, "percentage", 18.0, false, false);
        assertEquals(0.00, res.getTaxableAmount(), 0.01);
        assertEquals(0.00, res.getTotal(), 0.01);
    }

    @Test
    @DisplayName("TC-EP-07: Excessive Flat Discount Clamping")
    void testEP07_ExcessiveDiscountClamp() {
        GstCalculationResult res = service.calculateItemGST(1.0, 100.0, 250.0, "amount", 18.0, false, false);
        assertEquals(0.00, res.getTaxableAmount(), 0.01);
        assertEquals(0.00, res.getTotal(), 0.01);
    }

    // ==========================================================
    // 3. BLACK-BOX BOUNDARY VALUE ANALYSIS (BVA)
    // ==========================================================

    @Test
    @DisplayName("TC-BVA-01: Minimum Fractional Quantity (0.01)")
    void testBVA01_MinQuantity() {
        GstCalculationResult res = service.calculateItemGST(0.01, 1000.0, 0.0, "amount", 18.0, false, false);
        assertEquals(10.00, res.getTaxableAmount(), 0.01);
        assertEquals(0.90, res.getCgst(), 0.01);
        assertEquals(0.90, res.getSgst(), 0.01);
        assertEquals(11.80, res.getTotal(), 0.01);
    }

    @Test
    @DisplayName("TC-BVA-07: Excess Percentage Discount (>100% Clamp)")
    void testBVA07_ExcessPercentageClamp() {
        GstCalculationResult res = service.calculateItemGST(1.0, 1000.0, 145.0, "percentage", 18.0, false, false);
        assertEquals(0.00, res.getTaxableAmount(), 0.01);
        assertEquals(0.00, res.getTotal(), 0.01);
    }

    @Test
    @DisplayName("TC-BVA-08: Special Low GST Slab (0.25%)")
    void testBVA08_LowGstSlab() {
        GstCalculationResult res = service.calculateItemGST(1.0, 10000.0, 0.0, "amount", 0.25, false, false);
        assertEquals(10000.00, res.getTaxableAmount(), 0.01);
        assertEquals(12.50, res.getCgst(), 0.01);
        assertEquals(12.50, res.getSgst(), 0.01);
        assertEquals(10025.00, res.getTotal(), 0.01);
    }
}

