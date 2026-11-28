'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Printer,
  Bluetooth,
  Usb,
  Cpu,
  Layers,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Play,
  RotateCcw,
  Info,
  ScanLine,
  Volume2,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  checkPrinterCapabilities,
  getSavedPrinterSettings,
  savePrinterSettings,
  connectBluetoothPrinter,
  connectUsbPrinter,
  connectSerialPrinter,
  connectSerialBarcodeScanner,
  disconnectHardwarePrinter,
  sendBarcodeTestPrint,
  sendInvoiceTestPrint,
  playScannerBeep,
  type MultiPrinterSettings,
  type ConnectionType,
  type PrinterRole,
} from '@/lib/printerService';
import type { DesktopSystemPrinter } from '@/types/desktop';

interface MultiPrinterModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultRole?: PrinterRole;
  storeName?: string;
  onSettingsChanged?: (settings: MultiPrinterSettings) => void;
}

export function MultiPrinterModal({
  open,
  onOpenChange,
  defaultRole = 'barcode',
  storeName = 'INVOICE PRO STORE',
  onSettingsChanged,
}: MultiPrinterModalProps) {
  const [activeTab, setActiveTab] = useState<string>(defaultRole);
  const [settings, setSettings] = useState<MultiPrinterSettings>(getSavedPrinterSettings());
  const [capabilities, setCapabilities] = useState(checkPrinterCapabilities());
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [systemPrinters, setSystemPrinters] = useState<DesktopSystemPrinter[]>([]);
  const [scannerTestValue, setScannerTestValue] = useState<string>('');
  const [lastScannedPreview, setLastScannedPreview] = useState<string>('');

  const loadSystemPrinters = async () => {
    if (typeof window !== 'undefined' && window.invoiceProDesktop?.isDesktop) {
      try {
        const list = await window.invoiceProDesktop.getSystemPrinters();
        setSystemPrinters(list);
      } catch {
        setSystemPrinters([]);
      }
    }
  };

  useEffect(() => {
    if (open) {
      setSettings(getSavedPrinterSettings());
      setCapabilities(checkPrinterCapabilities());
      setActiveTab(defaultRole);
      loadSystemPrinters();
    }
  }, [open, defaultRole]);

  const updateSetting = (updater: (prev: MultiPrinterSettings) => MultiPrinterSettings) => {
    setSettings(prev => {
      const updated = updater(prev);
      savePrinterSettings(updated);
      if (onSettingsChanged) onSettingsChanged(updated);
      return updated;
    });
  };

  // Connect handler
  const handleConnect = async (role: PrinterRole) => {
    const config = role === 'barcode' ? settings.barcodePrinter : settings.invoicePrinter;
    setIsConnecting(true);

    try {
      if (config.connectionType === 'bluetooth') {
        const res = await connectBluetoothPrinter(role);
        if (res.success) {
          toast.success(`Connected to Bluetooth printer: ${res.deviceName}`);
          const fresh = getSavedPrinterSettings();
          setSettings(fresh);
          if (onSettingsChanged) onSettingsChanged(fresh);
        } else {
          toast.error(res.error || 'Failed to pair Bluetooth printer');
        }
      } else if (config.connectionType === 'usb') {
        const res = await connectUsbPrinter(role);
        if (res.success) {
          toast.success(`Connected to USB printer: ${res.deviceName}`);
          const fresh = getSavedPrinterSettings();
          setSettings(fresh);
          if (onSettingsChanged) onSettingsChanged(fresh);
        } else {
          toast.error(res.error || 'Failed to connect USB printer');
        }
      } else if (config.connectionType === 'serial') {
        const res = await connectSerialPrinter(role, config.baudRate || 9600);
        if (res.success) {
          toast.success(`Connected to COM Port: ${res.deviceName}`);
          const fresh = getSavedPrinterSettings();
          setSettings(fresh);
          if (onSettingsChanged) onSettingsChanged(fresh);
        } else {
          toast.error(res.error || 'Failed to open COM port');
        }
      } else {
        toast.info('System Print Dialog is selected. No hardware pairing required.');
      }
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect handler
  const handleDisconnect = async (role: PrinterRole) => {
    await disconnectHardwarePrinter(role);
    const fresh = getSavedPrinterSettings();
    setSettings(fresh);
    if (onSettingsChanged) onSettingsChanged(fresh);
    toast.info(`Disconnected ${role === 'barcode' ? 'Barcode' : 'Invoice'} printer`);
  };

  // Test Print handler
  const handleTestPrint = async (role: PrinterRole) => {
    setIsTesting(true);
    try {
      if (role === 'barcode') {
        const res = await sendBarcodeTestPrint(storeName);
        if (res.success) {
          toast.success(res.message);
        } else {
          toast.warning(res.message);
        }
      } else {
        const res = await sendInvoiceTestPrint(storeName);
        if (res.success) {
          toast.success(res.message);
        } else {
          toast.warning(res.message);
        }
      }
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-0 gap-0 border-border/80">
        <DialogHeader className="p-6 pb-4 border-b bg-muted/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                <Printer className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold">Hardware Printer Manager</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Route printing to dedicated Barcode Label and Normal Invoice receipt printers
                </DialogDescription>
              </div>
            </div>
            {/* Quick Status Pill */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-muted-foreground">Multi-Printer Engine</span>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid grid-cols-4 w-full bg-muted/60 p-1 rounded-xl">
              <TabsTrigger value="barcode" className="gap-1.5 text-xs font-semibold rounded-lg">
                <Layers className="h-3.5 w-3.5" />
                <span>Barcode Printer</span>
                {settings.barcodePrinter.isConnected && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                )}
              </TabsTrigger>
              <TabsTrigger value="invoice" className="gap-1.5 text-xs font-semibold rounded-lg">
                <Printer className="h-3.5 w-3.5" />
                <span>Invoice Printer</span>
                {settings.invoicePrinter.isConnected && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                )}
              </TabsTrigger>
              <TabsTrigger value="scanner" className="gap-1.5 text-xs font-semibold rounded-lg">
                <ScanLine className="h-3.5 w-3.5" />
                <span>Barcode Scanner</span>
                {settings.barcodeScanner.enabled && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                )}
              </TabsTrigger>
              <TabsTrigger value="diagnostics" className="gap-1.5 text-xs font-semibold rounded-lg">
                <Cpu className="h-3.5 w-3.5" />
                <span>Diagnostics</span>
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: BARCODE PRINTER */}
            <TabsContent value="barcode" className="space-y-4 pt-1">
              <div className="rounded-xl border border-border/80 p-4 space-y-4 bg-card">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm flex items-center gap-2">
                      <span> Barcode & Price Tag Printer</span>
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Dedicated to printing continuous sticker rolls and A4 barcode sheets
                    </p>
                  </div>
                  <Badge
                    variant={settings.barcodePrinter.isConnected ? 'default' : 'secondary'}
                    className={
                      settings.barcodePrinter.isConnected
                        ? 'bg-emerald-600 hover:bg-emerald-600 text-white gap-1 text-[11px]'
                        : 'text-muted-foreground gap-1 text-[11px]'
                    }
                  >
                    {settings.barcodePrinter.isConnected ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Connected
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-3 w-3" /> Standby (System Print)
                      </>
                    )}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Connection Method</Label>
                    <Select
                      value={settings.barcodePrinter.connectionType}
                      onValueChange={(val: ConnectionType) =>
                        updateSetting(prev => ({
                          ...prev,
                          barcodePrinter: { ...prev.barcodePrinter, connectionType: val },
                        }))
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="system">
                          <span className="flex items-center gap-2">
                            <Printer className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>System Print Dialog (Default)</span>
                          </span>
                        </SelectItem>
                        <SelectItem value="bluetooth" disabled={!capabilities.bluetooth}>
                          <span className="flex items-center gap-2">
                            <Bluetooth className="h-3.5 w-3.5 text-blue-500" />
                            <span>Bluetooth Wireless ({capabilities.bluetooth ? 'Ready' : 'Unsupported'})</span>
                          </span>
                        </SelectItem>
                        <SelectItem value="usb" disabled={!capabilities.usb}>
                          <span className="flex items-center gap-2">
                            <Usb className="h-3.5 w-3.5 text-emerald-500" />
                            <span>WebUSB Direct Cable ({capabilities.usb ? 'Ready' : 'Unsupported'})</span>
                          </span>
                        </SelectItem>
                        <SelectItem value="serial" disabled={!capabilities.serial}>
                          <span className="flex items-center gap-2">
                            <Cpu className="h-3.5 w-3.5 text-amber-500" />
                            <span>Web Serial / COM Port ({capabilities.serial ? 'Ready' : 'Unsupported'})</span>
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Default Label Media</Label>
                    <Select
                      value={settings.barcodePrinter.paperSize}
                      onValueChange={val =>
                        updateSetting(prev => ({
                          ...prev,
                          barcodePrinter: { ...prev.barcodePrinter, paperSize: val },
                        }))
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="50x25">Thermal 50×25mm Roll (Standard)</SelectItem>
                        <SelectItem value="a4-24">A4 Sheet - 24 Stickers (70×37mm)</SelectItem>
                        <SelectItem value="a4-40">A4 Sheet - 40 Stickers (48.5×25.4mm)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {systemPrinters.length > 0 && settings.barcodePrinter.connectionType === 'system' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium">Windows Installed Printer</Label>
                        <button type="button" onClick={loadSystemPrinters} className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
                          <RefreshCw className="h-2.5 w-2.5" /> Refresh
                        </button>
                      </div>
                      <Select
                        value={settings.barcodePrinter.systemPrinterName || '__default__'}
                        onValueChange={val =>
                          updateSetting(prev => ({
                            ...prev,
                            barcodePrinter: {
                              ...prev.barcodePrinter,
                              systemPrinterName: val === '__default__' ? '' : val,
                              name: val === '__default__' ? 'Default Barcode Label Printer' : val,
                            },
                          }))
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="System Default Printer" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__default__">System Default / Ask Every Time</SelectItem>
                          {systemPrinters.map(sp => (
                            <SelectItem key={sp.name} value={sp.name}>
                              {sp.displayName}{sp.isDefault ? ' (Default)' : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-end pb-1.5">
                      <label className="flex items-center gap-2 cursor-pointer text-xs">
                        <Switch
                          checked={Boolean(settings.barcodePrinter.silentPrint)}
                          onCheckedChange={checked =>
                            updateSetting(prev => ({
                              ...prev,
                              barcodePrinter: { ...prev.barcodePrinter, silentPrint: checked },
                            }))
                          }
                        />
                        <span>Direct Silent Print (Skip Windows Dialog)</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* Device Name Banner */}
                <div className="bg-muted/30 rounded-xl p-3 border flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] text-muted-foreground block font-medium">
                      Configured Hardware Device:
                    </span>
                    <span className="text-xs font-mono font-bold text-foreground truncate block">
                      {settings.barcodePrinter.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {settings.barcodePrinter.connectionType !== 'system' && (
                      <>
                        {settings.barcodePrinter.isConnected ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDisconnect('barcode')}
                            className="h-8 text-xs text-destructive hover:bg-destructive/10"
                          >
                            Disconnect
                          </Button>
                        ) : (
                          <Button
                            variant="default"
                            size="sm"
                            disabled={isConnecting}
                            onClick={() => handleConnect('barcode')}
                            className="h-8 text-xs font-semibold"
                          >
                            {isConnecting ? 'Searching...' : 'Pair & Connect'}
                          </Button>
                        )}
                      </>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isTesting}
                      onClick={() => handleTestPrint('barcode')}
                      className="h-8 text-xs gap-1.5"
                    >
                      <Play className="h-3 w-3 text-primary" />
                      <span>{isTesting ? 'Sending...' : 'Test Print'}</span>
                    </Button>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[11px] text-muted-foreground bg-primary/5 p-2.5 rounded-lg border border-primary/20">
                  <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    When connected via Bluetooth or USB, stickers print with native high-speed TSPL commands with zero alignment drift. If disconnected, InvoicePro automatically opens the precision browser print dialog.
                  </span>
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: INVOICE / RECEIPT PRINTER */}
            <TabsContent value="invoice" className="space-y-4 pt-1">
              <div className="rounded-xl border border-border/80 p-4 space-y-4 bg-card">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm flex items-center gap-2">
                      <span> Customer Receipt & Invoice Printer</span>
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Dedicated to printing retail thermal receipts (58mm/80mm) or A4 GST Tax Invoices
                    </p>
                  </div>
                  <Badge
                    variant={settings.invoicePrinter.isConnected ? 'default' : 'secondary'}
                    className={
                      settings.invoicePrinter.isConnected
                        ? 'bg-emerald-600 hover:bg-emerald-600 text-white gap-1 text-[11px]'
                        : 'text-muted-foreground gap-1 text-[11px]'
                    }
                  >
                    {settings.invoicePrinter.isConnected ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Connected
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-3 w-3" /> Standby (System Print)
                      </>
                    )}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Connection Method</Label>
                    <Select
                      value={settings.invoicePrinter.connectionType}
                      onValueChange={(val: ConnectionType) =>
                        updateSetting(prev => ({
                          ...prev,
                          invoicePrinter: { ...prev.invoicePrinter, connectionType: val },
                        }))
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="system">
                          <span className="flex items-center gap-2">
                            <Printer className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>System Print Dialog (A4 / Laser / OS Driver)</span>
                          </span>
                        </SelectItem>
                        <SelectItem value="bluetooth" disabled={!capabilities.bluetooth}>
                          <span className="flex items-center gap-2">
                            <Bluetooth className="h-3.5 w-3.5 text-blue-500" />
                            <span>Bluetooth thermal printer ({capabilities.bluetooth ? 'Ready' : 'Unsupported'})</span>
                          </span>
                        </SelectItem>
                        <SelectItem value="usb" disabled={!capabilities.usb}>
                          <span className="flex items-center gap-2">
                            <Usb className="h-3.5 w-3.5 text-emerald-500" />
                            <span>USB thermal printer ({capabilities.usb ? 'Ready' : 'Unsupported'})</span>
                          </span>
                        </SelectItem>
                        <SelectItem value="serial" disabled={!capabilities.serial}>
                          <span className="flex items-center gap-2">
                            <Cpu className="h-3.5 w-3.5 text-amber-500" />
                            <span>Serial thermal printer ({capabilities.serial ? 'Ready' : 'Unsupported'})</span>
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Invoice Paper Format</Label>
                    <Select
                      value={settings.invoicePrinter.paperSize}
                      onValueChange={val =>
                        updateSetting(prev => ({
                          ...prev,
                          invoicePrinter: { ...prev.invoicePrinter, paperSize: val },
                        }))
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="80mm">80 mm thermal receipt</SelectItem>
                        <SelectItem value="58mm">58 mm thermal receipt</SelectItem>
                        <SelectItem value="a4">A4 Full Page (Formal GST Tax Invoice)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {systemPrinters.length > 0 && settings.invoicePrinter.connectionType === 'system' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium">Windows Installed Printer</Label>
                        <button type="button" onClick={loadSystemPrinters} className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
                          <RefreshCw className="h-2.5 w-2.5" /> Refresh
                        </button>
                      </div>
                      <Select
                        value={settings.invoicePrinter.systemPrinterName || '__default__'}
                        onValueChange={val =>
                          updateSetting(prev => ({
                            ...prev,
                            invoicePrinter: {
                              ...prev.invoicePrinter,
                              systemPrinterName: val === '__default__' ? '' : val,
                              name: val === '__default__' ? 'Default Invoice / Receipt Printer' : val,
                            },
                          }))
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="System Default Printer" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__default__">System Default / Ask Every Time</SelectItem>
                          {systemPrinters.map(sp => (
                            <SelectItem key={sp.name} value={sp.name}>
                              {sp.displayName}{sp.isDefault ? ' (Default)' : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-end pb-1.5">
                      <label className="flex items-center gap-2 cursor-pointer text-xs">
                        <Switch
                          checked={Boolean(settings.invoicePrinter.silentPrint)}
                          onCheckedChange={checked =>
                            updateSetting(prev => ({
                              ...prev,
                              invoicePrinter: { ...prev.invoicePrinter, silentPrint: checked },
                            }))
                          }
                        />
                        <span>Direct Silent Print (Skip Windows Dialog)</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* Additional receipt printer options */}
                <div className="grid grid-cols-2 gap-3 pt-1 border-t text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={settings.autoCutPaper}
                      onCheckedChange={checked =>
                        updateSetting(prev => ({ ...prev, autoCutPaper: checked }))
                      }
                    />
                    <span>Auto-cut Paper (ESC/POS)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={settings.openCashDrawer}
                      onCheckedChange={checked =>
                        updateSetting(prev => ({ ...prev, openCashDrawer: checked }))
                      }
                    />
                    <span>Kick Cash Drawer on Print</span>
                  </label>
                </div>

                {/* Device Name Banner */}
                <div className="bg-muted/30 rounded-xl p-3 border flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] text-muted-foreground block font-medium">
                      Configured Hardware Device:
                    </span>
                    <span className="text-xs font-mono font-bold text-foreground truncate block">
                      {settings.invoicePrinter.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {settings.invoicePrinter.connectionType !== 'system' && (
                      <>
                        {settings.invoicePrinter.isConnected ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDisconnect('invoice')}
                            className="h-8 text-xs text-destructive hover:bg-destructive/10"
                          >
                            Disconnect
                          </Button>
                        ) : (
                          <Button
                            variant="default"
                            size="sm"
                            disabled={isConnecting}
                            onClick={() => handleConnect('invoice')}
                            className="h-8 text-xs font-semibold"
                          >
                            {isConnecting ? 'Searching...' : 'Pair & Connect'}
                          </Button>
                        )}
                      </>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isTesting}
                      onClick={() => handleTestPrint('invoice')}
                      className="h-8 text-xs gap-1.5"
                    >
                      <Play className="h-3 w-3 text-primary" />
                      <span>{isTesting ? 'Sending...' : 'Test Print'}</span>
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* TAB 3: BARCODE SCANNER */}
            <TabsContent value="scanner" className="space-y-4 pt-1">
              <div className="rounded-xl border border-border/80 p-4 space-y-4 bg-card">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm flex items-center gap-2">
                      <ScanLine className="h-4 w-4 text-primary" />
                      <span>Hardware Barcode Scanner (USB / Wireless / Serial)</span>
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Scan product barcodes directly during invoice creation to auto-add items and increment quantities.
                    </p>
                  </div>
                  <Badge
                    variant={settings.barcodeScanner.enabled ? 'default' : 'secondary'}
                    className={settings.barcodeScanner.enabled ? 'bg-emerald-600 text-white text-[11px]' : 'text-[11px]'}
                  >
                    {settings.barcodeScanner.enabled ? 'Scanner Active' : 'Disabled'}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Scanner Connection Mode</Label>
                    <Select
                      value={settings.barcodeScanner.mode}
                      onValueChange={(val: 'hid-keyboard' | 'serial-com' | 'both') =>
                        updateSetting(prev => ({
                          ...prev,
                          barcodeScanner: { ...prev.barcodeScanner, mode: val },
                        }))
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hid-keyboard">USB / 2.4G / Bluetooth HID (Keyboard Wedge)</SelectItem>
                        <SelectItem value="serial-com" disabled={!capabilities.serial}>
                          Serial / COM Port Scanner ({capabilities.serial ? 'Ready' : 'Unsupported'})
                        </SelectItem>
                        <SelectItem value="both">Both HID Keyboard + Serial COM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Minimum Barcode Length</Label>
                    <Select
                      value={String(settings.barcodeScanner.minLength)}
                      onValueChange={val =>
                        updateSetting(prev => ({
                          ...prev,
                          barcodeScanner: { ...prev.barcodeScanner, minLength: Number(val) || 4 },
                        }))
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="3">3+ characters</SelectItem>
                        <SelectItem value="4">4+ characters (Recommended)</SelectItem>
                        <SelectItem value="6">6+ characters</SelectItem>
                        <SelectItem value="8">8+ characters (EAN-8 / EAN-13)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={settings.barcodeScanner.enabled}
                      onCheckedChange={checked =>
                        updateSetting(prev => ({
                          ...prev,
                          barcodeScanner: { ...prev.barcodeScanner, enabled: checked },
                        }))
                      }
                    />
                    <span>Enable Auto-Scan</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={settings.barcodeScanner.autoIncrementDuplicate}
                      onCheckedChange={checked =>
                        updateSetting(prev => ({
                          ...prev,
                          barcodeScanner: { ...prev.barcodeScanner, autoIncrementDuplicate: checked },
                        }))
                      }
                    />
                    <span>Increment Qty on Re-scan</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={settings.barcodeScanner.playBeep}
                      onCheckedChange={checked =>
                        updateSetting(prev => ({
                          ...prev,
                          barcodeScanner: { ...prev.barcodeScanner, playBeep: checked },
                        }))
                      }
                    />
                    <span>Beep Sound on Scan</span>
                  </label>
                </div>

                {(settings.barcodeScanner.mode === 'serial-com' || settings.barcodeScanner.mode === 'both') && (
                  <div className="bg-muted/30 rounded-xl p-3 border flex items-center justify-between gap-2">
                    <div className="text-xs">
                      <div className="font-semibold">Serial / COM Port Barcode Scanner</div>
                      <div className="text-[11px] text-muted-foreground">
                        {settings.barcodeScanner.serialConnected
                          ? `Connected: ${settings.barcodeScanner.serialPortName}`
                          : 'Pair RS-232 / USB-COM scanner port'}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const res = await connectSerialBarcodeScanner((code) => {
                          setLastScannedPreview(code);
                          window.dispatchEvent(new CustomEvent('invoicepro:barcode-scanned', { detail: code }));
                        });
                        if (res.success) {
                          toast.success(`Connected ${res.portName}`);
                          setSettings(getSavedPrinterSettings());
                        } else {
                          toast.error(res.error || 'Could not connect serial scanner');
                        }
                      }}
                      className="h-8 text-xs"
                    >
                      Connect COM Port
                    </Button>
                  </div>
                )}

                <div className="bg-muted/30 rounded-xl p-3 border space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Test Your Barcode Scanner Here</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => playScannerBeep()}
                      className="h-7 text-xs gap-1"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Test Beep
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={scannerTestValue}
                      onChange={e => setScannerTestValue(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && scannerTestValue.trim()) {
                          e.preventDefault();
                          setLastScannedPreview(scannerTestValue.trim());
                          if (settings.barcodeScanner.playBeep) playScannerBeep();
                          toast.success(`Scanner detected code: ${scannerTestValue.trim()}`);
                          setScannerTestValue('');
                        }
                      }}
                      placeholder="Click here and scan any product barcode..."
                      className="h-9 text-xs font-mono bg-background"
                    />
                  </div>
                  {lastScannedPreview && (
                    <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                      Last scanned barcode: <strong>{lastScannedPreview}</strong>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* TAB 4: DIAGNOSTICS & HELP */}
            <TabsContent value="diagnostics" className="space-y-4 pt-1">
              <div className="rounded-xl border border-border/80 p-4 space-y-3 bg-card">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-primary" /> Browser Hardware Protocol Support
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-lg border bg-muted/20 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Web Bluetooth</span>
                      <Badge variant={capabilities.bluetooth ? 'default' : 'secondary'} className="text-[10px]">
                        {capabilities.bluetooth ? 'Supported' : 'Disabled'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Connects directly to wireless handheld Bluetooth thermal & label printers without drivers.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border bg-muted/20 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">WebUSB API</span>
                      <Badge variant={capabilities.usb ? 'default' : 'secondary'} className="text-[10px]">
                        {capabilities.usb ? 'Supported' : 'Disabled'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Direct printing to USB receipt and thermal barcode printers.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border bg-muted/20 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Web Serial / COM</span>
                      <Badge variant={capabilities.serial ? 'default' : 'secondary'} className="text-[10px]">
                        {capabilities.serial ? 'Supported' : 'Disabled'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Supports USB-to-Serial COM ports (CH340/CP2102) common on TSC, Zebra, and Xprinter devices.
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t space-y-2 text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground"> How to pair real hardware in your shop:</p>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px]">
                    <li>
                      <strong>Bluetooth Printers (PT-210, MPT-II, Xprinter 365B):</strong> Turn on printer, turn on Bluetooth on your PC/Phone. Click "Pair & Connect" and select the printer name from the browser popup.
                    </li>
                    <li>
                      <strong>USB Desktop Printers (TSC, Posiflex, TVS, Epson):</strong> Plug the USB cable into your computer. Click "Pair & Connect" under WebUSB or Web Serial to claim the communication port.
                    </li>
                    <li>
                      <strong>Standard Office Laser / InkJet Printers:</strong> Leave connection as "System Print Dialog". You can print full A4 24-Up or 40-Up sticker sheets directly using any standard Windows printer.
                    </li>
                  </ol>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="p-4 border-t bg-muted/20 flex flex-row items-center justify-between">
          <div className="text-[11px] text-muted-foreground">
            Settings auto-saved for this workstation
          </div>
          <Button onClick={() => onOpenChange(false)} className="h-9 px-4 text-xs font-semibold">
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

