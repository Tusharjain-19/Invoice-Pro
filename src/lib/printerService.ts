// ============================================================================
// InvoicePro - Universal Multi-Printer Hardware Service
// Supports: Web Bluetooth, Web USB, Web Serial, and System Print Dialog
// Roles: Barcode Label Printer & Normal / Invoice Receipt Printer
// ============================================================================

export type ConnectionType = 'bluetooth' | 'usb' | 'serial' | 'system';
export type PrinterRole = 'barcode' | 'invoice';

export interface PrinterDeviceConfig {
  role: PrinterRole;
  name: string;
  connectionType: ConnectionType;
  paperSize: string; // e.g. '50x25' | 'a4-24' | 'a4-40' | '80mm' | '58mm' | 'a4'
  baudRate?: number; // For serial: 9600, 19200, 38400, 115200
  systemPrinterName?: string;
  silentPrint?: boolean;
  isConnected: boolean;
  lastConnected?: string;
  deviceInfo?: string;
}

export interface BarcodeScannerConfig {
  enabled: boolean;
  mode: 'hid-keyboard' | 'serial-com' | 'both';
  minLength: number;
  maxInterKeyMs: number;
  playBeep: boolean;
  autoIncrementDuplicate: boolean;
  serialConnected?: boolean;
  serialPortName?: string;
}

export interface MultiPrinterSettings {
  barcodePrinter: PrinterDeviceConfig;
  invoicePrinter: PrinterDeviceConfig;
  barcodeScanner: BarcodeScannerConfig;
  autoCutPaper: boolean;
  openCashDrawer: boolean;
  printDensity: 'normal' | 'dark' | 'light';
  printCopies: number;
}

export const DEFAULT_PRINTER_SETTINGS: MultiPrinterSettings = {
  barcodePrinter: {
    role: 'barcode',
    name: 'Default Barcode Label Printer',
    connectionType: 'system',
    paperSize: '50x25',
    baudRate: 9600,
    systemPrinterName: '',
    silentPrint: false,
    isConnected: false,
  },
  invoicePrinter: {
    role: 'invoice',
    name: 'Default Invoice / Receipt Printer',
    connectionType: 'system',
    paperSize: '80mm',
    baudRate: 9600,
    systemPrinterName: '',
    silentPrint: false,
    isConnected: false,
  },
  barcodeScanner: {
    enabled: true,
    mode: 'hid-keyboard',
    minLength: 4,
    maxInterKeyMs: 55,
    playBeep: true,
    autoIncrementDuplicate: true,
    serialConnected: false,
    serialPortName: '',
  },
  autoCutPaper: true,
  openCashDrawer: false,
  printDensity: 'normal',
  printCopies: 1,
};

const STORAGE_KEY = 'invoicepro_printer_config_v2';

// In-memory active connections
class HardwareConnectionStore {
  // Bluetooth devices
  bluetoothDevices: Map<PrinterRole, { device: any; characteristic: any }> = new Map();
  // USB devices
  usbDevices: Map<PrinterRole, { device: any; endpointNumber: number }> = new Map();
  // Serial ports
  serialPorts: Map<PrinterRole, { port: any; writer: any }> = new Map();
}

const connectionStore = new HardwareConnectionStore();

/**
 * Check browser API support for hardware printing
 */
export function checkPrinterCapabilities() {
  const isClient = typeof window !== 'undefined';
  const hasNavigator = isClient && typeof navigator !== 'undefined';

  return {
    isClient,
    bluetooth: hasNavigator && 'bluetooth' in navigator,
    usb: hasNavigator && 'usb' in navigator,
    serial: hasNavigator && 'serial' in navigator,
    systemPrint: isClient && typeof window.print === 'function',
  };
}

/**
 * Load saved multi-printer settings from LocalStorage
 */
