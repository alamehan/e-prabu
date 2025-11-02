"use client";

import { useState } from "react";
import { Eye, CheckCircle2, AlertCircle, Printer } from "lucide-react";
import { toast } from "sonner";
import { generateRABPDF } from "~/components/pdf/rab-pdf";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { formatCurrency } from "~/lib/utils";
import { ApproveDialog } from "./approve-dialog";
import { RejectDialog } from "./reject-dialog";
import type { RouterOutputs } from "~/trpc/react";

type ProjectWithDetails = RouterOutputs["project"]["getById"];

interface ProjectReviewModalProps {
  project: ProjectWithDetails | null | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApproveSuccess?: () => void;
  onRejectSuccess?: () => void;
}

export function ProjectReviewModal({
  project,
  open,
  onOpenChange,
  onApproveSuccess,
  onRejectSuccess,
}: ProjectReviewModalProps) {
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  if (!project) return null;

  const canApproveOrReject = project.status === "MENUNGGU_APPROVAL";

  const handlePrintRAB = async () => {
    setIsGeneratingPDF(true);
    toast.loading("Generating PDF...", { id: "pdf-generation" });
    
    try {
      const result = await generateRABPDF(project);
      
      if (result.success) {
        toast.success(`PDF berhasil diunduh: ${result.filename}`, { id: "pdf-generation" });
      } else {
        toast.error(`Gagal generate PDF: ${result.error}`, { id: "pdf-generation" });
      }
    } catch (error) {
      toast.error("Terjadi kesalahan saat generate PDF", { id: "pdf-generation" });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // Calculate CORRECT subtotal from RAB items
  const subtotal = project.rab_items.reduce((sum, item) => {
    const value = typeof item.jumlah_biaya === "object" 
      ? parseFloat(item.jumlah_biaya.toString()) 
      : Number(item.jumlah_biaya);
    return sum + value;
  }, 0);
  
  // Use frozen PPN percentage from project (set during submit)
  const ppnPercentage = project.ppn_percentage
    ? (typeof project.ppn_percentage === "object"
      ? parseFloat(project.ppn_percentage.toString())
      : Number(project.ppn_percentage))
    : 11; // Default fallback
  
  const ppn = subtotal * (ppnPercentage / 100);
  const grandTotal = subtotal + ppn;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail Proyek</DialogTitle>
            <DialogDescription>
              Review detail informasi proyek dan RAB
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Project Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Informasi Proyek</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-600">Nama Proyek</p>
                  <p className="font-medium">{project.name}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Status</p>
                  <StatusBadge status={project.status} />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Lokasi</p>
                  <p className="font-medium">{project.location}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Instansi</p>
                  <p className="font-medium">{project.institution}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Unit/Satker</p>
                  <p className="font-medium">{project.unit_satker}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Owner</p>
                  <p className="font-medium">{project.owner.full_name}</p>
                </div>
                {project.duration_days && (
                  <div>
                    <p className="text-sm text-slate-600">Durasi</p>
                    <p className="font-medium">{project.duration_days} hari</p>
                  </div>
                )}
                <div className="col-span-2">
                  <p className="text-sm text-slate-600">Deskripsi</p>
                  <p className="font-medium">{project.description}</p>
                </div>
              </div>
            </div>

            {/* RAB Table */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Rincian Anggaran Biaya (RAB)</h3>
              {project.rab_items.length > 0 ? (
                <>
                  <div className="border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[50px]">No</TableHead>
                          <TableHead>Uraian Pekerjaan</TableHead>
                          <TableHead className="text-right">Satuan</TableHead>
                          <TableHead className="text-right">Harga Satuan</TableHead>
                          <TableHead className="text-right">Volume</TableHead>
                          <TableHead className="text-right">Jumlah</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {project.rab_items.map((item, index) => (
                          <TableRow key={item.id}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{item.uraian_pekerjaan}</p>
                                {item.kategori_rab && (
                                  <p className="text-xs text-slate-500">{item.kategori_rab}</p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">{item.satuan}</TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(item.harga_satuan)}
                            </TableCell>
                            <TableCell className="text-right">
                              {(typeof item.volume_total === "object" 
                                ? parseFloat(item.volume_total.toString()) 
                                : Number(item.volume_total)).toFixed(2)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(item.jumlah_biaya)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Totals */}
                  <div className="flex justify-end">
                    <div className="w-80 space-y-2 border-t pt-4">
                      <div className="flex justify-between">
                        <span className="text-sm">Subtotal:</span>
                        <span className="font-medium">{formatCurrency(subtotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">PPN {ppnPercentage}%:</span>
                        <span className="font-medium">{formatCurrency(ppn)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span className="font-semibold">Total RAB:</span>
                        <span className="text-lg font-bold text-green-600">
                          {formatCurrency(grandTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  Belum ada item RAB
                </div>
              )}
            </div>

            {/* Checklist Results (if completed) */}
            {project.status === "PROYEK_SELESAI" && (project.checklist_items?.length ?? 0) > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Hasil Checklist</h3>
                <div className="rounded-lg border bg-white overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">No</TableHead>
                        <TableHead>Uraian Pekerjaan</TableHead>
                        <TableHead className="text-center w-32">Bobot</TableHead>
                        <TableHead className="text-center w-24">Satuan</TableHead>
                        <TableHead className="text-center w-40">Status</TableHead>
                        <TableHead className="w-64">Keterangan</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(project.checklist_items ?? []).map((item, index) => (
                        <TableRow key={item.id}>
                          <TableCell className="text-center">{index + 1}</TableCell>
                          <TableCell className="font-medium">{item.item_description}</TableCell>
                          <TableCell className="text-center">{Number(item.bobot).toFixed(2)}</TableCell>
                          <TableCell className="text-center">{item.satuan}</TableCell>
                          <TableCell className="text-center">
                            {item.status === "SESUAI" ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                                <CheckCircle2 className="h-3 w-3" />
                                Sesuai
                              </span>
                            ) : item.status === "TIDAK_SESUAI" ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                                <AlertCircle className="h-3 w-3" />
                                Tidak Sesuai
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-slate-600">
                            {item.keterangan || <span className="text-slate-400">-</span>}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between items-center pt-4 border-t">
            <Button
              variant="outline"
              onClick={handlePrintRAB}
              disabled={isGeneratingPDF}
            >
              <Printer className="h-4 w-4 mr-2" />
              {isGeneratingPDF ? "Generating..." : "Print RAB"}
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Tutup
              </Button>
            {canApproveOrReject && (
              <>
                <Button
                  variant="destructive"
                  onClick={() => setShowRejectDialog(true)}
                >
                  Tolak
                </Button>
                <Button
                  variant="default"
                  onClick={() => setShowApproveDialog(true)}
                >
                  Setujui
                </Button>
              </>
            )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Approve Dialog */}
      <ApproveDialog
        project={project}
        open={showApproveDialog}
        onOpenChange={setShowApproveDialog}
        onSuccess={() => {
          setShowApproveDialog(false);
          onOpenChange(false);
          onApproveSuccess?.();
        }}
      />

      {/* Reject Dialog */}
      <RejectDialog
        project={project}
        open={showRejectDialog}
        onOpenChange={setShowRejectDialog}
        onSuccess={() => {
          setShowRejectDialog(false);
          onOpenChange(false);
          onRejectSuccess?.();
        }}
      />
    </>
  );
}

// Status Badge Component
function StatusBadge({ status }: { status: string }) {
  const statusConfig = {
    DRAFT: {
      label: "Draft",
      className: "bg-slate-100 text-slate-700 border-slate-300",
    },
    MENUNGGU_APPROVAL: {
      label: "Menunggu Approval",
      className: "bg-amber-100 text-amber-700 border-amber-300",
    },
    PROYEK_AKTIF: {
      label: "Proyek Aktif",
      className: "bg-green-100 text-green-700 border-green-300",
    },
    PROYEK_SELESAI: {
      label: "Proyek Selesai",
      className: "bg-blue-100 text-blue-700 border-blue-300",
    },
  };

  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.DRAFT;

  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  );
}
