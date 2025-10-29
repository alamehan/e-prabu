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
import { Textarea } from "~/components/ui/textarea";
import { Label } from "~/components/ui/label";
import { api } from "~/trpc/react";
import { toast } from "sonner";

type Project = {
  id: string;
  name: string;
};

interface RejectDialogProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function RejectDialog({
  project,
  open,
  onOpenChange,
  onSuccess,
}: RejectDialogProps) {
  const [reason, setReason] = useState("");

  const rejectMutation = api.project.reject.useMutation({
    onSuccess: () => {
      toast.success("Proyek berhasil ditolak", {
        description: "Status proyek telah dikembalikan menjadi Draft",
      });
      setReason("");
      onSuccess?.();
    },
    onError: (error) => {
      toast.error("Gagal menolak proyek", {
        description: error.message,
      });
    },
  });

  const handleReject = () => {
    if (reason.trim().length < 10) {
      toast.error("Alasan penolakan terlalu pendek", {
        description: "Minimal 10 karakter",
      });
      return;
    }
    rejectMutation.mutate({
      id: project.id,
      rejection_reason: reason.trim(),
    });
  };

  const handleClose = () => {
    if (!rejectMutation.isPending) {
      setReason("");
      onOpenChange(false);
    }
  };

  const isValid = reason.trim().length >= 10;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tolak RAB</DialogTitle>
          <DialogDescription>
            Berikan alasan penolakan untuk proyek berikut
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg border bg-slate-50 p-4">
            <p className="text-sm text-slate-600">Nama Proyek</p>
            <p className="font-semibold">{project.name}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="rejection-reason">
              Alasan Penolakan <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="rejection-reason"
              placeholder="Jelaskan alasan penolakan RAB (minimal 10 karakter)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={rejectMutation.isPending}
              className="min-h-[120px] resize-none"
            />
            <p className="text-xs text-slate-500">
              {reason.trim().length}/10 karakter minimum
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={rejectMutation.isPending}
          >
            Batal
          </Button>
          <Button
            variant="destructive"
            onClick={handleReject}
            disabled={!isValid || rejectMutation.isPending}
          >
            {rejectMutation.isPending ? "Memproses..." : "Ya, Tolak"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