export function getSavedPrinterSettings(): MultiPrinterSettings {
  if (typeof window === 'undefined') return DEFAULT_PRINTER_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PRINTER_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PRINTER_SETTINGS,
      ...parsed,
      barcodePrinter: {
        ...DEFAULT_PRINTER_SETTINGS.barcodePrinter,
        ...(parsed.barcodePrinter || {}),
        isConnected: connectionStore.bluetoothDevices.has('barcode') ||
                     connectionStore.usbDevices.has('barcode') ||
                     connectionStore.serialPorts.has('barcode'),
      },
      invoicePrinter: {
        ...DEFAULT_PRINTER_SETTINGS.invoicePrinter,
        ...(parsed.invoicePrinter || {}),
        isConnected: connectionStore.bluetoothDevices.has('invoice') ||
                     connectionStore.usbDevices.has('invoice') ||
                     connectionStore.serialPorts.has('invoice'),
      },
      barcodeScanner: {
        ...DEFAULT_PRINTER_SETTINGS.barcodeScanner,
        ...(parsed.barcodeScanner || {}),
      },
    };
  } catch {
    return DEFAULT_PRINTER_SETTINGS;
  }
}

/**
 * Save multi-printer settings to LocalStorage
 */
export function savePrinterSettings(settings: MultiPrinterSettings) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save printer settings', e);
  }
}

// ============================================================================
// ESC/POS & TSPL Command Builders
// ============================================================================

export function buildEscPosInit(): Uint8Array {
  return new Uint8Array([0x1b, 0x40]); // ESC @ (Initialize)
}

export function buildEscPosCut(): Uint8Array {
  return new Uint8Array([0x1d, 0x56, 0x41, 0x03]); // GS V 65 3 (Cut paper)
}

export function buildEscPosDrawer(): Uint8Array {
  return new Uint8Array([0x1b, 0x70, 0x00, 0x19, 0xfa]); // ESC p 0 25 250 (Kick cash drawer)
}

/**
 * Convert string to Uint8Array using TextEncoder
 */
function strToBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

/**
 * Concatenate multiple Uint8Arrays
 */
function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const totalLength = arrays.reduce((acc, curr) => acc + curr.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }
  return result;
}

/**
 * Generate TSPL commands for a label sticker
 * TSPL is the standard command set for TSC, Xprinter, Zebra, TVS, and thermal barcode printers.
 */
export function generateTsplBarcodeLabel(params: {
  storeName: string;
  productName: string;
  sku: string;
  price: number;
  mrp?: number;
  copies?: number;
  widthMm?: number;
  heightMm?: number;
}): Uint8Array {
  const {
    storeName,
    productName,
    sku,
    price,
    mrp,
    copies = 1,
    widthMm = 50,
    heightMm = 25,
  } = params;

  // TSPL text fields are quoted. Strip control characters and quotes so
  // product data cannot break the command stream or inject extra commands.
  const safeText = (value: string, maxLength: number) =>
    value.replace(/[^\x20-\x7E]/g, '').replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength);
  const cleanStore = safeText(storeName, 26);
  const cleanProduct = safeText(productName, 26);
  const cleanSku = safeText(sku, 32);
  if (!cleanSku) throw new Error('A product SKU or barcode is required to print a barcode label.');

  const labelWidth = Number.isFinite(widthMm) ? Math.min(100, Math.max(25, widthMm)) : 50;
  const labelHeight = Number.isFinite(heightMm) ? Math.min(150, Math.max(15, heightMm)) : 25;
  const safeCopies = Number.isFinite(copies) ? Math.min(500, Math.max(1, Math.floor(copies))) : 1;
  const isCompactLabel = labelHeight <= 30;
  const storeY = 5;
  const productY = isCompactLabel ? 28 : 38;
  const barcodeY = isCompactLabel ? 56 : 76;
  const barcodeHeight = isCompactLabel ? 62 : 100;
  const detailY = isCompactLabel ? 140 : 190;

  const lines: string[] = [
    `SIZE ${labelWidth} mm, ${labelHeight} mm`,
    `GAP 2 mm, 0 mm`,
    'REFERENCE 0,0',
    `DIRECTION 1`,
    `CLS`,
    // Coordinates are the upper-left origin in printer dots, not centered.
    // The previous x=200 origin clipped a 50 mm label on common 203 dpi units.
    ...(cleanStore ? [`TEXT 12,${storeY},"2",0,1,1,"${cleanStore}"`] : []),
    ...(cleanProduct ? [`TEXT 12,${productY},"2",0,1,1,"${cleanProduct}"`] : []),
    // Keep a narrow module width to fit typical SKU values inside a 50 mm label.
    `BARCODE 12,${barcodeY},"128",${barcodeHeight},1,0,1,2,1,"${cleanSku}"`,
  ];

  if (Number.isFinite(mrp) && mrp! > price) {
    lines.push(`TEXT 12,${detailY},"1",0,1,1,"MRP Rs ${mrp!.toFixed(2)}"`);
    lines.push(`TEXT 215,${detailY},"2",0,1,1,"Rs ${price.toFixed(2)}"`);
  } else {
    lines.push(`TEXT 12,${detailY},"2",0,1,1,"Price Rs ${price.toFixed(2)}"`);
  }

  if (isCompactLabel && labelHeight >= 24) {
    lines.push(`TEXT 12,${labelHeight <= 25 ? 174 : 182},"1",0,1,1,"Incl. of all taxes"`);
  }
  lines.push(`PRINT ${safeCopies}, 1`);

  return strToBytes(lines.join('\r\n'));
}

