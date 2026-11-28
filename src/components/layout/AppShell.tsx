'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { GlobalSearch } from '@/components/shared/GlobalSearch';
import { KeyboardShortcutsModal } from '@/components/shared/KeyboardShortcutsModal';
import { AutoBackupAndGrowthModal } from '@/components/shared/AutoBackupAndGrowthModal';
import { MultiPrinterModal } from '@/components/shared/MultiPrinterModal';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useAppStore } from '@/store/useAppStore';
import { seedDefaults } from '@/db';
import { Toaster } from 'sonner';

import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { settings } = useSettingsStore();
  const {
    setGlobalSearchOpen,
    shortcutsHelpOpen,
    setShortcutsHelpOpen,
    hardwareModalOpen,
    setHardwareModalOpen,
    toggleSidebar,
  } = useAppStore();

  // Initialize theme on mount and settings changes
  useEffect(() => {
    const root = document.documentElement;
    const theme = settings.theme || 'light';

    if (theme === 'system') {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', systemDark);
      root.classList.remove('theme-midnight');
    } else if (theme === 'midnight') {
      root.classList.add('dark', 'theme-midnight');
    } else if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('theme-midnight');
    } else {
      root.classList.remove('dark', 'theme-midnight');
    }
  }, [settings.theme]);

  // Seed database defaults
  useEffect(() => {
    seedDefaults();
  }, []);

  // Unified global keyboard shortcuts for both Offline Desktop App and Web Browser
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const editable = isEditableElement(e.target);

      // Cmd/Ctrl + K = Global Search
      if (mod && !e.altKey && key === 'k') {
        e.preventDefault();
        e.stopPropagation();
        setGlobalSearchOpen(true);
        return;
      }

      // F1 or Cmd/Ctrl + / or ? (outside inputs) = Keyboard Shortcuts Guide
      if (e.key === 'F1' || (mod && !e.altKey && (e.key === '/' || e.key === '?')) || (!editable && !mod && !e.altKey && e.key === '?')) {
        e.preventDefault();
        e.stopPropagation();
        setShortcutsHelpOpen(!shortcutsHelpOpen);
        return;
      }

      // Cmd/Ctrl + B = Toggle Sidebar
      if (mod && !e.shiftKey && !e.altKey && key === 'b') {
        e.preventDefault();
        toggleSidebar();
        return;
      }

      // Cmd/Ctrl + S or F9 = Save Invoice (on billing page)
      if ((mod && !e.shiftKey && !e.altKey && key === 's') || e.key === 'F9') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('invoicepro:save-invoice'));
        return;
      }

      // Cmd/Ctrl + P = Print Invoice / Page
      if (mod && !e.shiftKey && !e.altKey && key === 'p') {
        e.preventDefault();
        const handled = !window.dispatchEvent(new CustomEvent('invoicepro:print-invoice', { cancelable: true }));
        if (!handled) {
          window.print();
        }
        return;
      }

      // F2 = Focus Product / Barcode search
      if (e.key === 'F2') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('invoicepro:focus-product-search'));
        return;
      }

      // F4 = Focus Customer Name field
      if (e.key === 'F4') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('invoicepro:focus-customer-search'));
        return;
      }

      // Escape = Close popovers/dropdowns
      if (e.key === 'Escape') {
        window.dispatchEvent(new CustomEvent('invoicepro:close-popovers'));
        return;
      }

      // Alt + key navigation shortcuts (works cleanly across Desktop and Web)
      if (e.altKey && !mod) {
        const altRoutes: Record<string, string> = {
          d: '/',
          n: '/invoices/create',
          i: '/invoices',
          p: '/products',
          b: '/products/barcodes',
          c: '/customers',
          s: '/suppliers',
          e: '/expenses',
          l: '/loans',
          r: '/reports',
          ',': '/settings',
          g: '/settings',
        };
        if (key === 'h') {
          e.preventDefault();
          e.stopPropagation();
          setHardwareModalOpen(true);
          return;
        }
        if (altRoutes[key]) {
          e.preventDefault();
          e.stopPropagation();
          router.push(altRoutes[key]);
          return;
        }
      }

      // Ctrl+Shift + key fallbacks for browser environments where OS grabs Alt
      if (mod && e.shiftKey && !e.altKey) {
        const ctrlShiftRoutes: Record<string, string> = {
          n: '/invoices/create',
          p: '/products',
          c: '/customers',
          e: '/expenses',
          l: '/loans',
          s: '/suppliers',
          r: '/reports',
        };
        if (ctrlShiftRoutes[key]) {
          e.preventDefault();
          e.stopPropagation();
          router.push(ctrlShiftRoutes[key]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [router, setGlobalSearchOpen, setHardwareModalOpen, setShortcutsHelpOpen, shortcutsHelpOpen, toggleSidebar]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
      <GlobalSearch />
      <KeyboardShortcutsModal />
      <AutoBackupAndGrowthModal />
      <MultiPrinterModal
        open={hardwareModalOpen}
        onOpenChange={setHardwareModalOpen}
        defaultRole="invoice"
        storeName={settings.companyName || 'INVOICE PRO STORE'}
      />
      <ConfirmDialog />
      <Toaster
        position="bottom-right"
        richColors
        closeButton
        toastOptions={{
          duration: 4000,
          className: 'font-sans',
        }}
      />
    </div>
  );
}
