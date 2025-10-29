"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "~/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Plus, Pencil, Trash2, Search, ArrowLeft, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";

type ResourceType = "UPAH" | "BAHAN" | "ALAT";

type Resource = {
  id: string;
  type: string;
  name: string;
  price: any;
  category: string;
  notes: string | null;
  satuan_id: string;
  sumber_id: string;
  satuan?: { id: string; name: string; symbol: string; };
  sumber?: { id: string; name: string; };
  created_at: Date;
  updated_at: Date;
};

type FormData = {
  name: string;
  price: string;
  category: string;
  notes: string;
  satuan_id: string;
  sumber_id: string;
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
};

const tabConfig = {
  UPAH: {
    label: "Upah",
    description: "Data upah tenaga kerja",
    placeholder: "Cari upah...",
    addButton: "Tambah Upah",
    exampleName: "Tukang Batu",
    exampleCategory: "Tenaga Ahli, Pekerja, Mandor",
  },
  BAHAN: {
    label: "Bahan",
    description: "Data bahan material konstruksi",
    placeholder: "Cari bahan...",
    addButton: "Tambah Bahan",
    exampleName: "Semen Portland",
    exampleCategory: "Semen, Pasir, Batu, Cat",
  },
  ALAT: {
    label: "Alat",
    description: "Data alat dan peralatan",
    placeholder: "Cari alat...",
    addButton: "Tambah Alat",
    exampleName: "Excavator PC200",
    exampleCategory: "Alat Berat, Alat Bantu, Scaffolding",
  },
};