/**
 * Generate ESC/POS receipt for standard thermal invoice printer (58mm or 80mm)
 */
export function generateEscPosInvoiceReceipt(params: {
  storeName: string;
  storeAddress?: string;
  storeGst?: string;
  storePhone?: string;
  invoiceNo: string;
  date: string;
  customerName?: string;
  items: Array<{ name: string; qty: number; price: number; total: number }>;
  subtotal: number;
  taxAmount: number;
  total: number;
  paperWidth?: '58mm' | '80mm';
}): Uint8Array {
  const {
    storeName,
    storeAddress,
    storeGst,
    storePhone,
    invoiceNo,
    date,
    customerName,
    items,
    subtotal,
    taxAmount,
    total,
    paperWidth = '80mm',
  } = params;

  const lineWidth = paperWidth === '58mm' ? 32 : 48;
  const divider = '='.repeat(lineWidth) + '\n';
  const dashed = '-'.repeat(lineWidth) + '\n';

  const ESC = 0x1b;
  const GS = 0x1d;

  const parts: Uint8Array[] = [
    new Uint8Array([ESC, 0x40]), // Init
    new Uint8Array([ESC, 0x61, 0x01]), // Align Center
    new Uint8Array([ESC, 0x45, 0x01]), // Bold ON
    new Uint8Array([GS, 0x21, 0x11]), // Double size
    strToBytes(storeName.slice(0, lineWidth) + '\n'),
    new Uint8Array([GS, 0x21, 0x00]), // Normal size
    new Uint8Array([ESC, 0x45, 0x00]), // Bold OFF
  ];

  if (storeAddress) parts.push(strToBytes(storeAddress.slice(0, lineWidth) + '\n'));
  if (storeGst) parts.push(strToBytes(`GSTIN: ${storeGst}\n`));
  if (storePhone) parts.push(strToBytes(`Phone: ${storePhone}\n`));

  parts.push(strToBytes(divider));
  parts.push(new Uint8Array([ESC, 0x61, 0x00])); // Align Left

  parts.push(strToBytes(`Invoice: ${invoiceNo.padEnd(lineWidth - 12)}\n`));
  parts.push(strToBytes(`Date   : ${date}\n`));
  if (customerName) parts.push(strToBytes(`Customer: ${customerName}\n`));

  parts.push(strToBytes(dashed));
  // Items header
  if (paperWidth === '58mm') {
    parts.push(strToBytes('Item            Qty    Amount\n'));
  } else {
    parts.push(strToBytes('Item Name                 Qty    Rate     Amount\n'));
  }
  parts.push(strToBytes(dashed));

  items.forEach(item => {
    const itemName = item.name.slice(0, paperWidth === '58mm' ? 14 : 24);
    const qtyStr = item.qty.toString().padStart(4);
    const totalStr = `Rs.${item.total.toFixed(0)}`.padStart(paperWidth === '58mm' ? 10 : 12);
    if (paperWidth === '58mm') {
      parts.push(strToBytes(`${itemName.padEnd(16)}${qtyStr}${totalStr}\n`));
    } else {
      const rateStr = `Rs.${item.price.toFixed(0)}`.padStart(9);
      parts.push(strToBytes(`${itemName.padEnd(25)}${qtyStr}${rateStr}${totalStr}\n`));
    }
  });

  parts.push(strToBytes(dashed));
  parts.push(strToBytes(`Subtotal: ${`Rs. ${subtotal.toFixed(2)}`.padStart(lineWidth - 10)}\n`));
  parts.push(strToBytes(`GST Total: ${`Rs. ${taxAmount.toFixed(2)}`.padStart(lineWidth - 11)}\n`));
  parts.push(strToBytes(divider));

  parts.push(new Uint8Array([ESC, 0x45, 0x01])); // Bold
  parts.push(new Uint8Array([GS, 0x21, 0x01])); // Double Height
  parts.push(strToBytes(`GRAND TOTAL: Rs. ${total.toFixed(2)}\n`));
  parts.push(new Uint8Array([GS, 0x21, 0x00])); // Normal
  parts.push(new Uint8Array([ESC, 0x45, 0x00])); // Bold OFF

  parts.push(strToBytes(divider));
  parts.push(new Uint8Array([ESC, 0x61, 0x01])); // Align Center
  parts.push(strToBytes('*** THANK YOU FOR VISITING! ***\n'));
  parts.push(strToBytes('Generated via InvoicePro\n\n\n\n'));

  // Cut
  parts.push(new Uint8Array([GS, 0x56, 0x41, 0x03]));

  return concatBytes(...parts);
}

