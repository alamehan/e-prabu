"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "~/components/ui/alert-dialog";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { ArrowLeft, Info, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

type SettingsFormData = {
  unit_name: string;
  ppn_percentage: string;
  jasa_kontraktor_percentage: string;
};

export default function SettingsPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<SettingsFormData>({
    unit_name: "",
    ppn_percentage: "",
    jasa_kontraktor_percentage: "",
  });
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingChanges, setPendingChanges] = useState<SettingsFormData | null>(null);

  // Query settings
  const { data: settings, isLoading } = api.settings.getAll.useQuery();
  const utils = api.useUtils();

  // Update mutation
  const updateMutation = api.settings.update.useMutation({
    onSuccess: async () => {
      toast.success("Pengaturan berhasil diperbarui");
      setShowConfirmDialog(false);
      setPendingChanges(null);
      
      // Invalidate all related queries to refetch with new settings
      await utils.settings.invalidate(); // Settings themselves
      await utils.project.invalidate();  // Project data
      await utils.masterData.invalidate(); // Master data
      
      toast.info("Data proyek diperbarui dengan pengaturan baru");
    },
    onError: (error) => {
      toast.error("Gagal memperbarui pengaturan", {
        description: error.message,
      });
    },
  });

  // Load settings into form
  useEffect(() => {
    if (settings) {
      setFormData({
        unit_name: settings.unit_name || "",
        ppn_percentage: settings.ppn_percentage || "11",
        jasa_kontraktor_percentage: settings.jasa_kontraktor_percentage || "10",
      });
    }
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.unit_name.trim()) {
      toast.error("Nama unit wajib diisi");
      return;
    }

    const ppn = parseFloat(formData.ppn_percentage);
    if (isNaN(ppn) || ppn < 0 || ppn > 100) {
      toast.error("PPN harus berupa angka antara 0-100");
      return;
    }

    const jasa = parseFloat(formData.jasa_kontraktor_percentage);
    if (isNaN(jasa) || jasa < 0 || jasa > 100) {
      toast.error("Jasa Kontraktor harus berupa angka antara 0-100");
      return;
    }

    // Show confirmation dialog
    setPendingChanges(formData);
    setShowConfirmDialog(true);
  };

  const handleConfirm = () => {
    if (!pendingChanges) return;

    updateMutation.mutate({
      unit_name: pendingChanges.unit_name,
      ppn_percentage: parseFloat(pendingChanges.ppn_percentage),
      jasa_kontraktor_percentage: parseFloat(pendingChanges.jasa_kontraktor_percentage),
    });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/dashboard/atasan")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Pengaturan Sistem</h1>
            <p className="text-slate-600 mt-1">Memuat...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.push("/dashboard/atasan")}
          title="Kembali ke Dashboard"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Pengaturan Sistem</h1>
          <p className="text-slate-600 mt-1">
            Kelola parameter default untuk proyek baru
          </p>
        </div>
      </div>

      {/* Important Notice */}
      <Alert className="border-amber-200 bg-amber-50">
        <Info className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-900">
          <strong>Catatan Penting:</strong> Perubahan pengaturan ini <strong>hanya akan mempengaruhi proyek baru dengan status DRAFT</strong>.
          <br />
          Proyek yang sudah di-submit, aktif, atau selesai menggunakan nilai yang sudah di-freeze untuk integritas dokumen kontraktual.
        </AlertDescription>
      </Alert>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Unit/Organisasi Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Informasi Organisasi</CardTitle>
            <CardDescription>
              Informasi unit/organisasi yang akan digunakan dalam sistem
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="unit_name">Nama Unit/Organisasi *</Label>
              <Input
                id="unit_name"
                value={formData.unit_name}
                onChange={(e) =>
                  setFormData({ ...formData, unit_name: e.target.value })
                }
                placeholder="Contoh: Dinas Pekerjaan Umum"
              />
              <p className="text-xs text-slate-500 mt-1">
                Nama unit/organisasi yang bertanggung jawab atas proyek
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Tax Parameters */}
        <Card>
          <CardHeader>
            <CardTitle>Parameter Pajak & Biaya</CardTitle>
            <CardDescription>
              Persentase default untuk perhitungan RAB proyek DRAFT
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* PPN */}
            <div>
              <Label htmlFor="ppn_percentage">PPN (Pajak Pertambahan Nilai) % *</Label>
              <Input
                id="ppn_percentage"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={formData.ppn_percentage}
                onChange={(e) =>
                  setFormData({ ...formData, ppn_percentage: e.target.value })
                }
                placeholder="11"
              />
              <p className="text-xs text-slate-500 mt-1">
                Persentase PPN yang diterapkan pada perhitungan RAB (0-100)
              </p>
            </div>

            {/* Jasa Kontraktor */}
            <div>
              <Label htmlFor="jasa_kontraktor_percentage">
                Jasa Kontraktor % *
              </Label>
              <Input
                id="jasa_kontraktor_percentage"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={formData.jasa_kontraktor_percentage}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    jasa_kontraktor_percentage: e.target.value,
                  })
                }
                placeholder="10"
              />
              <p className="text-xs text-slate-500 mt-1">
                Persentase jasa kontraktor yang diterapkan pada perhitungan RAB (0-100)
              </p>
            </div>

            {/* Info Box */}
            <Alert className="border-blue-200 bg-blue-50">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900 text-sm">
                <strong>Cara Kerja:</strong>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>
                    Nilai ini digunakan sebagai <strong>default</strong> untuk proyek baru dengan status <strong>DRAFT</strong>
                  </li>
                  <li>
                    Saat proyek di-<strong>submit</strong>, nilai PPN & Jasa Kontraktor akan <strong>di-freeze</strong> (disimpan di proyek)
                  </li>
                  <li>
                    Proyek yang sudah di-submit, aktif, atau selesai <strong>tidak terpengaruh</strong> oleh perubahan ini
                  </li>
                  <li>
                    Ini memastikan <strong>integritas dokumen kontraktual</strong> tidak berubah setelah approval
                  </li>
                </ul>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/dashboard/atasan")}
          >
            Batal
          </Button>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? "Menyimpan..." : "Simpan Pengaturan"}
          </Button>
        </div>
      </form>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Konfirmasi Perubahan Pengaturan
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>
                Anda akan mengubah pengaturan sistem dengan nilai berikut:
              </p>
              <div className="bg-slate-50 p-3 rounded-lg space-y-1 text-sm">
                <div>
                  <strong>Nama Unit:</strong> {pendingChanges?.unit_name}
                </div>
                <div>
                  <strong>PPN:</strong> {pendingChanges?.ppn_percentage}%
                </div>
                <div>
                  <strong>Jasa Kontraktor:</strong>{" "}
                  {pendingChanges?.jasa_kontraktor_percentage}%
                </div>
              </div>
              <Alert className="border-amber-200 bg-amber-50">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-900 text-sm">
                  <strong>Perhatian:</strong> Perubahan ini hanya akan mempengaruhi <strong>proyek DRAFT</strong>.
                  <br />
                  Proyek yang sudah di-submit/aktif/selesai tetap menggunakan nilai yang sudah di-freeze.
                </AlertDescription>
              </Alert>
              <p className="text-sm">Apakah Anda yakin ingin melanjutkan?</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingChanges(null)}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Menyimpan..." : "Ya, Simpan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
