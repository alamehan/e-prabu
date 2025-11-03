"use client";

import { useState, useMemo, useEffect } from "react";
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
import { Badge } from "~/components/ui/badge";
import { Plus, Trash2, Send, AlertCircle, Settings, Eye } from "lucide-react";
import { formatCurrency } from "~/lib/utils";
import { toast } from "sonner";
import { CategoryManagementModal } from "./category-management-modal";
import { MasterSelectionModal } from "./master-selection-modal";
import { AHSDetailModal } from "./ahs-detail-modal";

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
  
  // New state for enhanced features
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showMasterModal, setShowMasterModal] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<string>("");
  const [categories, setCategories] = useState<Array<{id: string; name: string; isDefault: boolean}>>([]);
  const [ahsModalPekerjaan, setAhsModalPekerjaan] = useState<any>(null);

  const { data: settingsData } = api.settings.getAll.useQuery();
  const { data: kategoriList = [] } = api.masterData.getKategoriPekerjaanAll.useQuery();
  const { data: masterPekerjaan = [] } = api.masterData.getPekerjaanAll.useQuery();
  const { data: satuanList = [] } = api.masterData.getSatuanAll.useQuery();

  // Initialize categories from project RAB items ONLY (not from master)
  // This ensures renamed categories persist correctly
  useEffect(() => {
    if (categories.length === 0 && project.rab_items.length > 0) {
      // Get unique categories from project's RAB items (these are persisted!)
      const projectCategories = new Set<string>();
      project.rab_items.forEach((item: any) => {
        if (item.kategori_rab) {
          projectCategories.add(item.kategori_rab);
        }
      });

      // ONLY show categories that are ACTUALLY USED in the project
      // This prevents master categories from reappearing after rename
      const projectOnlyCategories: Array<{id: string; name: string; isDefault: boolean}> = [];
      
      projectCategories.forEach((catName) => {
        projectOnlyCategories.push({
          id: `project-${catName}`,
          name: catName,
          isDefault: false, // All are project-specific
        });
      });

      setCategories(projectOnlyCategories);
    }
    // When project has no items yet, initialize from master data
    else if (kategoriList.length > 0 && categories.length === 0 && project.rab_items.length === 0) {
      const defaultCategories = kategoriList.map((k: any) => ({
        id: k.id,
        name: k.name,
        isDefault: true,
      }));
      setCategories(defaultCategories);
    }
  }, [kategoriList, categories.length, project.rab_items]);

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

  // Track which categories have items
  const usedCategories = useMemo(() => {
    return new Set(Object.keys(rabByKategori));
  }, [rabByKategori]);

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
          kategori_rab: currentCategory || pekerjaan.kategori?.name || "Lainnya",
        });
      }).filter(Boolean)
    ).then(() => {
      setShowMasterModal(false);
      setSelectedMasterPekerjaan(new Set());
    });
  };

  const handleAddManual = () => {
    if (!manualForm.uraian_pekerjaan || !manualForm.harga_satuan || !manualForm.satuan) {
      toast.error("Semua field wajib diisi");
      return;
    }
    addRabItemMutation.mutate({
      project_id: project.id,
      uraian_pekerjaan: manualForm.uraian_pekerjaan,
      satuan: manualForm.satuan,
      harga_satuan: parseFloat(manualForm.harga_satuan),
      kategori_rab: currentCategory,
    });
    setShowAddModal(false);
    setManualForm({
      uraian_pekerjaan: "",
      harga_satuan: "",
      satuan: "",
      kategori_rab: "",
    });
  };

  const handleOpenMasterModal = (categoryName: string) => {
    setCurrentCategory(categoryName);
    setShowMasterModal(true);
  };

  const handleOpenManualModal = (categoryName: string) => {
    setCurrentCategory(categoryName);
    setManualForm({ ...manualForm, kategori_rab: categoryName });
    setAddMode("manual");
    setShowAddModal(true);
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
          <Button variant="outline" onClick={() => setShowCategoryModal(true)}>
            <Settings className="mr-2 h-4 w-4" />Atur Kategori
          </Button>
        </div>
      )}

      {/* Show all categories with their items or empty state */}
      {categories.length === 0 ? (
        <div className="rounded-lg border bg-white p-12 text-center">
          <AlertCircle className="h-12 w-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Belum Ada Kategori</h3>
          <p className="text-slate-600">Klik "Atur Kategori" untuk mengelola kategori proyek</p>
        </div>
      ) : (
        <>
          {categories.map((category) => {
            const items = rabByKategori[category.name] || [];
            return (
              <div key={category.id} className="rounded-lg border bg-white overflow-hidden">
                <div className="bg-slate-50 px-4 py-3 border-b flex items-center justify-between">
                  <h4 className="font-semibold">📁 {category.name}</h4>
                  {isDraft && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleOpenMasterModal(category.name)}>
                        <Plus className="mr-2 h-4 w-4" />Dari Master Data
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleOpenManualModal(category.name)}>
                        <Plus className="mr-2 h-4 w-4" />Input Manual
                      </Button>
                    </div>
                  )}
                </div>
                {items.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-sm">
                    Belum ada item dalam kategori ini
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[50px]">No</TableHead>
                        <TableHead>Uraian Pekerjaan</TableHead>
                        <TableHead className="w-[120px]">Asal Data</TableHead>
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
                    const hasAHS = item.pekerjaan?.calculation_type === "AHS";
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
                        <TableCell>
                          <Badge variant="outline" className={item.pekerjaan_id ? "bg-blue-50 text-blue-700" : "bg-gray-50 text-gray-700"}>
                            {item.pekerjaan_id ? "Master Data" : "Input Manual"}
                          </Badge>
                        </TableCell>
                        <TableCell>{item.satuan || "-"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <span>{formatCurrency(hargaSatuan)}</span>
                            {hasAHS && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0"
                                onClick={() => setAhsModalPekerjaan(item.pekerjaan)}
                                title="Lihat detail AHS"
                              >
                                <Eye className="h-4 w-4 text-blue-600" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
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
                )}
              </div>
            );
          })}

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

      {/* Manual Input Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Input Manual - {currentCategory}</DialogTitle>
            <DialogDescription>
              Tambahkan item RAB secara manual untuk kategori {currentCategory}
            </DialogDescription>
          </DialogHeader>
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
            </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddModal(false)}>Batal</Button>
            <Button onClick={handleAddManual}>Tambah</Button>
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

      {/* Category Management Modal */}
      <CategoryManagementModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        categories={categories}
        onUpdateCategories={setCategories}
        usedCategories={usedCategories}
        projectId={project.id}
        onProjectUpdate={onUpdate}
      />

      {/* Master Selection Modal */}
      <MasterSelectionModal
        isOpen={showMasterModal}
        onClose={() => setShowMasterModal(false)}
        masterPekerjaan={masterPekerjaan}
        selectedIds={selectedMasterPekerjaan}
        onToggleSelect={(id) => {
          const newSet = new Set(selectedMasterPekerjaan);
          newSet.has(id) ? newSet.delete(id) : newSet.add(id);
          setSelectedMasterPekerjaan(newSet);
        }}
        onSelectAll={(checked) => {
          setSelectedMasterPekerjaan(checked ? new Set(masterPekerjaan.map((p: any) => p.id)) : new Set());
        }}
        onConfirm={handleAddFromMaster}
        categoryName={currentCategory}
      />

      {/* AHS Detail Modal */}
      <AHSDetailModal
        isOpen={!!ahsModalPekerjaan}
        onClose={() => setAhsModalPekerjaan(null)}
        pekerjaan={ahsModalPekerjaan}
      />
    </div>
  );
}