// ============================================================================
// Hardware Connection Drivers: Web Bluetooth, Web USB, Web Serial
// ============================================================================

/**
 * Connect to a real Bluetooth Thermal/Barcode Printer
 */
export async function connectBluetoothPrinter(role: PrinterRole): Promise<{
  success: boolean;
  deviceName?: string;
  error?: string;
}> {
  if (typeof window === 'undefined' || !('bluetooth' in navigator)) {
    return { success: false, error: 'Web Bluetooth is not supported in this browser. Please use Google Chrome or Microsoft Edge on Windows/Mac/Android.' };
  }

  try {
    // Bluetooth ESC/POS services
    const PRINTER_SERVICES = [
      '000018f0-0000-1000-8000-00805f9b34fb', // Standard printer service
      'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
      '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC Transparent UART
      '0000ff00-0000-1000-8000-00805f9b34fb', // Common thermal printer service
    ];

    const device = await (navigator as any).bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: PRINTER_SERVICES,
    });

    if (!device) {
      return { success: false, error: 'No Bluetooth device was selected.' };
    }

    const server = await device.gatt.connect();

    // Look for writable characteristic across available services
    let targetCharacteristic: any = null;

    for (const serviceUuid of PRINTER_SERVICES) {
      try {
        const service = await server.getPrimaryService(serviceUuid);
        const characteristics = await service.getCharacteristics();
        for (const char of characteristics) {
          if (char.properties.write || char.properties.writeWithoutResponse) {
            targetCharacteristic = char;
            break;
          }
        }
        if (targetCharacteristic) break;
      } catch {
        // Continue searching next service
      }
    }

    if (!targetCharacteristic) {
      // Fallback: search all primary services if supported
      try {
        const services = await server.getPrimaryServices();
        for (const service of services) {
          try {
            const characteristics = await service.getCharacteristics();
            for (const char of characteristics) {
              if (char.properties.write || char.properties.writeWithoutResponse) {
                targetCharacteristic = char;
                break;
              }
            }
            if (targetCharacteristic) break;
          } catch {
            // Ignore
          }
        }
      } catch {
        // Fallback failed
      }
    }

    if (!targetCharacteristic) {
      return {
        success: false,
        error: `Connected to "${device.name || 'Bluetooth Device'}", but could not locate a standard printer write characteristic. Verify printer is paired.`,
      };
    }

    // Store in-memory connection
    connectionStore.bluetoothDevices.set(role, {
      device,
      characteristic: targetCharacteristic,
    });

    // Update settings
    const settings = getSavedPrinterSettings();
    if (role === 'barcode') {
      settings.barcodePrinter.name = device.name || 'Bluetooth Barcode Printer';
      settings.barcodePrinter.connectionType = 'bluetooth';
      settings.barcodePrinter.isConnected = true;
      settings.barcodePrinter.lastConnected = new Date().toISOString();
      settings.barcodePrinter.deviceInfo = device.id;
    } else {
      settings.invoicePrinter.name = device.name || 'Bluetooth Invoice Printer';
      settings.invoicePrinter.connectionType = 'bluetooth';
      settings.invoicePrinter.isConnected = true;
      settings.invoicePrinter.lastConnected = new Date().toISOString();
      settings.invoicePrinter.deviceInfo = device.id;
    }
    savePrinterSettings(settings);

    return {
      success: true,
      deviceName: device.name || 'Bluetooth Printer',
    };
  } catch (err: any) {
    if (err.name === 'NotFoundError') {
      return { success: false, error: 'User cancelled Bluetooth device selection.' };
    }
    return { success: false, error: err.message || 'Failed to connect Bluetooth printer' };
  }
}

