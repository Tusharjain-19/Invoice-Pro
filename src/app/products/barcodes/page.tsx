'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import Link from 'next/link';
import JsBarcode from 'jsbarcode';
import * as XLSX from 'xlsx';
import { db } from '@/db';
import type { Product } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Barcode,
  Printer,
  ArrowLeft,
  Search,
  CheckSquare,
  Square,
  Plus,
  Minus,
  RotateCcw,
  Boxes,
  Settings2,
  Layers,
  Store,
  Tag,
  CheckCircle2,
  Bluetooth,
  Usb,
  Cpu,
  SlidersHorizontal,
  Package,
  AlertCircle,
  Check,
  RefreshCw,
  FileText,
  PrinterCheck,
  Upload,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { MultiPrinterModal } from '@/components/shared/MultiPrinterModal';
import {
  getSavedPrinterSettings,
  sendRawToPrinter,
  generateTsplBarcodeLabel,
  type MultiPrinterSettings,
} from '@/lib/printerService';

// Helper Barcode SVG component using JsBarcode
function BarcodeSVG({
  value,
  width = 1.3,
  height = 30,
  fontSize = 9,
  displayValue = true,
}: {
  value: string;
  width?: number;
  height?: number;
  fontSize?: number;
  displayValue?: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, value, {
          format: 'CODE128',
          width,
          height,
          displayValue,
          fontSize,
          margin: 2,
          font: 'monospace',
          textMargin: 1,
          lineColor: '#000000',
          background: 'transparent',
        });
      } catch {
        // Fallback or retry
      }
    }
  }, [value, width, height, fontSize, displayValue]);

  return <svg ref={svgRef} className="max-w-full mx-auto" />;
}

type TemplateType = 'a4-24' | 'a4-40' | 'thermal-roll';
type ProductSelectionMode = 'all' | 'specific';

