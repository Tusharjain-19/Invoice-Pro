package com.invoicepro;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class InvoiceProApplication {

    public static void main(String[] args) {
        SpringApplication.run(InvoiceProApplication.class, args);
        System.out.println("=================================================");
        System.out.println("💎 InvoicePro Java Spring Boot Backend Initialized");
        System.out.println("🚀 REST API running at: http://localhost:8080");
        System.out.println("=================================================");
    }
}