/**
 * Connect to a real USB Thermal/Barcode Printer
 */
export async function connectUsbPrinter(role: PrinterRole): Promise<{
  success: boolean;
  deviceName?: string;
  error?: string;
}> {
  if (typeof window === 'undefined' || !('usb' in navigator)) {
    return { success: false, error: 'WebUSB is not supported in this browser. Please use Chrome or Edge.' };
  }

  try {
    const device = await (navigator as any).usb.requestDevice({
      filters: [], // Shows all USB devices so user can choose their POS printer
    });

    if (!device) {
      return { success: false, error: 'No USB device was chosen.' };
    }

    await device.open();
    if (device.configuration === null) {
      await device.selectConfiguration(1);
    }

    // Locate printer interface (interfaceClass 7 = Printer, or find first interface with OUT bulk endpoint)
    let selectedInterfaceNumber = 0;
    let endpointNumber = 1;

    for (const iface of device.configuration.interfaces) {
      for (const alt of iface.alternates) {
        for (const ep of alt.endpoints) {
          if (ep.direction === 'out' && ep.type === 'bulk') {
            selectedInterfaceNumber = iface.interfaceNumber;
            endpointNumber = ep.endpointNumber;
            break;
          }
        }
      }
    }

    await device.claimInterface(selectedInterfaceNumber);

    connectionStore.usbDevices.set(role, {
      device,
      endpointNumber,
    });

    const devName = device.productName || device.manufacturerName || `USB Printer (0x${device.vendorId.toString(16)})`;

    const settings = getSavedPrinterSettings();
    if (role === 'barcode') {
      settings.barcodePrinter.name = devName;
      settings.barcodePrinter.connectionType = 'usb';
      settings.barcodePrinter.isConnected = true;
      settings.barcodePrinter.lastConnected = new Date().toISOString();
    } else {
      settings.invoicePrinter.name = devName;
      settings.invoicePrinter.connectionType = 'usb';
      settings.invoicePrinter.isConnected = true;
      settings.invoicePrinter.lastConnected = new Date().toISOString();
    }
    savePrinterSettings(settings);

    return { success: true, deviceName: devName };
  } catch (err: any) {
    if (err.name === 'NotFoundError') {
      return { success: false, error: 'User cancelled USB device selection.' };
    }
    return { success: false, error: err.message || 'Failed to connect USB printer' };
  }
}