export default function BarcodeStickerGeneratorPage() {
  const rawProducts = useLiveQuery(() => db.products.toArray()) || [];
  const products = useMemo(() => {
    return rawProducts.filter(p => p.isActive !== false && (p.isActive as any) !== 0);
  }, [rawProducts]);
  const settings = useLiveQuery(() => db.settings.toCollection().first());

  // File import ref for uploading products directly from barcode page
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Hardware multi-printer modal state
  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [printerSettings, setPrinterSettings] = useState<MultiPrinterSettings>(getSavedPrinterSettings());
  const [isDirectHardwarePrinting, setIsDirectHardwarePrinting] = useState(false);

  // Refresh printer settings on mount and when modal closes
  useEffect(() => {
    setPrinterSettings(getSavedPrinterSettings());
  }, [printerModalOpen]);

  // Product Selection Mode: "all" products vs "specific" / "any" products
  const [selectionMode, setSelectionMode] = useState<ProductSelectionMode>('all');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [template, setTemplate] = useState<TemplateType>('a4-24');

  // Quantity to print for each product (productId -> quantity)
  const [labelQuantities, setLabelQuantities] = useState<Record<number, number>>({});

  // Global batch copies setting (used for quick bulk setting across all products)
  const [bulkCopiesCount, setBulkCopiesCount] = useState<number>(2);

  // Label display customization options
  const [showStoreName, setShowStoreName] = useState(true);
  const [showProductName, setShowProductName] = useState(true);
  const [showBarcodeText, setShowBarcodeText] = useState(true);
  const [showMrp, setShowMrp] = useState(true);
  const [showPrice, setShowPrice] = useState(true);
  const [showTaxText, setShowTaxText] = useState(true);
  const [customStoreTitle, setCustomStoreTitle] = useState('');

  // Initial populate with default 2 stickers for all products when products load
  useEffect(() => {
    if (products.length > 0 && Object.keys(labelQuantities).length === 0) {
      const initial: Record<number, number> = {};
      products.forEach(p => {
        if (p.id) initial[p.id] = 2;
      });
      setLabelQuantities(initial);
    }
  }, [products]);

  // Handle direct Excel import from barcode page
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const data = XLSX.utils.sheet_to_json(ws) as Record<string, unknown>[];
        if (!data || data.length === 0) {
          toast.error('The selected file has no product rows.');
          return;
        }

        const now = Date.now();
        const findField = (row: Record<string, unknown>, patterns: string[], defaultValue: any) => {
          const keys = Object.keys(row);
          for (const pattern of patterns) {
            const matchedKey = keys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === pattern.toLowerCase().replace(/[^a-z0-9]/g, ''));
            if (matchedKey !== undefined && row[matchedKey] !== null && row[matchedKey] !== '') {
              return row[matchedKey];
            }
          }
          return defaultValue;
        };

        const parseNum = (val: any, defaultVal = 0): number => {
          if (val === undefined || val === null || val === '') return defaultVal;
          if (typeof val === 'number') return val;
          const cleanStr = String(val).replace(/[^\d.-]/g, '');
          const num = parseFloat(cleanStr);
          return isNaN(num) ? defaultVal : num;
        };

        const productsToAdd: Product[] = data.map(item => {
          const rawName = String(findField(item, ['name', 'productname', 'itemname', 'item', 'particulars', 'description'], 'Unnamed'));
          const rawSku = String(findField(item, ['sku', 'barcode', 'code', 'productcode', 'itemcode'], ''));
          const rawCategory = String(findField(item, ['category', 'group', 'type'], 'General'));
          const rawBrand = String(findField(item, ['brand', 'make', 'manufacturer'], 'Unbranded'));
          const rawUnit = String(findField(item, ['unit', 'uom', 'measure'], 'PCS'));
          const rawHsn = String(findField(item, ['hsn', 'hsncode', 'sac', 'hsn/sac', 'saccode'], ''));
          const rawGst = parseNum(findField(item, ['gst', 'gstpercentage', 'tax', 'taxrate', 'gstrate'], 18));
          const rawPurchase = parseNum(findField(item, ['purchaseprice', 'purchase', 'cost', 'costprice'], 0));
          const rawSelling = parseNum(findField(item, ['sellingprice', 'price', 'rate', 'amount', 'mrp', 'salesprice', 'saleprice', 'sellingrate'], 0));
          const rawStock = parseNum(findField(item, ['stock', 'currentstock', 'qty', 'quantity', 'availablestock', 'openingstock'], 0));
          const rawMin = parseNum(findField(item, ['minstock', 'minimumstock', 'alertstock', 'reorderlevel'], 5));
          const rawBatch = String(findField(item, ['batch', 'batchnumber', 'batchno'], ''));

          return {
            name: rawName,
            sku: rawSku || `SKU-${Date.now().toString(36)}${Math.random().toString(36).substring(2, 5)}`,
            category: rawCategory,
            brand: rawBrand,
            unit: rawUnit,
            hsnCode: rawHsn,
            gstPercentage: rawGst,
            purchasePrice: rawPurchase,
            sellingPrice: rawSelling,
            currentStock: rawStock,
            minimumStock: rawMin,
            batchNumber: rawBatch,
            expiryDate: null,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          };
        });

        await db.products.bulkAdd(productsToAdd);
        toast.success(`${productsToAdd.length} products imported successfully!`);
      } catch (err) {
        toast.error('Import failed. Please check the file format.');
      }
    };
    reader.readAsBinaryString(file);
    if (e.target) e.target.value = '';
  };

  // Categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach(p => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  // Filtered products list with comprehensive search (name, SKU, brand, category, HSN)
  const filteredProducts = useMemo(() => {
    const s = search.trim().toLowerCase();
    return products.filter(p => {
      const matchSearch =
        !s ||
        p.name.toLowerCase().includes(s) ||
        (p.sku && p.sku.toLowerCase().includes(s)) ||
        (p.brand && p.brand.toLowerCase().includes(s)) ||
        (p.category && p.category.toLowerCase().includes(s)) ||
        (p.hsnCode && p.hsnCode.toLowerCase().includes(s));
      const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
      const matchStock =
        stockFilter === 'all'
          ? true
          : stockFilter === 'in_stock'
          ? (p.currentStock || 0) > 0
          : (p.currentStock || 0) <= 0;
      return matchSearch && matchCat && matchStock;
    });
  }, [products, search, selectedCategory, stockFilter]);

  // Number of unique products currently selected (qty > 0)
  const selectedProductCount = useMemo(() => {
    return Object.values(labelQuantities).filter(q => q > 0).length;
  }, [labelQuantities]);

  // Total labels queued to print
  const totalLabelsCount = useMemo(() => {
    return Object.values(labelQuantities).reduce((acc, q) => acc + (q > 0 ? q : 0), 0);
  }, [labelQuantities]);

  // Paper / Sheet calculations
  const sheetStats = useMemo(() => {
    if (template === 'a4-24') {
      const sheets = Math.ceil(totalLabelsCount / 24);
      const wasted = sheets * 24 - totalLabelsCount;
      return { sheets, wasted, labelCapacity: 24, type: 'A4 Sheets' };
    } else if (template === 'a4-40') {
      const sheets = Math.ceil(totalLabelsCount / 40);
      const wasted = sheets * 40 - totalLabelsCount;
      return { sheets, wasted, labelCapacity: 40, type: 'A4 Sheets' };
    } else {
      // Thermal continuous roll (approx. 27mm per label with gap)
      const rollMeters = ((totalLabelsCount * 27) / 1000).toFixed(1);
      return { sheets: 1, wasted: 0, rollMeters, type: 'Continuous Roll' };
    }
  }, [totalLabelsCount, template]);

  // Flattened array of label items to render
  const labelItemsToPrint = useMemo(() => {
    const list: Array<{ product: Product; code: string; index: number }> = [];
    let counter = 0;
    products.forEach(p => {
      if (p.id && labelQuantities[p.id] && labelQuantities[p.id] > 0) {
        const qty = labelQuantities[p.id];
        const code = p.sku?.trim() || `PRD${p.id.toString().padStart(6, '0')}`;
        for (let i = 0; i < qty; i++) {
          list.push({ product: p, code, index: counter++ });
        }
      }
    });
    return list;
  }, [products, labelQuantities]);

  // Individual stepper handler
  const updateQuantity = (productId: number, delta: number) => {
    setLabelQuantities(prev => ({
      ...prev,
      [productId]: Math.max(0, (prev[productId] || 0) + delta),
    }));
  };

  // Set quantity directly
  const setDirectQuantity = (productId: number, val: number) => {
    setLabelQuantities(prev => ({
      ...prev,
      [productId]: Math.max(0, val),
    }));
  };

  // Bulk actions
  const applyAllQuantities = (qty: number) => {
    const updated: Record<number, number> = {};
    const targetProducts = selectionMode === 'all' ? products : filteredProducts;
    targetProducts.forEach(p => {
      if (p.id) updated[p.id] = qty;
    });
    setLabelQuantities(prev => ({ ...prev, ...updated }));
    toast.success(`Set ${qty} prints for ${targetProducts.length} products`);
  };

  const applyQuantitiesToStock = () => {
    const updated: Record<number, number> = {};
    const targetProducts = selectionMode === 'all' ? products : filteredProducts;
    targetProducts.forEach(p => {
      if (p.id) updated[p.id] = Math.max(1, p.currentStock || 1);
    });
    setLabelQuantities(prev => ({ ...prev, ...updated }));
    toast.success(`Matched print quantities to current inventory stock for ${targetProducts.length} products`);
  };

  const clearAllQuantities = () => {
    setLabelQuantities({});
    toast.info('Cleared all queued barcode stickers');
  };

  const selectAllFiltered = () => {
    const updated: Record<number, number> = {};
    filteredProducts.forEach(p => {
      if (p.id) updated[p.id] = bulkCopiesCount || 1;
    });
    setLabelQuantities(prev => ({ ...prev, ...updated }));
    toast.success(`Selected ${filteredProducts.length} filtered products (${bulkCopiesCount} prints each)`);
  };

  const deselectAllFiltered = () => {
    const updated: Record<number, number> = {};
    filteredProducts.forEach(p => {
      if (p.id) updated[p.id] = 0;
    });
    setLabelQuantities(prev => ({ ...prev, ...updated }));
    toast.info(`Deselected ${filteredProducts.length} products`);
  };

  const effectiveStoreName = customStoreTitle.trim() || settings?.companyName || 'RETAIL ELECTRONICS STORE';

  // Direct Hardware Print via TSPL / ESC-POS
  const handleDirectHardwarePrint = async () => {
    if (labelItemsToPrint.length === 0) {
      toast.error('No labels selected to print. Add quantity for at least one product.');
      return;
    }

    const saved = getSavedPrinterSettings();
    const isDirect = saved.barcodePrinter.isConnected && saved.barcodePrinter.connectionType !== 'system';

    if (!isDirect) {
      // Prompt user to either connect hardware or use standard browser print
      toast.info('No direct USB/Bluetooth hardware printer paired. Opening standard print dialog...');
      window.print();
      return;
    }

    setIsDirectHardwarePrinting(true);
    const toastId = toast.loading(`Sending ${totalLabelsCount} labels to ${saved.barcodePrinter.name}...`);

    try {
      // Group by product to send optimized batch TSPL commands
      const productMap: Map<number, { product: Product; qty: number }> = new Map();
      products.forEach(p => {
        if (p.id && labelQuantities[p.id] && labelQuantities[p.id] > 0) {
          productMap.set(p.id, { product: p, qty: labelQuantities[p.id] });
        }
      });

      let sentCount = 0;
      for (const [, item] of productMap) {
        const p = item.product;
        const code = p.sku?.trim() || `PRD${p.id?.toString().padStart(6, '0')}`;
        const hasMrp = p.purchasePrice && p.purchasePrice > p.sellingPrice;
        const mrpValue = hasMrp ? p.purchasePrice : Math.round(p.sellingPrice * 1.15);

        const tsplBytes = generateTsplBarcodeLabel({
          storeName: effectiveStoreName,
          productName: p.name,
          sku: code,
          price: p.sellingPrice,
          mrp: mrpValue,
          copies: item.qty,
          widthMm: 50,
          heightMm: 25,
        });

        const res = await sendRawToPrinter('barcode', tsplBytes);
        if (!res.success) {
          throw new Error(res.error || 'Failed writing to printer stream');
        }
        sentCount += item.qty;
      }

      toast.dismiss(toastId);
      toast.success(`Successfully sent ${sentCount} barcode labels directly to ${saved.barcodePrinter.name}!`);
    } catch (err: any) {
      toast.dismiss(toastId);
      toast.error(`Hardware printing error: ${err.message}. Falling back to system print.`);
      window.print();
    } finally {
      setIsDirectHardwarePrinting(false);
    }
  };

  // Main Print Action
  const handlePrint = () => {
    if (labelItemsToPrint.length === 0) {
      toast.error('No labels selected to print. Add quantity for at least one item.');
      return;
    }

    const saved = getSavedPrinterSettings();
    // The hardware command stream is for the configured 50 x 25 mm roll only.
    // An A4 sticker-sheet selection must go through the browser/system driver,
    // even when a thermal printer is paired.
    if (template === 'thermal-roll' && saved.barcodePrinter.isConnected && saved.barcodePrinter.connectionType !== 'system') {
      handleDirectHardwarePrint();
    } else {
      window.print();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Print Styles for zero-waste exact sticker dimensions */}
      <style jsx global>{`
        @media print {
          /* Hide non-printable UI */
          body * {
            visibility: hidden;
          }
          #barcode-print-canvas,
          #barcode-print-canvas * {
            visibility: visible;
          }
          #barcode-print-canvas {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
            background: white !important;
            color: black !important;
          }

          /* Template Specific Page Settings */
          ${template === 'a4-24'
            ? `
            @page {
              size: A4 portrait;
              margin: 8mm 6mm;
            }
            .sticker-sheet-grid {
              display: grid !important;
              grid-template-columns: repeat(3, 70mm) !important;
              grid-auto-rows: 37mm !important;
              gap: 2mm !important;
              page-break-after: always;
            }
            .sticker-label-card {
              width: 70mm !important;
              height: 37mm !important;
              padding: 2mm !important;
              box-sizing: border-box !important;
              page-break-inside: avoid !important;
              border: 0.5px dashed #cccccc !important;
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
              overflow: hidden !important;
            }
          `
            : ''}

          ${template === 'a4-40'
            ? `
            @page {
              size: A4 portrait;
              margin: 7mm 5mm;
            }
            .sticker-sheet-grid {
              display: grid !important;
              grid-template-columns: repeat(4, 48.5mm) !important;
              grid-auto-rows: 25.4mm !important;
              gap: 1.5mm !important;
              page-break-after: always;
            }
            .sticker-label-card {
              width: 48.5mm !important;
              height: 25.4mm !important;
              padding: 1.5mm !important;
              box-sizing: border-box !important;
              page-break-inside: avoid !important;
              border: 0.5px dashed #cccccc !important;
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
              overflow: hidden !important;
            }
          `
            : ''}

          ${template === 'thermal-roll'
            ? `
            @page {
              size: 50mm 25mm;
              margin: 0mm;
            }
            .sticker-sheet-grid {
              display: block !important;
            }
            .sticker-label-card {
              width: 50mm !important;
              height: 25mm !important;
              padding: 1.5mm !important;
              box-sizing: border-box !important;
              page-break-after: always !important;
              page-break-inside: avoid !important;
              border: none !important;
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
              overflow: hidden !important;
            }
          `
            : ''}
        }
      `}</style>

      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Link href="/products">
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Barcode & Price Sticker Generator
              </h1>
              <Badge variant="outline" className="border-border text-foreground font-mono text-xs font-semibold">
                Code128 Ready
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Print batch barcode labels with multi-printer routing (USB, Bluetooth, and System Print)
            </p>
          </div>
        </div>

        {/* Action Controls & Hardware Status */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Import Excel Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-3.5 rounded-xl border-border/80 gap-2 font-semibold hover:bg-muted"
          >
            <Upload className="h-4 w-4 text-primary" />
            <span className="text-xs">Import Excel</span>
          </Button>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".xlsx,.xls,.csv"
            onChange={handleImport}
          />

          {/* Hardware Multi-Printer Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPrinterModalOpen(true)}
            className="h-10 px-3.5 rounded-xl border-border/80 gap-2 font-semibold hover:bg-muted"
          >
            <PrinterCheck className="h-4 w-4 text-primary" />
            <div className="flex flex-col items-start text-left leading-none">
              <span className="text-[11px] font-bold">Printer Setup</span>
              <span className="text-[9px] text-muted-foreground font-mono">
                {printerSettings.barcodePrinter.isConnected
                  ? `Hardware: ${printerSettings.barcodePrinter.connectionType.toUpperCase()}`
                  : 'System Print'}
              </span>
            </div>
            {printerSettings.barcodePrinter.isConnected ? (
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse ml-1" />
            ) : (
              <span className="h-2 w-2 rounded-full bg-muted-foreground/50 ml-1" />
            )}
          </Button>

          {/* Print Button */}
          <Button
            onClick={handlePrint}
            disabled={isDirectHardwarePrinting}
            className="gap-2 font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md rounded-xl h-10 px-5"
          >
            <Printer className="h-4 w-4" />
            <span>
              {isDirectHardwarePrinting ? 'Printing...' : `Print ${totalLabelsCount} Stickers`}
            </span>
          </Button>
        </div>
      </div>

      {/* Main 2-Column Work Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (5 Cols): Product Selection Section ("All Products" vs "Any Product") */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="rounded-2xl border-border/80 shadow-sm overflow-hidden bg-card">
            {/* Header: Mode Switcher Tabs */}
            <CardHeader className="p-4 border-b bg-muted/20 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                    <Tag className="h-4 w-4 text-primary" /> Product Selection Section
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Choose between All Products or Specific item selection
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="font-mono text-xs font-bold">
                  {totalLabelsCount} queued
                </Badge>
              </div>

              {/* Segmented Control: "All Products" vs "Specific / Any Product" */}
              <div className="grid grid-cols-2 p-1 bg-muted/60 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setSelectionMode('all')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
                    selectionMode === 'all'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Package className="h-3.5 w-3.5" />
                  <span>All Products ({products.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectionMode('specific')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
                    selectionMode === 'specific'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                  <span>Any Product ({selectedProductCount})</span>
                </button>
              </div>

              {/* Number of Prints Controls Panel */}
              <div className="bg-background/80 rounded-xl p-3 border border-border/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-primary" /> Number of Prints
                  </span>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    {selectedProductCount} items selected
                  </span>
                </div>

                {/* Copies Input & Quick Presets */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 flex-1">
                    <Label className="text-[11px] text-muted-foreground whitespace-nowrap">Prints/item:</Label>
                    <Input
                      type="number"
                      min="1"
                      max="500"
                      value={bulkCopiesCount}
                      onChange={e => {
                        const val = Math.max(1, parseInt(e.target.value) || 1);
                        setBulkCopiesCount(val);
                      }}
                      className="h-8 w-16 text-center text-xs font-bold font-mono"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => applyAllQuantities(bulkCopiesCount)}
                      className="h-8 text-xs font-semibold px-2.5"
                    >
                      Apply
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => applyAllQuantities(1)}
                      className="h-8 text-[11px] px-2 font-medium"
                    >
                      1
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => applyAllQuantities(2)}
                      className="h-8 text-[11px] px-2 font-medium"
                    >
                      2
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => applyAllQuantities(5)}
                      className="h-8 text-[11px] px-2 font-medium"
                    >
                      5
                    </Button>
                  </div>
                </div>

                {/* Stock match & Reset actions */}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40 text-xs">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={applyQuantitiesToStock}
                    className="h-7 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 gap-1.5"
                  >
                    <Boxes className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Match Inventory Stock</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearAllQuantities}
                    className="h-7 text-[11px] font-medium text-muted-foreground hover:text-destructive"
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              {/* Search & Category Filter Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search name, brand (Vivo), SKU, HSN..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="h-8 pl-8 pr-7 text-xs bg-background"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="h-8 text-xs bg-background">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map(c => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Secondary Filter: Stock Status & Quick Select for "Specific" mode */}
              {selectionMode === 'specific' && (
                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={selectAllFiltered}
                      className="h-6 text-[10px] px-2"
                    >
                      Select All Filtered
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={deselectAllFiltered}
                      className="h-6 text-[10px] px-2 text-muted-foreground"
                    >
                      Deselect
                    </Button>
                  </div>

                  <Select
                    value={stockFilter}
                    onValueChange={(val: any) => setStockFilter(val)}
                  >
                    <SelectTrigger className="h-6 w-28 text-[10px] bg-background">
                      <SelectValue placeholder="Stock" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Stock</SelectItem>
                      <SelectItem value="in_stock">In Stock (&gt;0)</SelectItem>
                      <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardHeader>

            {/* Product List Content */}
            <CardContent className="p-0 max-h-[500px] overflow-y-auto divide-y divide-border/60">
              {products.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <Package className="h-10 w-10 text-muted-foreground/40 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-foreground">No Products Found in Catalog</p>
                    <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                      Your database currently has no products. Import products via Excel or add them in the Product section.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-8 text-xs font-semibold gap-1.5"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Products Excel (.xlsx)</span>
                    </Button>
                    <Link href="/products">
                      <Button variant="outline" size="sm" className="h-8 text-xs">
                        Open Products Master
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Search className="h-8 w-8 text-muted-foreground/40 mx-auto" />
                  <p className="text-xs font-bold text-foreground">
                    No products matching &quot;{search}&quot;
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Try searching by another brand, product title, SKU, or reset your filters.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch('');
                      setSelectedCategory('all');
                      setStockFilter('all');
                    }}
                    className="h-7 text-xs font-medium"
                  >
                    Reset Search &amp; Filters
                  </Button>
                </div>
              ) : (
                filteredProducts.map(p => {
                  const qty = (p.id && labelQuantities[p.id]) || 0;
                  const isSelected = qty > 0;

                  return (
                    <div
                      key={p.id}
                      className={`p-3 flex items-center justify-between gap-3 transition-colors ${
                        isSelected ? 'bg-primary/5' : 'hover:bg-muted/40'
                      }`}
                    >
                      {/* Left: Product Info & Quick Toggle */}
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        {/* Checkbox for selective mode */}
                        {selectionMode === 'specific' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (p.id) {
                                setDirectQuantity(p.id, isSelected ? 0 : bulkCopiesCount || 1);
                              }
                            }}
                            className="mt-0.5 text-muted-foreground hover:text-foreground shrink-0"
                          >
                            {isSelected ? (
                              <CheckSquare className="h-4 w-4 text-primary" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </button>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-xs text-foreground truncate">{p.name}</p>
                            {isSelected && (
                              <Badge className="h-4 px-1.5 text-[9px] font-mono bg-primary text-primary-foreground font-bold">
                                {qty}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-mono mt-0.5 flex-wrap">
                            {p.brand && (
                              <span className="font-bold text-primary bg-primary/10 px-1 py-0.5 rounded text-[10px]">
                                {p.brand}
                              </span>
                            )}
                            <span>SKU: {p.sku || `PRD${p.id}`}</span>
                            <span>•</span>
                            <span className="font-bold text-foreground">{formatCurrency(p.sellingPrice)}</span>
                            <span>•</span>
                            <span
                              className={
                                (p.currentStock || 0) <= 0
                                  ? 'text-destructive font-semibold'
                                  : 'text-muted-foreground'
                              }
                            >
                              Stock: {p.currentStock ?? 0}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Quantity Stepper */}
                      <div className="flex items-center gap-1 shrink-0 bg-background border rounded-lg p-0.5 shadow-2xs">
                        <button
                          type="button"
                          onClick={() => p.id && updateQuantity(p.id, -1)}
                          disabled={qty <= 0}
                          className="h-6 w-6 flex items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30"
                          title="Decrease prints"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={qty}
                          onChange={e => {
                            const val = Math.max(0, parseInt(e.target.value) || 0);
                            if (p.id) setDirectQuantity(p.id, val);
                          }}
                          className="w-10 text-center font-bold font-mono text-xs bg-transparent border-none outline-none text-foreground"
                        />
                        <button
                          type="button"
                          onClick={() => p.id && updateQuantity(p.id, 1)}
                          className="h-6 w-6 flex items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                          title="Increase prints"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (7 Cols): Sticker Layout, Settings & Live Sheet Preview */}
        <div className="lg:col-span-7 space-y-4">
          {/* Controls Bar */}
          <Card className="rounded-2xl border-border/80 shadow-sm bg-card">
            <CardHeader className="p-4 pb-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Settings2 className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm font-bold text-foreground">
                    Format & Label Customization
                  </CardTitle>
                </div>

                {/* Template Selector */}
                <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl">
                  <Button
                    type="button"
                    size="sm"
                    variant={template === 'a4-24' ? 'default' : 'ghost'}
                    onClick={() => setTemplate('a4-24')}
                    className="h-7 text-xs font-bold rounded-lg"
                  >
                    A4 24-Up (3×8)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={template === 'a4-40' ? 'default' : 'ghost'}
                    onClick={() => setTemplate('a4-40')}
                    className="h-7 text-xs font-bold rounded-lg"
                  >
                    A4 40-Up (4×10)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={template === 'thermal-roll' ? 'default' : 'ghost'}
                    onClick={() => setTemplate('thermal-roll')}
                    className="h-7 text-xs font-bold rounded-lg"
                  >
                    Thermal 50×25mm
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 pt-2 space-y-3">
              {/* Optional Store Name Override */}
              <div className="flex items-center gap-3 pt-1">
                <div className="flex-1">
                  <Label className="text-xs font-medium text-muted-foreground">Header Store Name</Label>
                  <Input
                    placeholder={settings?.companyName || 'Store Name'}
                    value={customStoreTitle}
                    onChange={e => setCustomStoreTitle(e.target.value)}
                    className="h-8 text-xs mt-1"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 border-t text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={showStoreName} onCheckedChange={setShowStoreName} />
                  <span>Show Store Name</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={showProductName} onCheckedChange={setShowProductName} />
                  <span>Show Product Name</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={showBarcodeText} onCheckedChange={setShowBarcodeText} />
                  <span>Show Barcode Code</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={showPrice} onCheckedChange={setShowPrice} />
                  <span>Show Selling Price</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={showMrp} onCheckedChange={setShowMrp} />
                  <span>Show MRP Cross</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={showTaxText} onCheckedChange={setShowTaxText} />
                  <span>"Incl. all taxes"</span>
                </label>
              </div>

              {/* Sheet & Paper Usage Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-muted/40 border text-xs">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-foreground">Print Capacity:</span>
                  <span className="font-mono text-muted-foreground">
                    {totalLabelsCount} stickers queued
                  </span>
                </div>
                <div className="flex items-center gap-3 text-muted-foreground font-mono text-[11px]">
                  {template === 'thermal-roll' ? (
                    <span>Est. Roll Length: ~{sheetStats.rollMeters}m</span>
                  ) : (
                    <>
                      <span>
                        Sheets Needed: <strong>{sheetStats.sheets}</strong> ({sheetStats.type})
                      </span>
                      {sheetStats.wasted > 0 && (
                        <span className="text-amber-600 dark:text-amber-400">
                          ({sheetStats.wasted} blank slots on last sheet)
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Interactive Live Print Sheet Preview */}
          <Card className="rounded-2xl border-border/80 shadow-sm overflow-hidden bg-muted/20">
            <CardHeader className="p-3 border-b bg-card flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" />
                <span className="text-xs font-bold text-foreground">
                  Live Preview: {template === 'a4-24' ? 'A4 24-Up (70×37mm)' : template === 'a4-40' ? 'A4 40-Up (48.5×25.4mm)' : 'Thermal Roll (50×25mm)'}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Displaying {labelItemsToPrint.length} labels
              </span>
            </CardHeader>

            <CardContent className="p-4 max-h-[640px] overflow-y-auto">
              {labelItemsToPrint.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground">
                  <Barcode className="h-12 w-12 mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-bold text-foreground">No Labels Selected</p>
                  <p className="text-xs mt-1">
                    Select products or increase print quantities on the left panel to preview printable stickers.
                  </p>
                </div>
              ) : (
                <div id="barcode-print-canvas" className="bg-white text-black p-4 rounded-xl shadow-md border mx-auto">
                  <div
                    className={
                      template === 'a4-24'
                        ? 'sticker-sheet-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3'
                        : template === 'a4-40'
                        ? 'sticker-sheet-grid grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2'
                        : 'sticker-sheet-grid space-y-3'
                    }
                  >
                    {labelItemsToPrint.map((item, idx) => {
                      const p = item.product;
                      const hasMrp = p.purchasePrice && p.purchasePrice > p.sellingPrice;
                      const mrpValue = hasMrp ? p.purchasePrice : Math.round(p.sellingPrice * 1.15);

                      return (
                        <div
                          key={idx}
                          className="sticker-label-card bg-white text-black border border-dashed border-gray-300 rounded-lg p-2 flex flex-col items-center justify-between text-center select-none overflow-hidden"
                          style={{
                            minHeight: template === 'a4-24' ? '140px' : template === 'a4-40' ? '105px' : '100px',
                          }}
                        >
                          {/* Store Name */}
                          {showStoreName && (
                            <div className="w-full text-[9px] font-bold uppercase tracking-wider text-gray-700 truncate border-b border-gray-200 pb-0.5">
                              {effectiveStoreName}
                            </div>
                          )}

                          {/* Product Name */}
                          {showProductName && (
                            <div className="w-full text-[11px] font-black leading-tight text-gray-900 line-clamp-1 mt-0.5 px-0.5">
                              {p.name}
                            </div>
                          )}

                          {/* Barcode Vector Graphic */}
                          <div className="my-0.5 w-full flex items-center justify-center overflow-hidden">
                            <BarcodeSVG
                              value={item.code}
                              width={template === 'a4-40' ? 1.0 : 1.25}
                              height={template === 'a4-40' ? 22 : 28}
                              fontSize={showBarcodeText ? 9 : 0}
                              displayValue={showBarcodeText}
                            />
                          </div>

                          {/* Price & MRP Block */}
                          <div className="w-full flex items-center justify-center gap-2 pt-0.5 border-t border-gray-200">
                            {showMrp && (
                              <span className="text-[10px] text-gray-500 line-through">
                                MRP ₹{mrpValue}
                              </span>
                            )}
                            {showPrice && (
                              <span className="text-xs font-black text-black">
                                ₹{p.sellingPrice.toFixed(2)}
                              </span>
                            )}
                          </div>

                          {/* Tax Note */}
                          {showTaxText && (
                            <div className="text-[7.5px] text-gray-500 leading-none">
                              (Incl. of all taxes)
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Hardware Multi-Printer Setup Modal */}
      <MultiPrinterModal
        open={printerModalOpen}
        onOpenChange={setPrinterModalOpen}
        defaultRole="barcode"
        storeName={effectiveStoreName}
        onSettingsChanged={fresh => setPrinterSettings(fresh)}
      />
    </div>
  );
}
