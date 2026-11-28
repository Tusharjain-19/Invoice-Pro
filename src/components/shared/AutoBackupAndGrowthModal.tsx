'use client';

import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FolderOpen, HardDriveDownload, TrendingUp, Calendar, CheckCircle2, ArrowUpRight, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';
import {
  getDesktopApi,
  runAutoBackupCycle,
  type MonthlyGrowthSummary,
} from '@/lib/autoBackupManager';

export function AutoBackupAndGrowthModal() {
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [defaultFolder, setDefaultFolder] = useState('');
  const [chosenFolder, setChosenFolder] = useState('');
  const [isSelecting, setIsSelecting] = useState(false);

  const [growthModalOpen, setGrowthModalOpen] = useState(false);
  const [growthSummary, setGrowthSummary] = useState<MonthlyGrowthSummary | null>(null);
  const [monthlyBackupPath, setMonthlyBackupPath] = useState<string | undefined>();

  useEffect(() => {
    let active = true;

    async function initDesktopBackupFlow() {
      const desktop = getDesktopApi();
      if (desktop) {
        try {
          const [info, config] = await Promise.all([
            desktop.getAppInfo(),
            desktop.getBackupConfig(),
          ]);
          if (!active) return;
          setDefaultFolder(info.defaultBackupFolder);
          setChosenFolder(config.backupFolder || info.defaultBackupFolder);

          if (!config.backupFolder && !config.promptDismissed) {
            setFolderModalOpen(true);
            return;
          }
        } catch {
          // Ignore desktop bridge errors on startup.
        }
      }

      const cycle = await runAutoBackupCycle();
      if (!active) return;
      if (cycle.dailyRan) {
        toast.success('24-hour automatic backup saved to your backup folder.');
      }
      if (cycle.monthlySummary) {
        setGrowthSummary(cycle.monthlySummary);
        setMonthlyBackupPath(cycle.monthlyPath);
        setGrowthModalOpen(true);
      }
    }

    initDesktopBackupFlow();
    const interval = setInterval(async () => {
      const cycle = await runAutoBackupCycle();
      if (cycle.dailyRan) {
        toast.success('24-hour automatic backup saved.');
      }
      if (cycle.monthlySummary) {
        setGrowthSummary(cycle.monthlySummary);
        setMonthlyBackupPath(cycle.monthlyPath);
        setGrowthModalOpen(true);
      }
    }, 15 * 60 * 1000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleChooseCustomFolder = async () => {
    const desktop = getDesktopApi();
    if (!desktop) return;
    setIsSelecting(true);
    try {
      const res = await desktop.selectBackupFolder();
      if (!res.canceled && res.config.backupFolder) {
        setChosenFolder(res.config.backupFolder);
        setFolderModalOpen(false);
        toast.success(`Backup folder set: ${res.config.backupFolder}`);
        const cycle = await runAutoBackupCycle({ forceDaily: true });
        if (cycle.dailyRan) {
          toast.success('Initial backup saved to your chosen folder.');
        }
      }
    } finally {
      setIsSelecting(false);
    }
  };

  const handleUseDefaultFolder = async () => {
    const desktop = getDesktopApi();
    if (!desktop) return;
    setIsSelecting(true);
    try {
      const target = chosenFolder || defaultFolder;
      await desktop.setBackupConfig({ backupFolder: target, promptDismissed: true });
      setFolderModalOpen(false);
      toast.success(`Backup folder set: ${target}`);
      const cycle = await runAutoBackupCycle({ forceDaily: true });
      if (cycle.dailyRan) {
        toast.success('Initial backup saved to your InvoicePro folder.');
      }
    } finally {
      setIsSelecting(false);
    }
  };

  const handleSkipForNow = async () => {
    const desktop = getDesktopApi();
    if (desktop) {
      await desktop.setBackupConfig({ promptDismissed: true });
    }
    setFolderModalOpen(false);
  };

  return (
    <>
      {/* First-Launch Offline Backup Folder Prompt */}
      <Dialog open={folderModalOpen} onOpenChange={setFolderModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5 text-primary" />
              Choose Your Offline Backup Folder
            </DialogTitle>
            <DialogDescription>
              InvoicePro stores your business data locally and automatically creates a backup every 24 hours plus a monthly growth archive when a new month begins.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="p-3.5 rounded-xl border bg-muted/30 space-y-1.5">
              <div className="font-semibold text-foreground">Recommended Folder Location</div>
              <div className="font-mono text-[11px] break-all text-primary bg-background p-2 rounded-lg border">
                {chosenFolder || defaultFolder}
              </div>
              <p className="text-muted-foreground leading-relaxed pt-1">
                Subfolders created automatically: <code>daily-backups</code> (every 24h), <code>monthly-backups</code> (every new month), and <code>pre-update-backups</code>.
              </p>
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="ghost" size="sm" onClick={handleSkipForNow} disabled={isSelecting}>
              Ask Later in Settings
            </Button>
            <Button variant="outline" size="sm" onClick={handleChooseCustomFolder} disabled={isSelecting} className="gap-1.5">
              <FolderOpen className="h-4 w-4" /> Browse Folder...
            </Button>
            <Button size="sm" onClick={handleUseDefaultFolder} disabled={isSelecting} className="gap-1.5 font-semibold">
              <HardDriveDownload className="h-4 w-4" /> Use This Folder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Month Growth Summary & Auto-Archive Modal */}
      <Dialog open={growthModalOpen} onOpenChange={setGrowthModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-600" />
              New Month Started — {growthSummary?.monthLabel} Recap
            </DialogTitle>
            <DialogDescription>
              Happy New Month! Your monthly backup archive has been saved and here is your business growth summary.
            </DialogDescription>
          </DialogHeader>

          {growthSummary && (
            <div className="space-y-4 py-2 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border bg-card space-y-1">
                  <div className="text-muted-foreground flex items-center justify-between">
                    <span>Total Revenue</span>
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                  </div>
                  <div className="text-lg font-bold font-mono text-foreground">
                    {formatCurrency(growthSummary.revenue)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {growthSummary.revenueGrowthPct === null
                      ? `Prior (${growthSummary.prevMonthLabel}): ${formatCurrency(growthSummary.prevRevenue)}`
                      : `${growthSummary.revenueGrowthPct >= 0 ? '+' : ''}${growthSummary.revenueGrowthPct.toFixed(1)}% vs ${growthSummary.prevMonthLabel}`}
                  </div>
                </div>

                <div className="p-3 rounded-xl border bg-card space-y-1">
                  <div className="text-muted-foreground flex items-center justify-between">
                    <span>Net Profit</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div className="text-lg font-bold font-mono text-foreground">
                    {formatCurrency(growthSummary.netProfit)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {growthSummary.profitGrowthPct === null
                      ? `Expenses: ${formatCurrency(growthSummary.expenses)}`
                      : `${growthSummary.profitGrowthPct >= 0 ? '+' : ''}${growthSummary.profitGrowthPct.toFixed(1)}% vs ${growthSummary.prevMonthLabel}`}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl border bg-muted/20">
                  <div className="text-base font-bold font-mono">{growthSummary.invoiceCount}</div>
                  <div className="text-[11px] text-muted-foreground">Invoices</div>
                </div>
                <div className="p-2.5 rounded-xl border bg-muted/20">
                  <div className="text-base font-bold font-mono">{formatCurrency(growthSummary.gstCollected)}</div>
                  <div className="text-[11px] text-muted-foreground">GST Collected</div>
                </div>
                <div className="p-2.5 rounded-xl border bg-muted/20">
                  <div className="text-base font-bold font-mono">{growthSummary.newCustomers}</div>
                  <div className="text-[11px] text-muted-foreground">New Customers</div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border bg-emerald-500/5 border-emerald-500/20">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    Top Product: {growthSummary.topProductName}
                  </div>
                  {monthlyBackupPath && (
                    <div className="text-[11px] text-muted-foreground font-mono truncate">
                      Archived: {monthlyBackupPath}
                    </div>
                  )}
                </div>
                <Badge variant="outline" className="shrink-0">
                  <Calendar className="h-3 w-3 mr-1" /> {growthSummary.monthKey}
                </Badge>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            {getDesktopApi() && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => getDesktopApi()?.openBackupFolder()}
                className="gap-1.5"
              >
                <FolderOpen className="h-4 w-4" /> Open Backup Folder
              </Button>
            )}
            <Button size="sm" onClick={() => setGrowthModalOpen(false)}>
              Continue to Dashboard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