/**
 * Connect to a real USB-to-Serial / COM port printer
 */
export async function connectSerialPrinter(
  role: PrinterRole,
  baudRate = 9600
): Promise<{ success: boolean; deviceName?: string; error?: string }> {
  if (typeof window === 'undefined' || !('serial' in navigator)) {
    return { success: false, error: 'Web Serial is not supported in this browser. Please use Chrome or Edge.' };
  }

  try {
    const port = await (navigator as any).serial.requestPort();
    await port.open({ baudRate });
    const writer = port.writable.getWriter();

    connectionStore.serialPorts.set(role, { port, writer });

    const portInfo = port.getInfo ? port.getInfo() : {};
    const devName = `Serial / COM Port Printer (Baud: ${baudRate})`;

    const settings = getSavedPrinterSettings();
    if (role === 'barcode') {
      settings.barcodePrinter.name = devName;
      settings.barcodePrinter.connectionType = 'serial';
      settings.barcodePrinter.baudRate = baudRate;
      settings.barcodePrinter.isConnected = true;
      settings.barcodePrinter.lastConnected = new Date().toISOString();
    } else {
      settings.invoicePrinter.name = devName;
      settings.invoicePrinter.connectionType = 'serial';
      settings.invoicePrinter.baudRate = baudRate;
      settings.invoicePrinter.isConnected = true;
      settings.invoicePrinter.lastConnected = new Date().toISOString();
    }
    savePrinterSettings(settings);

    return { success: true, deviceName: devName };
  } catch (err: any) {
    if (err.name === 'NotFoundError') {
      return { success: false, error: 'User cancelled COM port selection.' };
    }
    return { success: false, error: err.message || 'Failed to open Serial/COM port' };
  }
}

/**
 * Disconnect an active hardware printer
 */
export async function disconnectHardwarePrinter(role: PrinterRole): Promise<void> {
  // Bluetooth
  if (connectionStore.bluetoothDevices.has(role)) {
    const bt = connectionStore.bluetoothDevices.get(role);
    try {
      if (bt?.device?.gatt?.connected) {
        bt.device.gatt.disconnect();
      }
    } catch {}
    connectionStore.bluetoothDevices.delete(role);
  }

  // USB
  if (connectionStore.usbDevices.has(role)) {
    const usb = connectionStore.usbDevices.get(role);
    try {
      if (usb?.device?.opened) {
        await usb.device.close();
      }
    } catch {}
    connectionStore.usbDevices.delete(role);
  }

  // Serial
  if (connectionStore.serialPorts.has(role)) {
    const ser = connectionStore.serialPorts.get(role);
    try {
      if (ser?.writer) {
        ser.writer.releaseLock();
      }
      if (ser?.port) {
        await ser.port.close();
      }
    } catch {}
    connectionStore.serialPorts.delete(role);
  }

  const settings = getSavedPrinterSettings();
  if (role === 'barcode') {
    settings.barcodePrinter.isConnected = false;
  } else {
    settings.invoicePrinter.isConnected = false;
  }
  savePrinterSettings(settings);
}

/**
 * Send raw binary bytes to the specified printer role
 */
