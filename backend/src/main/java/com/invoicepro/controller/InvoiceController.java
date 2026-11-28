package com.invoicepro.controller;

import com.invoicepro.model.GstCalculationResult;
import com.invoicepro.service.GstCalculatorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/invoices")
@CrossOrigin(origins = "*")
public class InvoiceController {

    private final GstCalculatorService gstCalculatorService;

    @Autowired
    public InvoiceController(GstCalculatorService gstCalculatorService) {
        this.gstCalculatorService = gstCalculatorService;
    }

    @PostMapping("/calculate-gst")
    public ResponseEntity<GstCalculationResult> calculateItemGst(
            @RequestParam double quantity,
            @RequestParam double rate,
            @RequestParam(defaultValue = "0.0") double discount,
            @RequestParam(defaultValue = "amount") String discountType,
            @RequestParam double gstRate,
            @RequestParam(defaultValue = "false") boolean isTaxInclusive,
            @RequestParam(defaultValue = "false") boolean isInterState) {

        GstCalculationResult result = gstCalculatorService.calculateItemGST(
                quantity, rate, discount, discountType, gstRate, isTaxInclusive, isInterState);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        Map<String, Object> status = new HashMap<>();
        status.put("service", "InvoicePro Java Spring Boot Backend");
        status.put("status", "UP");
        status.put("version", "1.0.0");
        status.put("timestamp", System.currentTimeMillis());
        return ResponseEntity.ok(status);
    }
}

