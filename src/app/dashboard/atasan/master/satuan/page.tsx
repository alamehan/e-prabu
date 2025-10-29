"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "~/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { Plus, Pencil, Trash2, Search, ArrowLeft } from "lucide-react";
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

type Satuan = {
  id: string;
  name: string;
  symbol: string;
  category: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
};

type FormData = {
  name: string;
  symbol: string;
  category: string;
  description: string;
};

export default function MasterSatuanPage() {
  const router = useRouter();
  const [showDialog, setShowDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  const [formData, setFormData] = useState<FormData>({
    name: "",
    symbol: "",
    category: "",
    description: "",
  });

  const { data: satuanList = [], refetch } = api.masterData.getSatuanAll.useQuery();

  const createMutation = api.masterData.createSatuan.useMutation({
    onSuccess: () => {
      toast.success("Satuan berhasil ditambahkan");
      setShowDialog(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal menambahkan satuan", { description: error.message });
    },
  });

  const updateMutation = api.masterData.updateSatuan.useMutation({
    onSuccess: () => {
      toast.success("Satuan berhasil diperbarui");
      setShowDialog(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui satuan", { description: error.message });
    },
  });

  const deleteMutation = api.masterData.deleteSatuan.useMutation({
    onSuccess: () => {
      toast.success("Satuan berhasil dihapus");
      setShowDeleteDialog(false);
      setDeletingId(null);
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal menghapus satuan", { description: error.message });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      symbol: "",
      category: "",
      description: "",
    });
    setEditingId(null);
  };

  const handleOpenCreateDialog = () => {
    resetForm();
    setShowDialog(true);
  };

  const handleOpenEditDialog = (satuan: Satuan) => {
    setFormData({
      name: satuan.name,
      symbol: satuan.symbol,
      category: satuan.category,
      description: satuan.description || "",
    });
    setEditingId(satuan.id);
    setShowDialog(true);
  };

  const handleOpenDeleteDialog = (id: string) => {
    setDeletingId(id);
    setShowDeleteDialog(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.symbol || !formData.category) {
      toast.error("Mohon lengkapi semua field yang wajib diisi");
      return;
    }

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        name: formData.name,
        symbol: formData.symbol,
        category: formData.category,
        description: formData.description || null,
      });
    } else {
      createMutation.mutate({
        name: formData.name,
        symbol: formData.symbol,
        category: formData.category,
        description: formData.description || null,
      });
    }
  };

  const handleDelete = () => {
    if (deletingId) {
      deleteMutation.mutate({ id: deletingId });
    }
  };

  const columns: ColumnDef<Satuan>[] = useMemo(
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
        accessorKey: "symbol",
        header: "Simbol",
        cell: ({ row }) => <span className="text-blue-600 font-semibold">{row.original.symbol}</span>,
        size: 100,
      },
      {
        accessorKey: "category",
        header: "Kategori",
        size: 150,
      },
      {
        accessorKey: "description",
        header: "Deskripsi",
        cell: ({ row }) => (
          <span className="text-slate-600 text-sm line-clamp-2">
            {row.original.description || "-"}
          </span>
        ),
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
    if (!searchQuery) return satuanList;
    
    const query = searchQuery.toLowerCase();
    return satuanList.filter(
      (satuan) =>
        satuan.name.toLowerCase().includes(query) ||
        satuan.symbol.toLowerCase().includes(query) ||
        satuan.category.toLowerCase().includes(query) ||
        (satuan.description?.toLowerCase().includes(query))
    );
  }, [satuanList, searchQuery]);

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
            <h1 className="text-3xl font-bold">Master Satuan</h1>
            <p className="text-slate-600 mt-1">Kelola satuan untuk perhitungan RAB</p>
          </div>
        </div>
        <Button onClick={handleOpenCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Satuan
        </Button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          type="text"
          placeholder="Cari satuan..."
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
                  {searchQuery ? "Tidak ada data yang cocok" : "Belum ada data satuan"}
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Satuan" : "Tambah Satuan"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Perbarui informasi satuan"
                : "Tambahkan satuan baru untuk perhitungan RAB"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">
                Nama Satuan <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Contoh: Meter Kubik"
                required
              />
            </div>
            <div>
              <Label htmlFor="symbol">
                Simbol <span className="text-red-500">*</span>
              </Label>
              <Input
                id="symbol"
                value={formData.symbol}
                onChange={(e) =>
                  setFormData({ ...formData, symbol: e.target.value })
                }
                placeholder="Contoh: m³"
                required
              />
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
                placeholder="Contoh: Volume"
                required
              />
            </div>
            <div>
              <Label htmlFor="description">Deskripsi</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Deskripsi tambahan (opsional)"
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
              Apakah Anda yakin ingin menghapus satuan ini? Tindakan ini tidak
              dapat dibatalkan.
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