export async function sendRawToPrinter(
  role: PrinterRole,
  data: Uint8Array
): Promise<{ success: boolean; error?: string }> {
  const settings = getSavedPrinterSettings();
  const config = role === 'barcode' ? settings.barcodePrinter : settings.invoicePrinter;

  // 1. Bluetooth
  if (connectionStore.bluetoothDevices.has(role)) {
    try {
      const { characteristic } = connectionStore.bluetoothDevices.get(role)!;
      // Bluetooth packets are typically sent in chunks of 100-512 bytes
      const CHUNK_SIZE = 128;
      for (let i = 0; i < data.length; i += CHUNK_SIZE) {
        const chunk = data.slice(i, i + CHUNK_SIZE);
        if (characteristic.writeValueWithoutResponse) {
          await characteristic.writeValueWithoutResponse(chunk);
        } else {
          await characteristic.writeValue(chunk);
        }
        // Small pause to prevent buffer overflow on thermal microcontrollers
        await new Promise(r => setTimeout(r, 20));
      }
      return { success: true };
    } catch (e: any) {
      return { success: false, error: `Bluetooth transmission failed: ${e.message}` };
    }
  }

  // 2. USB
  if (connectionStore.usbDevices.has(role)) {
    try {
      const { device, endpointNumber } = connectionStore.usbDevices.get(role)!;
      await device.transferOut(endpointNumber, data);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: `USB transmission failed: ${e.message}` };
    }
  }

  // 3. Serial
  if (connectionStore.serialPorts.has(role)) {
    try {
      const { writer } = connectionStore.serialPorts.get(role)!;
      await writer.write(data);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: `Serial transmission failed: ${e.message}` };
    }
  }

  // 4. If system printer or not directly connected
  return {
    success: false,
    error: `Printer for "${role}" is configured as "${config.connectionType}" (not direct hardware stream). Using System Print Dialog.`,
  };
}

/**
 * Test Print for Barcode Label Printer
 */
export async function sendBarcodeTestPrint(storeName = 'INVOICE PRO STORE'): Promise<{
  success: boolean;
  message: string;
}> {
  const settings = getSavedPrinterSettings();
  const isDirect = connectionStore.bluetoothDevices.has('barcode') ||
                   connectionStore.usbDevices.has('barcode') ||
                   connectionStore.serialPorts.has('barcode');

  if (!isDirect) {
    return {
      success: false,
      message: 'No direct hardware printer (USB/Bluetooth/Serial) connected. Standard system print will be used.',
    };
  }

  const testPayload = generateTsplBarcodeLabel({
    storeName,
    productName: 'DEMO ELECTRONICS PRODUCT',
    sku: 'TST999901',
    price: 499.0,
    mrp: 699.0,
    copies: 1,
    widthMm: 50,
    heightMm: 25,
  });

  const res = await sendRawToPrinter('barcode', testPayload);
  if (res.success) {
    return { success: true, message: `Test barcode sticker printed successfully to ${settings.barcodePrinter.name}!` };
  } else {
    return { success: false, message: res.error || 'Failed to send test label' };
  }
}

/**
 * Test Print for Normal / Invoice Receipt Printer
 */
export async function sendInvoiceTestPrint(storeName = 'INVOICE PRO STORE'): Promise<{
  success: boolean;
  message: string;
}> {
  const settings = getSavedPrinterSettings();
  const isDirect = connectionStore.bluetoothDevices.has('invoice') ||
                   connectionStore.usbDevices.has('invoice') ||
                   connectionStore.serialPorts.has('invoice');

  if (!isDirect) {
    return {
      success: false,
      message: 'No direct receipt printer connected. Invoices will open in standard system print dialog.',
    };
  }

  const testPayload = generateEscPosInvoiceReceipt({
    storeName,
    storeAddress: '123 Tech Park, Electronics City',
    storeGst: '29ABCDE1234F1Z5',
    storePhone: '+91 98765 43210',
    invoiceNo: 'TEST-INV-001',
    date: new Date().toLocaleDateString('en-IN'),
    customerName: 'Walk-in Customer',
    items: [
      { name: 'Wireless Bluetooth Earbuds', qty: 1, price: 1499, total: 1499 },
      { name: 'USB-C Fast Charging Cable', qty: 2, price: 299, total: 598 },
    ],
    subtotal: 2097,
    taxAmount: 377.46,
    total: 2474.46,
    paperWidth: (settings.invoicePrinter.paperSize as any) === '58mm' ? '58mm' : '80mm',
  });

  const res = await sendRawToPrinter('invoice', testPayload);
  if (res.success) {
    return { success: true, message: `Test invoice receipt printed successfully to ${settings.invoicePrinter.name}!` };
  } else {
    return { success: false, message: res.error || 'Failed to send test receipt' };
  }
}

