"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "~/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { Plus, Pencil, Trash2, Search, ArrowLeft, Settings } from "lucide-react";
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
import { AHSBuilderDialog } from "~/components/master/ahs-builder-dialog";

type Pekerjaan = {
  id: string;
  name: string;
  unit_price: any;
  calculation_type: string;
  kategori_id: string;
  satuan_id: string;
  kategori?: { id: string; name: string; };
  satuan?: { id: string; name: string; symbol: string; };
  ahs_components: any[];
};

type FormData = {
  name: string;
  unit_price: string;
  calculation_type: "MANUAL" | "AHS";
  kategori_id: string;
  satuan_id: string;
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
};

export default function MasterPekerjaanPage() {
  const router = useRouter();
  const [showDialog, setShowDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAHSBuilder, setShowAHSBuilder] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedPekerjaanForAHS, setSelectedPekerjaanForAHS] = useState<{ id: string; name: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  const [formData, setFormData] = useState<FormData>({
    name: "",
    unit_price: "0",
    calculation_type: "MANUAL",
    kategori_id: "",
    satuan_id: "",
  });

  const { data: pekerjaanList = [], refetch } = api.masterData.getPekerjaanAll.useQuery();
  const { data: kategoriList = [] } = api.masterData.getKategoriPekerjaanAll.useQuery();
  const { data: satuanList = [] } = api.masterData.getSatuanAll.useQuery();

  const createMutation = api.masterData.createPekerjaan.useMutation({
    onSuccess: (data) => {
      toast.success("Pekerjaan berhasil ditambahkan");
      setShowDialog(false);
      resetForm();
      refetch();
      if (formData.calculation_type === "AHS") {
        setSelectedPekerjaanForAHS({ id: data.id, name: data.name });
        setShowAHSBuilder(true);
      }
    },
    onError: (error) => {
      toast.error("Gagal menambahkan pekerjaan", { description: error.message });
    },
  });

  const updateMutation = api.masterData.updatePekerjaan.useMutation({
    onSuccess: () => {
      toast.success("Pekerjaan berhasil diperbarui");
      setShowDialog(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui pekerjaan", { description: error.message });
    },
  });

  const deleteMutation = api.masterData.deletePekerjaan.useMutation({
    onSuccess: () => {
      toast.success("Pekerjaan berhasil dihapus");
      setShowDeleteDialog(false);
      setDeletingId(null);
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal menghapus pekerjaan", { description: error.message });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      unit_price: "0",
      calculation_type: "MANUAL",
      kategori_id: "",
      satuan_id: "",
    });
    setEditingId(null);
  };

  const handleOpenCreateDialog = () => {
    resetForm();
    setShowDialog(true);
  };

  const handleOpenEditDialog = (pekerjaan: Pekerjaan) => {
    const price = typeof pekerjaan.unit_price === "object" 
      ? parseFloat(pekerjaan.unit_price.toString()) 
      : Number(pekerjaan.unit_price);
    
    setFormData({
      name: pekerjaan.name,
      unit_price: price.toString(),
      calculation_type: pekerjaan.calculation_type as "MANUAL" | "AHS",
      kategori_id: pekerjaan.kategori_id,
      satuan_id: pekerjaan.satuan_id,
    });
    setEditingId(pekerjaan.id);
    setShowDialog(true);
  };

  const handleOpenDeleteDialog = (id: string) => {
    setDeletingId(id);
    setShowDeleteDialog(true);
  };

  const handleOpenAHSBuilder = (pekerjaan: Pekerjaan) => {
    setSelectedPekerjaanForAHS({ id: pekerjaan.id, name: pekerjaan.name });
    setShowAHSBuilder(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.kategori_id || !formData.satuan_id) {
      toast.error("Mohon lengkapi semua field yang wajib diisi");
      return;
    }

    const price = parseFloat(formData.unit_price);
    if (isNaN(price) || price < 0) {
      toast.error("Harga satuan tidak valid");
      return;
    }

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        name: formData.name,
        unit_price: price,
        calculation_type: formData.calculation_type,
        kategori_id: formData.kategori_id,
        satuan_id: formData.satuan_id,
      });
    } else {
      createMutation.mutate({
        name: formData.name,
        unit_price: formData.calculation_type === "AHS" ? 0 : price,
        calculation_type: formData.calculation_type,
        kategori_id: formData.kategori_id,
        satuan_id: formData.satuan_id,
      });
    }
  };

  const handleDelete = () => {
    if (deletingId) {
      deleteMutation.mutate({ id: deletingId });
    }
  };

  const columns: ColumnDef<Pekerjaan>[] = useMemo(
    () => [
      {
        accessorKey: "no",
        header: "No",
        cell: ({ row }) => row.index + 1,
        size: 60,
      },
      {
        accessorKey: "name",
        header: "Nama Pekerjaan",
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: "kategori",
        header: "Kategori",
        cell: ({ row }) => <span className="text-slate-600">{row.original.kategori?.name || "-"}</span>,
        size: 150,
      },
      {
        accessorKey: "satuan",
        header: "Satuan",
        cell: ({ row }) => <span className="text-blue-600">{row.original.satuan?.symbol || "-"}</span>,
        size: 80,
      },
      {
        accessorKey: "calculation_type",
        header: "Tipe",
        cell: ({ row }) => (
          <span className={`px-2 py-1 rounded text-xs font-semibold ${
            row.original.calculation_type === "AHS" 
              ? "bg-purple-100 text-purple-700" 
              : "bg-gray-100 text-gray-700"
          }`}>
            {row.original.calculation_type}
          </span>
        ),
        size: 80,
      },
      {
        accessorKey: "unit_price",
        header: "Harga Satuan",
        cell: ({ row }) => {
          const price = typeof row.original.unit_price === "object" 
            ? parseFloat(row.original.unit_price.toString()) 
            : Number(row.original.unit_price);
          return <span className="font-semibold text-green-700">{formatCurrency(price)}</span>;
        },
        size: 150,
      },
      {
        id: "actions",
        header: "Aksi",
        cell: ({ row }) => (
          <div className="flex gap-2">
            {row.original.calculation_type === "AHS" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleOpenAHSBuilder(row.original)}
                title="Rincian AHS"
              >
                <Settings className="h-4 w-4 text-purple-600" />
              </Button>
            )}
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
        size: 150,
      },
    ],
    []
  );

  const filteredData = useMemo(() => {
    if (!searchQuery) return pekerjaanList;
    
    const query = searchQuery.toLowerCase();
    return pekerjaanList.filter(
      (pekerjaan) =>
        pekerjaan.name.toLowerCase().includes(query) ||
        (pekerjaan.kategori?.name.toLowerCase().includes(query))
    );
  }, [pekerjaanList, searchQuery]);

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
            <h1 className="text-3xl font-bold">Master Pekerjaan</h1>
            <p className="text-slate-600 mt-1">Kelola pekerjaan dengan perhitungan AHS atau manual</p>
          </div>
        </div>
        <Button onClick={handleOpenCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Pekerjaan
        </Button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          type="text"
          placeholder="Cari pekerjaan..."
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
                  {searchQuery ? "Tidak ada data yang cocok" : "Belum ada data pekerjaan"}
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

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Pekerjaan" : "Tambah Pekerjaan"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Perbarui informasi pekerjaan"
                : "Tambahkan pekerjaan baru dengan perhitungan manual atau AHS"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">
                Nama Pekerjaan <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Contoh: Galian Tanah Biasa"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="kategori_id">
                  Kategori <span className="text-red-500">*</span>
                </Label>
                <Select value={formData.kategori_id} onValueChange={(value) => setFormData({ ...formData, kategori_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {kategoriList.map((k: any) => (
                      <SelectItem key={k.id} value={k.id}>
                        {k.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
            </div>

            <div>
              <Label>
                Tipe Perhitungan <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                value={formData.calculation_type}
                onValueChange={(value: "MANUAL" | "AHS") => {
                  setFormData({ ...formData, calculation_type: value });
                  if (value === "AHS") {
                    setFormData({ ...formData, calculation_type: value, unit_price: "0" });
                  }
                }}
                className="flex gap-4 mt-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="MANUAL" id="manual" />
                  <Label htmlFor="manual" className="cursor-pointer">Manual (Input langsung)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="AHS" id="ahs" />
                  <Label htmlFor="ahs" className="cursor-pointer">AHS (Analisa Harga Satuan)</Label>
                </div>
              </RadioGroup>
            </div>

            {formData.calculation_type === "MANUAL" && (
              <div>
                <Label htmlFor="unit_price">
                  Harga Satuan (Rp) <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="unit_price"
                  type="number"
                  step="0.01"
                  value={formData.unit_price}
                  onChange={(e) =>
                    setFormData({ ...formData, unit_price: e.target.value })
                  }
                  placeholder="250000"
                  required
                />
                <p className="text-xs text-slate-500 mt-1">
                  {formData.unit_price && !isNaN(parseFloat(formData.unit_price)) && formatCurrency(parseFloat(formData.unit_price))}
                </p>
              </div>
            )}

            {formData.calculation_type === "AHS" && !editingId && (
              <div className="bg-purple-50 border border-purple-200 rounded-md p-3 text-sm text-purple-800">
                💡 Setelah menyimpan, Anda akan diarahkan ke AHS Builder untuk menambahkan komponen upah, bahan, dan alat.
              </div>
            )}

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
              Apakah Anda yakin ingin menghapus pekerjaan ini? Tindakan ini tidak
              dapat dibatalkan. Pekerjaan yang digunakan pada proyek aktif/selesai tidak dapat dihapus.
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

      {/* AHS Builder Dialog */}
      {selectedPekerjaanForAHS && (
        <AHSBuilderDialog
          open={showAHSBuilder}
          onOpenChange={(open) => {
            setShowAHSBuilder(open);
            if (!open) {
              setSelectedPekerjaanForAHS(null);
              refetch();
            }
          }}
          pekerjaanId={selectedPekerjaanForAHS.id}
          pekerjaanName={selectedPekerjaanForAHS.name}
        />
      )}
    </div>
  );
}
