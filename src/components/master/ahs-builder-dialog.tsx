"use client";

import { useState, useMemo } from "react";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { calculateAHSUnitPrice } from "~/lib/calculations";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
};

type AHSBuilderDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pekerjaanId: string;
  pekerjaanName: string;
};

export function AHSBuilderDialog({ open, onOpenChange, pekerjaanId, pekerjaanName }: AHSBuilderDialogProps) {
  const utils = api.useUtils();
  // Separate state for each resource type
  const [selectedUpahId, setSelectedUpahId] = useState("");
  const [upahCoefficient, setUpahCoefficient] = useState("");
  const [selectedBahanId, setSelectedBahanId] = useState("");
  const [bahanCoefficient, setBahanCoefficient] = useState("");
  const [selectedAlatId, setSelectedAlatId] = useState("");
  const [alatCoefficient, setAlatCoefficient] = useState("");

  const { data: components = [], refetch: refetchComponents } = api.masterData.getAHSComponentsByPekerjaan.useQuery(
    { pekerjaan_id: pekerjaanId },
    { enabled: open }
  );

  const { data: upahList = [] } = api.masterData.getResourceAll.useQuery({ type: "UPAH" });
  const { data: bahanList = [] } = api.masterData.getResourceAll.useQuery({ type: "BAHAN" });
  const { data: alatList = [] } = api.masterData.getResourceAll.useQuery({ type: "ALAT" });
  const { data: settingsData } = api.settings.getAll.useQuery();

  const createComponent = api.masterData.createAHSComponent.useMutation({
    onSuccess: () => {
      toast.success("Komponen berhasil ditambahkan");
      refetchComponents();
    },
    onError: (error) => {
      toast.error("Gagal menambahkan komponen", { description: error.message });
    },
  });

  const deleteComponent = api.masterData.deleteAHSComponent.useMutation({
    onSuccess: () => {
      toast.success("Komponen berhasil dihapus");
      refetchComponents();
    },
    onError: (error) => {
      toast.error("Gagal menghapus komponen", { description: error.message });
    },
  });

  const recalculateMutation = api.masterData.recalculateUnitPrice.useMutation({
    onSuccess: async (data) => {
      toast.success(`Unit price berhasil dihitung: ${formatCurrency(data.unit_price)}`);
      // Refresh master pekerjaan list to update table
      await utils.masterData.getPekerjaanAll.invalidate();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("Gagal menghitung unit price", { description: error.message });
    },
  });

  const upahComponents = components.filter((c) => c.resource.type === "UPAH");
  const bahanComponents = components.filter((c) => c.resource.type === "BAHAN");
  const alatComponents = components.filter((c) => c.resource.type === "ALAT");

  const breakdown = useMemo(() => {
    const jasaPercentage = settingsData?.jasa_kontraktor_percentage 
      ? parseFloat(settingsData.jasa_kontraktor_percentage) 
      : 10;
    return calculateAHSUnitPrice(
      components.map((c) => ({
        resource: { type: c.resource.type, price: c.resource.price },
        coefficient: c.coefficient,
      })),
      jasaPercentage
    );
  }, [components, settingsData]);

  const handleAddUpah = () => {
    if (!selectedUpahId || !upahCoefficient) return;
    const coef = parseFloat(upahCoefficient);
    if (isNaN(coef) || coef <= 0) {
      toast.error("Koefisien harus berupa angka positif");
      return;
    }
    createComponent.mutate({
      pekerjaan_id: pekerjaanId,
      resource_id: selectedUpahId,
      coefficient: coef,
      sort_order: components.length,
    });
    setSelectedUpahId("");
    setUpahCoefficient("");
  };

  const handleAddBahan = () => {
    if (!selectedBahanId || !bahanCoefficient) return;
    const coef = parseFloat(bahanCoefficient);
    if (isNaN(coef) || coef <= 0) {
      toast.error("Koefisien harus berupa angka positif");
      return;
    }
    createComponent.mutate({
      pekerjaan_id: pekerjaanId,
      resource_id: selectedBahanId,
      coefficient: coef,
      sort_order: components.length,
    });
    setSelectedBahanId("");
    setBahanCoefficient("");
  };

  const handleAddAlat = () => {
    if (!selectedAlatId || !alatCoefficient) return;
    const coef = parseFloat(alatCoefficient);
    if (isNaN(coef) || coef <= 0) {
      toast.error("Koefisien harus berupa angka positif");
      return;
    }
    createComponent.mutate({
      pekerjaan_id: pekerjaanId,
      resource_id: selectedAlatId,
      coefficient: coef,
      sort_order: components.length,
    });
    setSelectedAlatId("");
    setAlatCoefficient("");
  };

  const handleSave = () => {
    recalculateMutation.mutate({ pekerjaan_id: pekerjaanId });
  };

  const renderComponentTable = (comps: any[], type: string) => (
    <div className="space-y-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nama</TableHead>
            <TableHead>Satuan</TableHead>
            <TableHead>Harga</TableHead>
            <TableHead>Koefisien</TableHead>
            <TableHead>Jumlah</TableHead>
            <TableHead>Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {comps.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-slate-500">
                Belum ada komponen {type.toLowerCase()}
              </TableCell>
            </TableRow>
          ) : (
            comps.map((c) => {
              const price = typeof c.resource.price === "object" ? parseFloat(c.resource.price.toString()) : Number(c.resource.price);
              const coef = typeof c.coefficient === "object" ? parseFloat(c.coefficient.toString()) : Number(c.coefficient);
              const jumlah = price * coef;
              return (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.resource.name}</TableCell>
                  <TableCell>{c.resource.satuan?.symbol}</TableCell>
                  <TableCell>{formatCurrency(price)}</TableCell>
                  <TableCell>{coef.toFixed(4)}</TableCell>
                  <TableCell className="font-semibold text-green-700">{formatCurrency(jumlah)}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => deleteComponent.mutate({ id: c.id })}>
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Rincian AHS - {pekerjaanName}</DialogTitle>
          <DialogDescription>Kelola komponen upah, bahan, dan alat untuk perhitungan analisa harga satuan</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* UPAH Section */}
          <div className="border rounded-lg p-4 bg-purple-50">
            <h3 className="font-semibold text-lg mb-3">Upah</h3>
            {renderComponentTable(upahComponents, "Upah")}
            <div className="grid grid-cols-4 gap-3 mt-4">
              <div className="col-span-2">
                <Label>Pilih Upah</Label>
                <Select value={selectedUpahId} onValueChange={setSelectedUpahId}>
                  <SelectTrigger><SelectValue placeholder="Pilih upah" /></SelectTrigger>
                  <SelectContent>
                    {upahList.map((r: any) => (
                      <SelectItem key={r.id} value={r.id}>{r.name} - {formatCurrency(typeof r.price === "object" ? parseFloat(r.price.toString()) : Number(r.price))}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Koefisien</Label>
                <Input type="number" step="0.0001" value={upahCoefficient} onChange={(e) => setUpahCoefficient(e.target.value)} placeholder="0.5" />
              </div>
              <div className="flex items-end">
                <Button onClick={handleAddUpah} className="w-full"><Plus className="h-4 w-4 mr-2" />Tambah</Button>
              </div>
            </div>
            <div className="mt-3 text-right font-semibold">Subtotal Upah: {formatCurrency(breakdown.upah_subtotal)}</div>
          </div>

          {/* BAHAN Section */}
          <div className="border rounded-lg p-4 bg-cyan-50">
            <h3 className="font-semibold text-lg mb-3">Bahan</h3>
            {renderComponentTable(bahanComponents, "Bahan")}
            <div className="grid grid-cols-4 gap-3 mt-4">
              <div className="col-span-2">
                <Label>Pilih Bahan</Label>
                <Select value={selectedBahanId} onValueChange={setSelectedBahanId}>
                  <SelectTrigger><SelectValue placeholder="Pilih bahan" /></SelectTrigger>
                  <SelectContent>
                    {bahanList.map((r: any) => (
                      <SelectItem key={r.id} value={r.id}>{r.name} - {formatCurrency(typeof r.price === "object" ? parseFloat(r.price.toString()) : Number(r.price))}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Koefisien</Label>
                <Input type="number" step="0.0001" value={bahanCoefficient} onChange={(e) => setBahanCoefficient(e.target.value)} placeholder="2.5" />
              </div>
              <div className="flex items-end">
                <Button onClick={handleAddBahan} className="w-full"><Plus className="h-4 w-4 mr-2" />Tambah</Button>
              </div>
            </div>
            <div className="mt-3 text-right font-semibold">Subtotal Bahan: {formatCurrency(breakdown.bahan_subtotal)}</div>
          </div>

          {/* ALAT Section */}
          <div className="border rounded-lg p-4 bg-amber-50">
            <h3 className="font-semibold text-lg mb-3">Alat</h3>
            {renderComponentTable(alatComponents, "Alat")}
            <div className="grid grid-cols-4 gap-3 mt-4">
              <div className="col-span-2">
                <Label>Pilih Alat</Label>
                <Select value={selectedAlatId} onValueChange={setSelectedAlatId}>
                  <SelectTrigger><SelectValue placeholder="Pilih alat" /></SelectTrigger>
                  <SelectContent>
                    {alatList.map((r: any) => (
                      <SelectItem key={r.id} value={r.id}>{r.name} - {formatCurrency(typeof r.price === "object" ? parseFloat(r.price.toString()) : Number(r.price))}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Koefisien</Label>
                <Input type="number" step="0.0001" value={alatCoefficient} onChange={(e) => setAlatCoefficient(e.target.value)} placeholder="0.1" />
              </div>
              <div className="flex items-end">
                <Button onClick={handleAddAlat} className="w-full"><Plus className="h-4 w-4 mr-2" />Tambah</Button>
              </div>
            </div>
            <div className="mt-3 text-right font-semibold">Subtotal Alat: {formatCurrency(breakdown.alat_subtotal)}</div>
          </div>

          {/* Totals */}
          <div className="bg-slate-100 rounded-lg p-4 space-y-2">
            <div className="flex justify-between items-center text-lg">
              <span className="font-semibold">Subtotal:</span>
              <span className="font-bold">{formatCurrency(breakdown.subtotal)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-purple-700 font-semibold">Jasa Kontraktor ({breakdown.jasa_kontraktor_percentage}%):</span>
              <span className="font-semibold text-purple-700">{formatCurrency(breakdown.jasa_kontraktor)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between items-center text-xl font-bold">
              <span>Total Unit Price:</span>
              <span className="text-green-700">{formatCurrency(breakdown.total_unit_price)}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Tutup</Button>
          <Button onClick={handleSave} disabled={recalculateMutation.isPending}>
            Simpan & Hitung
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