/**
 * Play an offline scanner confirmation beep using Web Audio API.
 */
export function playScannerBeep(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.095);
    setTimeout(() => ctx.close().catch(() => {}), 200);
  } catch {
    // Audio feedback is optional.
  }
}

/**
 * Connect a Web Serial / COM barcode scanner and emit scanned barcodes.
 */
export async function connectSerialBarcodeScanner(
  onScan: (barcode: string) => void,
  baudRate = 9600
): Promise<{ success: boolean; portName?: string; error?: string; disconnect?: () => void }> {
  try {
    const nav = navigator as unknown as { serial?: { requestPort: () => Promise<any> } };
    if (!nav.serial) {
      return { success: false, error: 'Web Serial API is not supported in this environment.' };
    }
    const port = await nav.serial.requestPort();
    await port.open({ baudRate });

    let cancelled = false;
    let buffer = '';
    const decoder = new TextDecoder();
    const reader = port.readable?.getReader();

    const readLoop = async () => {
      if (!reader) return;
      try {
        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) {
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/[\r\n]+/);
            buffer = lines.pop() || '';
            for (const line of lines) {
              const code = line.trim();
              if (code.length >= 2) {
                onScan(code);
              }
            }
          }
        }
      } catch {
        // Ignore read cancellation errors.
      } finally {
        reader.releaseLock();
      }
    };
    readLoop();

    const settings = getSavedPrinterSettings();
    settings.barcodeScanner = {
      ...settings.barcodeScanner,
      serialConnected: true,
      serialPortName: 'Serial COM Barcode Scanner',
    };
    savePrinterSettings(settings);

    return {
      success: true,
      portName: 'Serial COM Barcode Scanner',
      disconnect: () => {
        cancelled = true;
        reader?.cancel().catch(() => {});
        port.close().catch(() => {});
      },
    };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to connect serial barcode scanner';
    return { success: false, error: msg };
  }
}

/**
 * Global USB/Bluetooth HID keyboard-wedge barcode scanner listener.
 * Detects rapid consecutive keystrokes ending with Enter/Tab.
 */
export function attachHidBarcodeScanner(onScan: (barcode: string) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  let buffer = '';
  let lastKeyAt = 0;

  const handleKeyDown = (e: KeyboardEvent) => {
    const config = getSavedPrinterSettings().barcodeScanner;
    if (!config.enabled || (config.mode !== 'hid-keyboard' && config.mode !== 'both')) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    const now = performance.now();
    const gap = now - lastKeyAt;
    lastKeyAt = now;

    if (gap > Math.max(25, config.maxInterKeyMs || 55)) {
      buffer = '';
    }

    if (e.key === 'Enter' || e.key === 'Tab') {
      if (buffer.length >= Math.max(3, config.minLength || 4)) {
        const scanned = buffer.trim();
        buffer = '';
        e.preventDefault();
        if (config.playBeep) playScannerBeep();
        onScan(scanned);
      } else {
        buffer = '';
      }
      return;
    }

    if (e.key.length === 1) {
      buffer += e.key;
    }
  };

  window.addEventListener('keydown', handleKeyDown, true);
  return () => window.removeEventListener('keydown', handleKeyDown, true);
}

/**
 * Print current view using the configured Desktop Windows printer or browser dialog.
 */
export async function printWithConfiguredPrinter(role: PrinterRole): Promise<void> {
  const settings = getSavedPrinterSettings();
  const cfg = role === 'barcode' ? settings.barcodePrinter : settings.invoicePrinter;
  const desktop = typeof window !== 'undefined' ? window.invoiceProDesktop : undefined;

  if (desktop?.isDesktop && cfg.connectionType === 'system' && cfg.systemPrinterName) {
    const res = await desktop.printWindow({
      deviceName: cfg.systemPrinterName,
      silent: Boolean(cfg.silentPrint),
      copies: settings.printCopies || 1,
    });
    if (res.success) return;
  }
  if (typeof window !== 'undefined') {
    window.print();
  }
}