export default function MasterResourcePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ResourceType>("UPAH");
  const [showDialog, setShowDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  const [formData, setFormData] = useState<FormData>({
    name: "",
    price: "",
    category: "",
    notes: "",
    satuan_id: "",
    sumber_id: "",
  });

  // Queries for each type
  const { data: upahList = [], refetch: refetchUpah } = api.masterData.getResourceAll.useQuery({ type: "UPAH" });
  const { data: bahanList = [], refetch: refetchBahan } = api.masterData.getResourceAll.useQuery({ type: "BAHAN" });
  const { data: alatList = [], refetch: refetchAlat } = api.masterData.getResourceAll.useQuery({ type: "ALAT" });
  const { data: satuanList = [] } = api.masterData.getSatuanAll.useQuery();
  const { data: sumberList = [] } = api.masterData.getSumberAll.useQuery();

  const currentList = activeTab === "UPAH" ? upahList : activeTab === "BAHAN" ? bahanList : alatList;

  const createMutation = api.masterData.createResource.useMutation({
    onSuccess: () => {
      toast.success(`${tabConfig[activeTab].label} berhasil ditambahkan`);
      setShowDialog(false);
      resetForm();
      refetchAll();
    },
    onError: (error) => {
      toast.error(`Gagal menambahkan ${tabConfig[activeTab].label.toLowerCase()}`, { description: error.message });
    },
  });

  const updateMutation = api.masterData.updateResource.useMutation({
    onSuccess: () => {
      toast.success(`${tabConfig[activeTab].label} berhasil diperbarui`);
      setShowDialog(false);
      resetForm();
      refetchAll();
    },
    onError: (error) => {
      toast.error(`Gagal memperbarui ${tabConfig[activeTab].label.toLowerCase()}`, { description: error.message });
    },
  });

  const deleteMutation = api.masterData.deleteResource.useMutation({
    onSuccess: () => {
      toast.success(`${tabConfig[activeTab].label} berhasil dihapus`);
      setShowDeleteDialog(false);
      setDeletingId(null);
      refetchAll();
    },
    onError: (error) => {
      toast.error(`Gagal menghapus ${tabConfig[activeTab].label.toLowerCase()}`, { description: error.message });
    },
  });

  const refetchAll = () => {
    refetchUpah();
    refetchBahan();
    refetchAlat();
  };

  const resetForm = () => {
    setFormData({
      name: "",
      price: "",
      category: "",
      notes: "",
      satuan_id: "",
      sumber_id: "",
    });
    setEditingId(null);
  };

  const handleOpenCreateDialog = () => {
    resetForm();
    setShowDialog(true);
  };

  const handleOpenEditDialog = (resource: Resource) => {
    const price = typeof resource.price === "object" 
      ? parseFloat(resource.price.toString()) 
      : Number(resource.price);
    
    setFormData({
      name: resource.name,
      price: price.toString(),
      category: resource.category,
      notes: resource.notes || "",
      satuan_id: resource.satuan_id,
      sumber_id: resource.sumber_id,
    });
    setEditingId(resource.id);
    setShowDialog(true);
  };

  const handleOpenDeleteDialog = (id: string) => {
    setDeletingId(id);
    setShowDeleteDialog(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.price || !formData.category || !formData.satuan_id || !formData.sumber_id) {
      toast.error("Mohon lengkapi semua field yang wajib diisi");
      return;
    }

    const price = parseFloat(formData.price);
    if (isNaN(price) || price <= 0) {
      toast.error("Harga harus berupa angka positif");
      return;
    }

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        type: activeTab,
        name: formData.name,
        price,
        category: formData.category,
        notes: formData.notes || null,
        satuan_id: formData.satuan_id,
        sumber_id: formData.sumber_id,
      });
    } else {
      createMutation.mutate({
        type: activeTab,
        name: formData.name,
        price,
        category: formData.category,
        notes: formData.notes || null,
        satuan_id: formData.satuan_id,
        sumber_id: formData.sumber_id,
      });
    }
  };

  const handleDelete = () => {
    if (deletingId) {
      deleteMutation.mutate({ id: deletingId });
    }
  };

  const columns: ColumnDef<Resource>[] = useMemo(
    () => [
      {
        accessorKey: "no",
        header: "No",
        cell: ({ row }) => row.index + 1,
        size: 60,
      },
      {
        accessorKey: "name",
        header: "Nama",
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: "price",
        header: "Harga",
        cell: ({ row }) => {
          const price = typeof row.original.price === "object" 
            ? parseFloat(row.original.price.toString()) 
            : Number(row.original.price);
          return <span className="font-semibold text-green-700">{formatCurrency(price)}</span>;
        },
        size: 150,
      },
      {
        accessorKey: "satuan",
        header: "Satuan",
        cell: ({ row }) => (
          <span className="text-blue-600">{row.original.satuan?.symbol || "-"}</span>
        ),
        size: 80,
      },
      {
        accessorKey: "sumber",
        header: "Sumber",
        cell: ({ row }) => (
          <span className="text-slate-600 text-sm">{row.original.sumber?.name || "-"}</span>
        ),
        size: 150,
      },
      {
        accessorKey: "category",
        header: "Kategori",
        size: 120,
      },
      {
        id: "actions",
        header: "Aksi",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleOpenEditDialog(row.original)}
            >
              <Pencil className="h-4 w-4 text-blue-600" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleOpenDeleteDialog(row.original.id)}
            >
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        ),
        size: 100,
      },
    ],
    []
  );

  const filteredData = useMemo(() => {
    if (!searchQuery) return currentList;
    
    const query = searchQuery.toLowerCase();
    return currentList.filter(
      (resource) =>
        resource.name.toLowerCase().includes(query) ||
        resource.category.toLowerCase().includes(query) ||
        (resource.notes?.toLowerCase().includes(query))
    );
  }, [currentList, searchQuery]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/dashboard/atasan/master")}
            title="Kembali ke Master Data"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Master Resource</h1>
            <p className="text-slate-600 mt-1">Kelola upah, bahan, dan alat untuk perhitungan AHS</p>
          </div>
        </div>
        <Button onClick={handleOpenCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          {tabConfig[activeTab].addButton}
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => {
        setActiveTab(value as ResourceType);
        setSearchQuery(""); // Reset search when switching tabs
        setSorting([]); // Reset sorting
      }}>
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="UPAH">Upah</TabsTrigger>
          <TabsTrigger value="BAHAN">Bahan</TabsTrigger>
          <TabsTrigger value="ALAT">Alat</TabsTrigger>
        </TabsList>

        {/* Content for all tabs (same structure) */}
        {(["UPAH", "BAHAN", "ALAT"] as ResourceType[]).map((type) => (
          <TabsContent key={type} value={type} className="space-y-4 mt-6">
            {/* Search Bar */}
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type="text"
                placeholder={tabConfig[type].placeholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Table */}
            <div className="rounded-lg border bg-white">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead
                          key={header.id}
                          style={{ width: header.column.getSize() }}
                          className="cursor-pointer select-none hover:bg-slate-50"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <div className="flex items-center gap-2">
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                            {{
                              asc: " 🔼",
                              desc: " 🔽",
                            }[header.column.getIsSorted() as string] ?? null}
                          </div>
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length}
                        className="h-24 text-center text-slate-500"
                      >
                        {searchQuery ? "Tidak ada data yang cocok" : `Belum ada data ${tabConfig[type].label.toLowerCase()}`}
                      </TableCell>
                    </TableRow>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <TableRow key={row.id}>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? `Edit ${tabConfig[activeTab].label}` : `Tambah ${tabConfig[activeTab].label}`}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? `Perbarui informasi ${tabConfig[activeTab].label.toLowerCase()}`
                : `Tambahkan data ${tabConfig[activeTab].label.toLowerCase()} baru`}
            </DialogDescription>
            {editingId && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-md mt-2">
                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                <div className="text-sm text-amber-800">
                  <strong>Peringatan:</strong> Perubahan harga akan mempengaruhi perhitungan unit price pada pekerjaan yang menggunakan {tabConfig[activeTab].label.toLowerCase()} ini.
                </div>
              </div>
            )}
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">
                Nama {tabConfig[activeTab].label} <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder={`Contoh: ${tabConfig[activeTab].exampleName}`}
                required
              />
            </div>
            <div>
              <Label htmlFor="price">
                Harga Satuan (Rp) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) =>
                  setFormData({ ...formData, price: e.target.value })
                }
                placeholder="150000"
                required
              />
              <p className="text-xs text-slate-500 mt-1">
                {formData.price && !isNaN(parseFloat(formData.price)) && formatCurrency(parseFloat(formData.price))}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="satuan_id">
                  Satuan <span className="text-red-500">*</span>
                </Label>
                <Select value={formData.satuan_id} onValueChange={(value) => setFormData({ ...formData, satuan_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih satuan" />
                  </SelectTrigger>
                  <SelectContent>
                    {satuanList.map((s: any) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} ({s.symbol})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="sumber_id">
                  Sumber <span className="text-red-500">*</span>
                </Label>
                <Select value={formData.sumber_id} onValueChange={(value) => setFormData({ ...formData, sumber_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih sumber" />
                  </SelectTrigger>
                  <SelectContent>
                    {sumberList.map((s: any) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="category">
                Kategori <span className="text-red-500">*</span>
              </Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
                placeholder={`Contoh: ${tabConfig[activeTab].exampleCategory}`}
                required
              />
            </div>
            <div>
              <Label htmlFor="notes">Catatan</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                placeholder="Catatan tambahan (opsional)"
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDialog(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {editingId ? "Simpan Perubahan" : "Tambah"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Hapus</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus {tabConfig[activeTab].label.toLowerCase()} ini? Tindakan ini tidak
              dapat dibatalkan. Resource yang digunakan dalam pekerjaan AHS tidak dapat dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingId(null)}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteMutation.isPending}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
