'use client';

import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Keyboard } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

interface ShortcutGroup {
  title: string;
  items: { keys: string[]; label: string }[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Global Controls (Desktop & Web)',
    items: [
      { keys: ['Ctrl', 'K'], label: 'Open Global Search' },
      { keys: ['F1'], label: 'Show / Hide Keyboard Shortcuts' },
      { keys: ['Ctrl', '/'], label: 'Show / Hide Keyboard Shortcuts' },
      { keys: ['Alt', 'H'], label: 'Printers & Barcode Scanner Hub' },
      { keys: ['Ctrl', 'B'], label: 'Toggle Sidebar Collapse' },
      { keys: ['Esc'], label: 'Close Open Modal or Dropdown' },
    ],
  },
  {
    title: 'Quick Navigation',
    items: [
      { keys: ['Alt', 'D'], label: 'Dashboard' },
      { keys: ['Alt', 'N'], label: 'Create New Invoice' },
      { keys: ['Alt', 'I'], label: 'All Invoices' },
      { keys: ['Alt', 'P'], label: 'Products & Inventory' },
      { keys: ['Alt', 'B'], label: 'Barcode Stickers' },
      { keys: ['Alt', 'C'], label: 'Customers Directory' },
      { keys: ['Alt', 'S'], label: 'Suppliers' },
      { keys: ['Alt', 'E'], label: 'Expenses' },
      { keys: ['Alt', 'L'], label: 'Loans & EMI' },
      { keys: ['Alt', 'R'], label: 'Reports & Analytics' },
      { keys: ['Alt', ','], label: 'Settings & Backups' },
    ],
  },
  {
    title: 'Billing & Invoice Creation',
    items: [
      { keys: ['F2'], label: 'Focus Product / Barcode Search' },
      { keys: ['F4'], label: 'Focus Customer Name Field' },
      { keys: ['Ctrl', 'S'], label: 'Save & Print Invoice' },
      { keys: ['F9'], label: 'Save & Print Invoice' },
      { keys: ['Ctrl', 'P'], label: 'Print Current Invoice / View' },
    ],
  },
];

export function KeyboardShortcutsModal() {
  const { shortcutsHelpOpen, setShortcutsHelpOpen } = useAppStore();

  return (
    <Dialog open={shortcutsHelpOpen} onOpenChange={setShortcutsHelpOpen}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-primary" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Works seamlessly in both the Offline Windows Desktop App and Web Browser.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[11px] font-semibold">
                  {group.title}
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.items.map((item) => (
                  <div
                    key={item.label + item.keys.join('+')}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border bg-muted/20 text-xs"
                  >
                    <span className="text-foreground font-medium">{item.label}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.keys.map((k, idx) => (
                        <React.Fragment key={k}>
                          {idx > 0 && <span className="text-muted-foreground text-[10px]">+</span>}
                          <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-background border rounded shadow-2xs">
                            {k}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
