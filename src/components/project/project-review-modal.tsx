"use client";

import { useState } from "react";
import { CheckCircle2, AlertCircle, Printer } from "lucide-react";
import { toast } from "sonner";
import { generateRABPDF } from "~/components/pdf/rab-pdf";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { ApproveDialog } from "./approve-dialog";
import { RejectDialog } from "./reject-dialog";
import { RABReadOnlyView } from "~/components/rab/rab-readonly-view";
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
  const [activeTab, setActiveTab] = useState("info");

  if (!project) return null;

  const canApproveOrReject = project.status === "MENUNGGU_APPROVAL";
  const hasChecklist = (project.checklist_items?.length ?? 0) > 0 && 
    (project.status === "PROYEK_AKTIF" || project.status === "PROYEK_SELESAI");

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
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Detail Proyek: {project.name}</DialogTitle>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="info">📋 Info Proyek</TabsTrigger>
              <TabsTrigger value="rab">💰 RAB</TabsTrigger>
              <TabsTrigger value="checklist" disabled={!hasChecklist}>
                ✅ Checklist {!hasChecklist && "(Belum ada)"}
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Project Info */}
            <TabsContent value="info" className="flex-1 overflow-y-auto space-y-4">
              <div className="space-y-4">
                {/* Cover Photo */}
                {project.cover_photo_url && (
                  <div className="relative w-full h-48 rounded-lg overflow-hidden">
                    <img
                      src={project.cover_photo_url}
                      alt={project.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Status & Basic Info */}
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">{project.name}</h2>
                    <p className="text-slate-600 mt-1">{project.location}</p>
                  </div>
                  <StatusBadge status={project.status} />
                </div>

                {/* Rejection Reason */}
                {project.rejection_reason && (
                  <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                    <p className="text-sm font-semibold text-red-900 mb-1">Alasan Penolakan:</p>
                    <p className="text-sm text-red-700">{project.rejection_reason}</p>
                  </div>
                )}

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg">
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
                  {project.approved_by && (
                    <div>
                      <p className="text-sm text-slate-600">Disetujui oleh</p>
                      <p className="font-medium">{project.approved_by.full_name}</p>
                    </div>
                  )}
                  <div className="col-span-2">
                    <p className="text-sm text-slate-600">Deskripsi</p>
                    <p className="font-medium">{project.description}</p>
                  </div>
                </div>

                {/* Timeline */}
                <div className="bg-white p-4 rounded-lg border">
                  <h3 className="font-semibold mb-3">Timeline</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Dibuat:</span>
                      <span className="font-medium">
                        {new Date(project.created_at).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    {project.submitted_at && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Disubmit:</span>
                        <span className="font-medium">
                          {new Date(project.submitted_at).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    )}
                    {project.approved_at && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Disetujui:</span>
                        <span className="font-medium">
                          {new Date(project.approved_at).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    )}
                    {project.completed_at && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Selesai:</span>
                        <span className="font-medium">
                          {new Date(project.completed_at).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Tab 2: RAB */}
            <TabsContent value="rab" className="flex-1 overflow-y-auto">
              <RABReadOnlyView project={project} />
            </TabsContent>

            {/* Tab 3: Checklist */}
            <TabsContent value="checklist" className="flex-1 overflow-y-auto">
              <div className="space-y-4">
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
            </TabsContent>
          </Tabs>

          {/* Action Buttons */}
          <div className="flex justify-between items-center pt-4 border-t mt-4">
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
