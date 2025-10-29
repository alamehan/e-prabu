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
import { Plus, Pencil, Trash2, Search, ArrowLeft, FileText, ExternalLink } from "lucide-react";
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

type Sumber = {
  id: string;
  name: string;
  description: string | null;
  file_url: string | null;
  created_at: Date;
  updated_at: Date;
};

type FormData = {
  name: string;
  description: string;
  file_url: string;
};

export default function MasterSumberPage() {
  const router = useRouter();
  const [showDialog, setShowDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  const [formData, setFormData] = useState<FormData>({
    name: "",
    description: "",
    file_url: "",
  });

  const { data: sumberList = [], refetch } = api.masterData.getSumberAll.useQuery();

  const createMutation = api.masterData.createSumber.useMutation({
    onSuccess: () => {
      toast.success("Sumber berhasil ditambahkan");
      setShowDialog(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal menambahkan sumber", { description: error.message });
    },
  });

  const updateMutation = api.masterData.updateSumber.useMutation({
    onSuccess: () => {
      toast.success("Sumber berhasil diperbarui");
      setShowDialog(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui sumber", { description: error.message });
    },
  });

  const deleteMutation = api.masterData.deleteSumber.useMutation({
    onSuccess: () => {
      toast.success("Sumber berhasil dihapus");
      setShowDeleteDialog(false);
      setDeletingId(null);
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal menghapus sumber", { description: error.message });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      file_url: "",
    });
    setEditingId(null);
  };

  const handleOpenCreateDialog = () => {
    resetForm();
    setShowDialog(true);
  };

  const handleOpenEditDialog = (sumber: Sumber) => {
    setFormData({
      name: sumber.name,
      description: sumber.description || "",
      file_url: sumber.file_url || "",
    });
    setEditingId(sumber.id);
    setShowDialog(true);
  };

  const handleOpenDeleteDialog = (id: string) => {
    setDeletingId(id);
    setShowDeleteDialog(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name) {
      toast.error("Nama sumber wajib diisi");
      return;
    }

    // Validate URL format if provided
    if (formData.file_url) {
      try {
        new URL(formData.file_url);
      } catch {
        toast.error("Format URL file tidak valid");
        return;
      }
    }

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        name: formData.name,
        description: formData.description || null,
        file_url: formData.file_url || null,
      });
    } else {
      createMutation.mutate({
        name: formData.name,
        description: formData.description || null,
        file_url: formData.file_url || null,
      });
    }
  };

  const handleDelete = () => {
    if (deletingId) {
      deleteMutation.mutate({ id: deletingId });
    }
  };

  const columns: ColumnDef<Sumber>[] = useMemo(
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
        accessorKey: "description",
        header: "Deskripsi",
        cell: ({ row }) => (
          <span className="text-slate-600 text-sm line-clamp-2">
            {row.original.description || "-"}
          </span>
        ),
      },
      {
        accessorKey: "file_url",
        header: "File",
        cell: ({ row }) => (
          row.original.file_url ? (
            <a
              href={row.original.file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm"
            >
              <FileText className="h-4 w-4" />
              Lihat File
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <span className="text-slate-400 text-sm">-</span>
          )
        ),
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
    if (!searchQuery) return sumberList;
    
    const query = searchQuery.toLowerCase();
    return sumberList.filter(
      (sumber) =>
        sumber.name.toLowerCase().includes(query) ||
        (sumber.description?.toLowerCase().includes(query))
    );
  }, [sumberList, searchQuery]);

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
            <h1 className="text-3xl font-bold">Master Sumber</h1>
            <p className="text-slate-600 mt-1">Kelola sumber referensi dan dokumen pendukung</p>
          </div>
        </div>
        <Button onClick={handleOpenCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Sumber
        </Button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          type="text"
          placeholder="Cari sumber..."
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
                  {searchQuery ? "Tidak ada data yang cocok" : "Belum ada data sumber"}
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
              {editingId ? "Edit Sumber" : "Tambah Sumber"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Perbarui informasi sumber referensi"
                : "Tambahkan sumber referensi baru untuk data master"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">
                Nama Sumber <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Contoh: AHSP Kementerian PUPR 2023"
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
                placeholder="Deskripsi sumber referensi (opsional)"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="file_url">
                URL File/Dokumen
                <span className="text-slate-500 text-xs ml-2">(PDF, opsional)</span>
              </Label>
              <Input
                id="file_url"
                type="url"
                value={formData.file_url}
                onChange={(e) =>
                  setFormData({ ...formData, file_url: e.target.value })
                }
                placeholder="https://example.com/document.pdf"
              />
              <p className="text-xs text-slate-500 mt-1">
                💡 Paste URL dari file yang sudah di-upload (Google Drive, Dropbox, dll)
              </p>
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
              Apakah Anda yakin ingin menghapus sumber ini? Tindakan ini tidak
              dapat dibatalkan. Sumber yang digunakan oleh resource tidak dapat dihapus.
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
