"use client";

import { useState } from "react";
import { api, type RouterOutputs } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { Checkbox } from "~/components/ui/checkbox";
import { CheckCircle2, AlertCircle, Edit3 } from "lucide-react";
import { toast } from "sonner";
import type { ChecklistStatus } from "@prisma/client";

type ChecklistFormProps = {
  project: RouterOutputs["project"]["getById"];
  onUpdate: () => void;
};

type ChecklistItemData = {
  item_description: string;
  bobot: number;
  satuan: string;
  status: ChecklistStatus;
  keterangan: string;
};

export function ChecklistForm({ project, onUpdate }: ChecklistFormProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [checklistData, setChecklistData] = useState<Record<string, ChecklistItemData>>({});

  const isCompleted = project.status === "PROYEK_SELESAI";
  const hasChecklist = (project.checklist_items?.length ?? 0) > 0;

  // Initialize checklist from RAB items
  const initializeChecklist = () => {
    const data: Record<string, ChecklistItemData> = {};
    (project.rab_items ?? []).forEach((item, index) => {
      const existing = (project.checklist_items ?? []).find(c => c.item_description === item.uraian_pekerjaan);
      data[`item-${index}`] = {
        item_description: item.uraian_pekerjaan,
        bobot: Number(item.volume_total),
        satuan: item.satuan,
        status: existing?.status || "NA",
        keterangan: existing?.keterangan || "",
      };
    });
    setChecklistData(data);
    setIsEditing(true);
  };

  // Initialize for edit mode
  const startEditing = () => {
    const data: Record<string, ChecklistItemData> = {};
    (project.checklist_items ?? []).forEach((item, index) => {
      data[`item-${index}`] = {
        item_description: item.item_description,
        bobot: Number(item.bobot),
        satuan: item.satuan,
        status: item.status,
        keterangan: item.keterangan || "",
      };
    });
    setChecklistData(data);
    setIsEditing(true);
  };

  const completeProjectMutation = api.project.complete.useMutation({
    onSuccess: () => {
      toast.success("Proyek berhasil ditandai selesai!");
      setIsEditing(false);
      onUpdate();
    },
    onError: (error) => {
      toast.error("Gagal menyelesaikan proyek", { description: error.message });
    },
  });

  const updateChecklistMutation = api.project.updateChecklist.useMutation({
    onSuccess: () => {
      toast.success("Checklist berhasil diperbarui!");
      setIsEditing(false);
      onUpdate();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui checklist", { description: error.message });
    },
  });

  const handleStatusChange = (itemKey: string, status: ChecklistStatus) => {
    setChecklistData((prev) => ({
      ...prev,
      [itemKey]: { ...prev[itemKey]!, status },
    }));
  };

  const handleKeteranganChange = (itemKey: string, keterangan: string) => {
    setChecklistData((prev) => ({
      ...prev,
      [itemKey]: { ...prev[itemKey]!, keterangan },
    }));
  };

  const handleSubmit = () => {
    const items = Object.values(checklistData);
    
    // Validation: at least one item must be SESUAI or TIDAK_SESUAI
    const hasValidStatus = items.some(item => item.status !== "NA");
    if (!hasValidStatus) {
      toast.error("Minimal satu item harus ditandai Sesuai atau Tidak Sesuai");
      return;
    }

    if (isCompleted) {
      // Update existing checklist
      updateChecklistMutation.mutate({
        project_id: project.id,
        items: items.map((item, index) => ({
          item_description: item.item_description,
          bobot: item.bobot,
          satuan: item.satuan,
          status: item.status,
          keterangan: item.keterangan || null,
          sort_order: index,
        })),
      });
    } else {
      // Complete project and create checklist
      completeProjectMutation.mutate({
        project_id: project.id,
        items: items.map((item, index) => ({
          item_description: item.item_description,
          bobot: item.bobot,
          satuan: item.satuan,
          status: item.status,
          keterangan: item.keterangan || null,
          sort_order: index,
        })),
      });
    }
  };

  // CTA Banner (not completed, no checklist)
  if (!isCompleted && !hasChecklist && !isEditing) {
    return (
      <div className="space-y-4">
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="h-8 w-8 text-green-600 mt-1" />
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-green-900 mb-2">
                Proyek sudah selesai?
              </h3>
              <p className="text-green-700 mb-4">
                Isi form checklist untuk menandai proyek ini sebagai selesai dan dokumentasikan hasil pekerjaan
              </p>
              <Button onClick={initializeChecklist} className="bg-green-600 hover:bg-green-700">
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Tandai Selesai dan Isi Form
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Editing mode (form)
  if (isEditing) {
    return (
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-blue-800">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm font-medium">
              Tandai setiap item pekerjaan sebagai Sesuai atau Tidak Sesuai, dan berikan keterangan jika diperlukan
            </p>
          </div>
        </div>

        <div className="rounded-lg border bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">No</TableHead>
                <TableHead>Uraian Pekerjaan</TableHead>
                <TableHead className="text-center w-32">Bobot</TableHead>
                <TableHead className="text-center w-24">Satuan</TableHead>
                <TableHead className="text-center w-32">Sesuai</TableHead>
                <TableHead className="text-center w-40">Tidak Sesuai</TableHead>
                <TableHead className="w-64">Keterangan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(checklistData).map(([key, item], index) => (
                <TableRow key={key}>
                  <TableCell className="text-center">{index + 1}</TableCell>
                  <TableCell className="font-medium">{item.item_description}</TableCell>
                  <TableCell className="text-center">{item.bobot.toFixed(2)}</TableCell>
                  <TableCell className="text-center">{item.satuan}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center">
                      <Checkbox
                        checked={item.status === "SESUAI"}
                        onCheckedChange={(checked) =>
                          handleStatusChange(key, checked ? "SESUAI" : "NA")
                        }
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center">
                      <Checkbox
                        checked={item.status === "TIDAK_SESUAI"}
                        onCheckedChange={(checked) =>
                          handleStatusChange(key, checked ? "TIDAK_SESUAI" : "NA")
                        }
                      />
                    </div>
                  </TableCell>
                  <TableCell>
                    <Textarea
                      value={item.keterangan}
                      onChange={(e) => handleKeteranganChange(key, e.target.value)}
                      placeholder="Keterangan (opsional)"
                      rows={2}
                      className="text-sm"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex gap-3 justify-end">
          <Button
            variant="outline"
            onClick={() => setIsEditing(false)}
            disabled={completeProjectMutation.isPending || updateChecklistMutation.isPending}
          >
            Batal
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={completeProjectMutation.isPending || updateChecklistMutation.isPending}
            className="bg-green-600 hover:bg-green-700"
          >
            {completeProjectMutation.isPending || updateChecklistMutation.isPending
              ? "Menyimpan..."
              : isCompleted
              ? "Simpan Perubahan"
              : "Tandai Selesai"}
          </Button>
        </div>
      </div>
    );
  }

  // View-only mode (completed)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3">
          <div className="flex items-center gap-2 text-green-800">
            <CheckCircle2 className="h-5 w-5" />
            <p className="text-sm font-semibold">Proyek telah selesai dan checklist sudah terisi</p>
          </div>
        </div>
        <Button onClick={startEditing} variant="outline" size="sm">
          <Edit3 className="mr-2 h-4 w-4" />
          Edit Checklist
        </Button>
      </div>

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
  );
}
