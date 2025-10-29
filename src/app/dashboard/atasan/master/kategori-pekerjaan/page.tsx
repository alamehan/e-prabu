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

type KategoriPekerjaan = {
  id: string;
  name: string;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
};

type FormData = {
  name: string;
  notes: string;
};

export default function MasterKategoriPekerjaanPage() {
  const router = useRouter();
  const [showDialog, setShowDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  const [formData, setFormData] = useState<FormData>({
    name: "",
    notes: "",
  });

  const { data: kategoriList = [], refetch } = api.masterData.getKategoriPekerjaanAll.useQuery();

  const createMutation = api.masterData.createKategoriPekerjaan.useMutation({
    onSuccess: () => {
      toast.success("Kategori pekerjaan berhasil ditambahkan");
      setShowDialog(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal menambahkan kategori pekerjaan", { description: error.message });
    },
  });

  const updateMutation = api.masterData.updateKategoriPekerjaan.useMutation({
    onSuccess: () => {
      toast.success("Kategori pekerjaan berhasil diperbarui");
      setShowDialog(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui kategori pekerjaan", { description: error.message });
    },
  });

  const deleteMutation = api.masterData.deleteKategoriPekerjaan.useMutation({
    onSuccess: () => {
      toast.success("Kategori pekerjaan berhasil dihapus");
      setShowDeleteDialog(false);
      setDeletingId(null);
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal menghapus kategori pekerjaan", { description: error.message });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      notes: "",
    });
    setEditingId(null);
  };

  const handleOpenCreateDialog = () => {
    resetForm();
    setShowDialog(true);
  };

  const handleOpenEditDialog = (kategori: KategoriPekerjaan) => {
    setFormData({
      name: kategori.name,
      notes: kategori.notes || "",
    });
    setEditingId(kategori.id);
    setShowDialog(true);
  };

  const handleOpenDeleteDialog = (id: string) => {
    setDeletingId(id);
    setShowDeleteDialog(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name) {
      toast.error("Nama kategori wajib diisi");
      return;
    }

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        name: formData.name,
        notes: formData.notes || null,
      });
    } else {
      createMutation.mutate({
        name: formData.name,
        notes: formData.notes || null,
      });
    }
  };

  const handleDelete = () => {
    if (deletingId) {
      deleteMutation.mutate({ id: deletingId });
    }
  };

  const columns: ColumnDef<KategoriPekerjaan>[] = useMemo(
    () => [
      {
        accessorKey: "no",
        header: "No",
        cell: ({ row }) => row.index + 1,
        size: 60,
      },
      {
        accessorKey: "name",
        header: "Nama Kategori",
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: "notes",
        header: "Catatan",
        cell: ({ row }) => (
          <span className="text-slate-600 text-sm">
            {row.original.notes || "-"}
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
    if (!searchQuery) return kategoriList;
    
    const query = searchQuery.toLowerCase();
    return kategoriList.filter(
      (kategori) =>
        kategori.name.toLowerCase().includes(query) ||
        (kategori.notes?.toLowerCase().includes(query))
    );
  }, [kategoriList, searchQuery]);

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
            <h1 className="text-3xl font-bold">Master Kategori Pekerjaan</h1>
            <p className="text-slate-600 mt-1">Kelola kategori untuk mengelompokkan pekerjaan</p>
          </div>
        </div>
        <Button onClick={handleOpenCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Kategori
        </Button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          type="text"
          placeholder="Cari kategori..."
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
                  {searchQuery ? "Tidak ada data yang cocok" : "Belum ada data kategori"}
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Kategori Pekerjaan" : "Tambah Kategori Pekerjaan"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Perbarui informasi kategori pekerjaan"
                : "Tambahkan kategori baru untuk mengelompokkan pekerjaan"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">
                Nama Kategori <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Contoh: Pekerjaan Tanah, Pekerjaan Struktur, Pekerjaan Finishing"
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
                placeholder="Deskripsi atau catatan untuk kategori ini (opsional)"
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
              Apakah Anda yakin ingin menghapus kategori ini? Tindakan ini tidak
              dapat dibatalkan. Kategori yang digunakan oleh pekerjaan tidak dapat dihapus.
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
