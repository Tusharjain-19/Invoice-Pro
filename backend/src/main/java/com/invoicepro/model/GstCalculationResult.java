package com.invoicepro.model;

public class GstCalculationResult {
    private double taxableAmount;
    private double cgst;
    private double sgst;
    private double igst;
    private double total;

    public GstCalculationResult() {}

    public GstCalculationResult(double taxableAmount, double cgst, double sgst, double igst, double total) {
        this.taxableAmount = taxableAmount;
        this.cgst = cgst;
        this.sgst = sgst;
        this.igst = igst;
        this.total = total;
    }

    public double getTaxableAmount() { return taxableAmount; }
    public void setTaxableAmount(double taxableAmount) { this.taxableAmount = taxableAmount; }

    public double getCgst() { return cgst; }
    public void setCgst(double cgst) { this.cgst = cgst; }

    public double getSgst() { return sgst; }
    public void setSgst(double sgst) { this.sgst = sgst; }

    public double getIgst() { return igst; }
    public void setIgst(double igst) { this.igst = igst; }

    public double getTotal() { return total; }
    public void setTotal(double total) { this.total = total; }

    @Override
    public String toString() {
        return "GstCalculationResult{" +
                "taxableAmount=" + taxableAmount +
                ", cgst=" + cgst +
                ", sgst=" + sgst +
                ", igst=" + igst +
                ", total=" + total +
                '}';
    }
}

