"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Label } from "~/components/ui/label";
import { api } from "~/trpc/react";
import { toast } from "sonner";
import { formatCurrency } from "~/lib/utils";

type Project = {
  id: string;
  name: string;
  total_rab_value: string | number;
};

interface ApproveDialogProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ApproveDialog({
  project,
  open,
  onOpenChange,
  onSuccess,
}: ApproveDialogProps) {
  const [isConfirmed, setIsConfirmed] = useState(false);

  const approveMutation = api.project.approve.useMutation({
    onSuccess: () => {
      toast.success("Proyek berhasil disetujui", {
        description: "Status proyek telah diubah menjadi Proyek Aktif",
      });
      setIsConfirmed(false);
      onSuccess?.();
    },
    onError: (error) => {
      toast.error("Gagal menyetujui proyek", {
        description: error.message,
      });
    },
  });

  const handleApprove = () => {
    if (!isConfirmed) return;
    approveMutation.mutate({ id: project.id });
  };

  const handleClose = () => {
    if (!approveMutation.isPending) {
      setIsConfirmed(false);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Setujui RAB</DialogTitle>
          <DialogDescription>
            Konfirmasi persetujuan RAB proyek berikut
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg border bg-slate-50 p-4 space-y-2">
            <div>
              <p className="text-sm text-slate-600">Nama Proyek</p>
              <p className="font-semibold">{project.name}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Total RAB</p>
              <p className="text-lg font-bold text-green-600">
                {formatCurrency(project.total_rab_value)}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 border rounded-lg p-4">
            <Checkbox
              id="confirm-approve"
              checked={isConfirmed}
              onCheckedChange={(checked) => setIsConfirmed(checked === true)}
              disabled={approveMutation.isPending}
            />
            <Label
              htmlFor="confirm-approve"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              Saya yakin menyetujui RAB ini
            </Label>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={approveMutation.isPending}
          >
            Batal
          </Button>
          <Button
            onClick={handleApprove}
            disabled={!isConfirmed || approveMutation.isPending}
          >
            {approveMutation.isPending ? "Memproses..." : "Ya, Setujui"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
