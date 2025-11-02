"use client";

import { useState, useMemo } from "react";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "~/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { Checkbox } from "~/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { Plus, Trash2, Send, AlertCircle } from "lucide-react";
import { formatCurrency } from "~/lib/utils";
import { toast } from "sonner";

interface RABBuilderProps {
  project: any;
  isDraft: boolean;
  onUpdate: () => void;
}

export function RABBuilder({ project, isDraft, onUpdate }: RABBuilderProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [addMode, setAddMode] = useState<"master" | "manual">("master");
  const [showVolumeModal, setShowVolumeModal] = useState(false);
  const [selectedRabItem, setSelectedRabItem] = useState<any>(null);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [selectedMasterPekerjaan, setSelectedMasterPekerjaan] = useState<Set<string>>(new Set());
  const [volumeDetails, setVolumeDetails] = useState<any[]>([]);
  const [manualForm, setManualForm] = useState({
    uraian_pekerjaan: "",
    harga_satuan: "",
    satuan: "",
    kategori_rab: "",
  });

  const { data: settingsData } = api.settings.getAll.useQuery();
  const { data: kategoriList = [] } = api.masterData.getKategoriPekerjaanAll.useQuery();
  const { data: masterPekerjaan = [] } = api.masterData.getPekerjaanAll.useQuery();
  const { data: satuanList = [] } = api.masterData.getSatuanAll.useQuery();

  const addRabItemMutation = api.rab.createItem.useMutation({
    onSuccess: () => {
      toast.success("Item berhasil ditambahkan");
      setShowAddModal(false);
      setSelectedMasterPekerjaan(new Set());
      onUpdate();
    },
    onError: (error) => {
      toast.error("Gagal menambahkan item", { description: error.message });
    },
  });

  const updateRabItemMutation = api.rab.updateItem.useMutation({
    onSuccess: () => {
      toast.success("Item berhasil diperbarui");
      onUpdate();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui", { description: error.message });
    },
  });

  const updateVolumeDetailsMutation = api.rab.updateVolumeDetailsForItem.useMutation({
    onSuccess: () => {
      toast.success("Volume berhasil diperbarui");
      setShowVolumeModal(false);
      onUpdate();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui", { description: error.message });
    },
  });

  const deleteRabItemMutation = api.rab.deleteItem.useMutation({
    onSuccess: () => {
      toast.success("Item berhasil dihapus");
      onUpdate();
    },
    onError: (error) => {
      toast.error("Gagal menghapus", { description: error.message });
    },
  });

  const submitProjectMutation = api.project.submit.useMutation({
    onSuccess: () => {
      toast.success("Proyek berhasil disubmit ke Atasan");
      setShowSubmitDialog(false);
      onUpdate();
    },
    onError: (error) => {
      toast.error("Gagal submit proyek", { description: error.message });
    },
  });

  const calculations = useMemo(() => {
    if (!project?.rab_items) return { subtotal: 0, ppn: 0, grandTotal: 0, ppnPercentage: 11 };
    const subtotal = project.rab_items.reduce((sum: number, item: any) => {
      const value = typeof item.jumlah_biaya === "object" ? parseFloat(item.jumlah_biaya.toString()) : Number(item.jumlah_biaya);
      return sum + value;
    }, 0);
    
    // Determine PPN percentage based on project status:
    // - DRAFT: Use live settings (can change)
    // - Non-DRAFT: Use frozen values (document integrity)
    let ppnPercentage: number;
    if (isDraft) {
      // DRAFT: Use live settings
      ppnPercentage = settingsData?.ppn_percentage ? parseFloat(settingsData.ppn_percentage) : 11;
    } else {
      // Non-DRAFT: Use frozen values from project
      ppnPercentage = project.ppn_percentage 
        ? (typeof project.ppn_percentage === "object" 
          ? parseFloat(project.ppn_percentage.toString()) 
          : Number(project.ppn_percentage))
        : 11;
    }
    
    const ppn = subtotal * (ppnPercentage / 100);
    return { subtotal, ppn, grandTotal: subtotal + ppn, ppnPercentage };
  }, [project?.rab_items, project?.ppn_percentage, isDraft, settingsData]);

  const rabByKategori = useMemo(() => {
    if (!project?.rab_items) return {};
    return project.rab_items.reduce((acc: any, item: any) => {
      const kategori = item.kategori_rab || "Lainnya";
      if (!acc[kategori]) acc[kategori] = [];
      acc[kategori].push(item);
      return acc;
    }, {});
  }, [project?.rab_items]);

  const handleAddFromMaster = () => {
    if (selectedMasterPekerjaan.size === 0) {
      toast.error("Pilih minimal 1 pekerjaan");
      return;
    }
    Promise.all(
      Array.from(selectedMasterPekerjaan).map((id) => {
        const pekerjaan = masterPekerjaan.find((p: any) => p.id === id);
        if (!pekerjaan) return null;
        const hargaSatuan = typeof pekerjaan.unit_price === "object" 
          ? parseFloat(pekerjaan.unit_price.toString()) 
          : Number(pekerjaan.unit_price);
        return addRabItemMutation.mutateAsync({
          project_id: project.id,
          pekerjaan_id: id,
          uraian_pekerjaan: pekerjaan.name,
          satuan: pekerjaan.satuan?.symbol || pekerjaan.satuan?.name || "-",
          harga_satuan: hargaSatuan,
          kategori_rab: pekerjaan.kategori?.name || "Lainnya",
        });
      }).filter(Boolean)
    );
  };

  const handleAddManual = () => {
    if (!manualForm.uraian_pekerjaan || !manualForm.harga_satuan || !manualForm.satuan || !manualForm.kategori_rab) {
      toast.error("Semua field wajib diisi");
      return;
    }
    addRabItemMutation.mutate({
      project_id: project.id,
      uraian_pekerjaan: manualForm.uraian_pekerjaan,
      satuan: manualForm.satuan,
      harga_satuan: parseFloat(manualForm.harga_satuan),
      kategori_rab: manualForm.kategori_rab,
    });
  };

  const handleOpenVolumeModal = (item: any) => {
    setSelectedRabItem(item);
    // Normalize volume_details: convert Prisma Decimal to number
    const normalizedDetails = (item.volume_details || []).map((detail: any) => ({
      keterangan: detail.keterangan || "",
      jumlah: typeof detail.jumlah === "object" ? parseFloat(detail.jumlah.toString()) : Number(detail.jumlah || 0),
      volume: typeof detail.volume === "object" ? parseFloat(detail.volume.toString()) : Number(detail.volume || 0),
      jumlah_volume: typeof detail.jumlah_volume === "object" ? parseFloat(detail.jumlah_volume.toString()) : Number(detail.jumlah_volume || 0),
    }));
    setVolumeDetails(normalizedDetails);
    setShowVolumeModal(true);
  };

  const handleAddVolumeRow = () => {
    setVolumeDetails([
      ...volumeDetails, 
      { 
        keterangan: "", 
        jumlah: 0, 
        volume: 0, 
        jumlah_volume: 0 
      }
    ]);
  };

  const handleUpdateVolumeRow = (index: number, field: string, value: any) => {
    const updated = [...volumeDetails];
    updated[index] = { ...updated[index], [field]: value };
    if (field === "jumlah" || field === "volume") {
      updated[index].jumlah_volume = Number(updated[index].jumlah || 0) * Number(updated[index].volume || 0);
    }
    setVolumeDetails(updated);
  };

  const handleSaveVolume = () => {
    // Use bulk update endpoint untuk save volume details dengan transaction
    updateVolumeDetailsMutation.mutate({
      rab_item_id: selectedRabItem.id,
      volume_details: volumeDetails,
    });
  };

  const handleSubmit = () => {
    const hasItems = project?.rab_items && project.rab_items.length > 0;
    const allHasVolume = project?.rab_items?.every((item: any) => {
      const vol = typeof item.volume_total === "object" ? parseFloat(item.volume_total.toString()) : Number(item.volume_total || 0);
      return vol > 0;
    });
    if (!hasItems) return toast.error("Tambahkan minimal 1 item RAB");
    if (!allHasVolume) return toast.error("Semua item harus memiliki volume > 0");
    setShowSubmitDialog(true);
  };

  return (
    <div className="space-y-4">
      {/* Info Banner for DRAFT projects */}
      {isDraft && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
            <div>
              <strong>Mode DRAFT:</strong> RAB items dengan badge <span className="px-1.5 py-0.5 text-xs font-semibold rounded bg-green-100 text-green-700">LIVE</span> akan otomatis terupdate jika ada perubahan di master data. 
              Setelah di-submit/approve, semua data akan di-freeze untuk integritas dokumen kontraktual.
            </div>
          </div>
        </div>
      )}

      {/* Info Banner for non-DRAFT projects */}
      {!isDraft && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
            <div>
              <strong>Data Frozen:</strong> RAB sudah di-freeze karena status proyek <strong>{project.status}</strong>. 
              Perubahan pada master data tidak akan mempengaruhi RAB ini untuk menjaga integritas dokumen kontraktual.
            </div>
          </div>
        </div>
      )}

      {isDraft && (
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => { setAddMode("master"); setShowAddModal(true); }}>
            <Plus className="mr-2 h-4 w-4" />Dari Master Data
          </Button>
          <Button variant="outline" onClick={() => { setAddMode("manual"); setShowAddModal(true); }}>
            <Plus className="mr-2 h-4 w-4" />Input Manual
          </Button>
        </div>
      )}

      {Object.keys(rabByKategori).length === 0 ? (
        <div className="rounded-lg border bg-white p-12 text-center">
          <AlertCircle className="h-12 w-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Belum Ada Item RAB</h3>
          <p className="text-slate-600">Mulai tambahkan item pekerjaan untuk membuat RAB menggunakan tombol di atas</p>
        </div>
      ) : (
        <>
          {Object.entries(rabByKategori).map(([kategori, items]: [string, any]) => (
            <div key={kategori} className="rounded-lg border bg-white overflow-hidden">
              <div className="bg-slate-50 px-4 py-3 border-b">
                <h4 className="font-semibold">{kategori}</h4>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">No</TableHead>
                    <TableHead>Uraian Pekerjaan</TableHead>
                    <TableHead className="w-[100px]">Satuan</TableHead>
                    <TableHead className="w-[150px] text-right">Harga Satuan</TableHead>
                    <TableHead className="w-[100px] text-right">Volume</TableHead>
                    <TableHead className="w-[150px] text-right">Jumlah Harga</TableHead>
                    {isDraft && <TableHead className="w-[100px] text-right">Aksi</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item: any, index: number) => {
                    const hargaSatuan = typeof item.harga_satuan === "object" ? parseFloat(item.harga_satuan.toString()) : Number(item.harga_satuan);
                    const volume = typeof item.volume_total === "object" ? parseFloat(item.volume_total.toString()) : Number(item.volume_total || 0);
                    const jumlahBiaya = typeof item.jumlah_biaya === "object" ? parseFloat(item.jumlah_biaya.toString()) : Number(item.jumlah_biaya);
                    const isSynced = isDraft && item.pekerjaan_id; // DRAFT + has pekerjaan_id = live sync
                    const isFrozen = !isDraft && item.pekerjaan_id; // Non-DRAFT + has pekerjaan_id = frozen
                    return (
                      <TableRow key={item.id}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span>{item.uraian_pekerjaan}</span>
                            {isSynced && (
                              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-green-100 text-green-700" title="Sync dengan master data">
                                LIVE
                              </span>
                            )}
                            {isFrozen && (
                              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-gray-100 text-gray-700" title="Data frozen (snapshot)">
                                FROZEN
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{item.satuan || "-"}</TableCell>
                        <TableCell className="text-right">{formatCurrency(hargaSatuan)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="link" size="sm" onClick={() => handleOpenVolumeModal(item)} disabled={!isDraft} className="p-0 h-auto">
                            {volume.toFixed(2)}
                          </Button>
                        </TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(jumlahBiaya)}</TableCell>
                        {isDraft && (
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" onClick={() => confirm("Yakin hapus?") && deleteRabItemMutation.mutate({ id: item.id })}>
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ))}

          <div className="rounded-lg border bg-white p-6">
            <div className="space-y-2">
              <div className="flex justify-between text-lg">
                <span className="font-medium">Subtotal:</span>
                <span className="font-bold">{formatCurrency(calculations.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="flex items-center gap-2">
                  PPN ({calculations.ppnPercentage}%):
                  {isDraft ? (
                    <span className="px-2 py-0.5 text-xs font-semibold rounded bg-green-100 text-green-700" title="Nilai PPN mengikuti settings (live update)">
                      LIVE
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-xs font-semibold rounded bg-gray-100 text-gray-700" title="Nilai PPN di-freeze saat submit">
                      FROZEN
                    </span>
                  )}
                </span>
                <span className="font-semibold">{formatCurrency(calculations.ppn)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between text-xl">
                <span className="font-bold">Grand Total:</span>
                <span className="font-bold text-green-600">{formatCurrency(calculations.grandTotal)}</span>
              </div>
            </div>
            {isDraft && project.rab_items && project.rab_items.length > 0 && (
              <Button className="w-full mt-4" size="lg" onClick={handleSubmit}>
                <Send className="mr-2 h-4 w-4" />Submit ke Atasan
              </Button>
            )}
          </div>
        </>
      )}

      {/* Add Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{addMode === "master" ? "Tambah dari Master Data" : "Input Manual"}</DialogTitle>
          </DialogHeader>
          {addMode === "master" ? (
            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]"><Checkbox checked={selectedMasterPekerjaan.size === masterPekerjaan.length} onCheckedChange={(checked) => setSelectedMasterPekerjaan(checked ? new Set(masterPekerjaan.map((p: any) => p.id)) : new Set())} /></TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead>Satuan</TableHead>
                    <TableHead className="text-right">Harga</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {masterPekerjaan.map((p: any) => (
                    <TableRow key={p.id}>
                      <TableCell><Checkbox checked={selectedMasterPekerjaan.has(p.id)} onCheckedChange={() => {
                        const newSet = new Set(selectedMasterPekerjaan);
                        newSet.has(p.id) ? newSet.delete(p.id) : newSet.add(p.id);
                        setSelectedMasterPekerjaan(newSet);
                      }} /></TableCell>
                      <TableCell>{p.name}</TableCell>
                      <TableCell>{p.satuan?.symbol || p.satuan?.name || "-"}</TableCell>
                      <TableCell className="text-right">{formatCurrency(p.unit_price)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <form className="space-y-4">
              <div>
                <Label>Uraian Pekerjaan *</Label>
                <Textarea value={manualForm.uraian_pekerjaan} onChange={(e) => setManualForm({ ...manualForm, uraian_pekerjaan: e.target.value })} />
              </div>
              <div>
                <Label>Harga Satuan *</Label>
                <Input type="number" value={manualForm.harga_satuan} onChange={(e) => setManualForm({ ...manualForm, harga_satuan: e.target.value })} />
              </div>
              <div>
                <Label>Satuan *</Label>
                <Select value={manualForm.satuan} onValueChange={(value) => setManualForm({ ...manualForm, satuan: value })}>
                  <SelectTrigger><SelectValue placeholder="Pilih satuan" /></SelectTrigger>
                  <SelectContent>
                    {satuanList.map((s: any) => (
                      <SelectItem key={s.id} value={s.symbol}>{s.name} ({s.symbol})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Kategori *</Label>
                <Select value={manualForm.kategori_rab} onValueChange={(value) => setManualForm({ ...manualForm, kategori_rab: value })}>
                  <SelectTrigger><SelectValue placeholder="Pilih kategori" /></SelectTrigger>
                  <SelectContent>
                    {kategoriList.map((k: any) => (
                      <SelectItem key={k.id} value={k.name}>{k.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddModal(false)}>Batal</Button>
            <Button onClick={addMode === "master" ? handleAddFromMaster : handleAddManual}>Tambah</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Volume Modal */}
      <Dialog open={showVolumeModal} onOpenChange={setShowVolumeModal}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail Volume</DialogTitle>
            <DialogDescription>{selectedRabItem?.uraian_pekerjaan}</DialogDescription>
          </DialogHeader>
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Keterangan</TableHead>
                  <TableHead className="w-[100px]">Jumlah</TableHead>
                  <TableHead className="w-[100px]">Volume</TableHead>
                  <TableHead className="w-[120px]">Jml Volume</TableHead>
                  <TableHead className="w-[80px]">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {volumeDetails.map((detail, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <Input value={detail.keterangan || ""} onChange={(e) => handleUpdateVolumeRow(index, "keterangan", e.target.value)} placeholder="Keterangan..." />
                    </TableCell>
                    <TableCell>
                      <Input type="number" value={Number(detail.jumlah || 0)} onChange={(e) => handleUpdateVolumeRow(index, "jumlah", parseFloat(e.target.value) || 0)} />
                    </TableCell>
                    <TableCell>
                      <Input type="number" value={Number(detail.volume || 0)} onChange={(e) => handleUpdateVolumeRow(index, "volume", parseFloat(e.target.value) || 0)} />
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold">{Number(detail.jumlah_volume || 0).toFixed(2)}</p>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => setVolumeDetails(volumeDetails.filter((_, i) => i !== index))}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Button variant="outline" size="sm" className="mt-2" onClick={handleAddVolumeRow}>
              <Plus className="mr-2 h-4 w-4" />Tambah Baris
            </Button>
            <div className="mt-4 p-4 bg-slate-50 rounded">
              <p className="font-semibold">Total Volume: {volumeDetails.reduce((sum, d) => sum + (d.jumlah_volume || 0), 0).toFixed(2)}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowVolumeModal(false)}>Batal</Button>
            <Button onClick={handleSaveVolume}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Submit Confirmation */}
      <AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit Proyek ke Atasan?</AlertDialogTitle>
            <AlertDialogDescription>
              Setelah disubmit, RAB tidak dapat diedit lagi. Pastikan semua data sudah benar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => submitProjectMutation.mutate({ id: project.id })}>
              Ya, Submit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
