"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Plus, Edit2, Trash2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "~/trpc/react";

interface Category {
  id: string;
  name: string;
  isDefault: boolean;
}

interface CategoryManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onUpdateCategories: (categories: Category[]) => void;
  usedCategories: Set<string>; // Categories that have RAB items
  projectId: string; // For updating RAB items when category renamed
  onProjectUpdate?: () => void; // Callback to refetch project data
}

export function CategoryManagementModal({
  isOpen,
  onClose,
  categories,
  onUpdateCategories,
  usedCategories,
  projectId,
  onProjectUpdate,
}: CategoryManagementModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");

  const bulkUpdateCategoryMutation = api.rab.bulkUpdateCategory.useMutation({
    onSuccess: (data) => {
      if (data.updated_count > 0) {
        toast.success(`${data.updated_count} item RAB berhasil diperbarui`);
      }
    },
    onError: (error) => {
      toast.error("Gagal memperbarui kategori", { description: error.message });
    },
  });

  const handleStartEdit = (category: Category) => {
    setEditingId(category.id);
    setEditValue(category.name);
  };

  const handleSaveEdit = async () => {
    if (!editValue.trim()) {
      toast.error("Nama kategori tidak boleh kosong");
      return;
    }

    const oldCategory = categories.find((cat) => cat.id === editingId);
    if (!oldCategory) return;

    const newName = editValue.trim();
    
    try {
      // If name actually changed and category has items, update RAB items
      if (oldCategory.name !== newName && usedCategories.has(oldCategory.name)) {
        await bulkUpdateCategoryMutation.mutateAsync({
          project_id: projectId,
          old_category: oldCategory.name,
          new_category: newName,
        });
      }

      // Update local category list AFTER mutation succeeds
      const updated = categories.map((cat) =>
        cat.id === editingId ? { ...cat, name: newName } : cat
      );
      onUpdateCategories(updated);
      
      // Trigger parent to refetch project data so rabByKategori updates
      // This must happen AFTER local state update to avoid race condition
      if (oldCategory.name !== newName && usedCategories.has(oldCategory.name)) {
        onProjectUpdate?.();
      }
      
      setEditingId(null);
      setEditValue("");
      toast.success("Kategori berhasil diubah");
    } catch (error) {
      console.error("Failed to rename category:", error);
      toast.error("Gagal mengubah kategori");
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const handleDelete = (category: Category) => {
    if (usedCategories.has(category.name)) {
      toast.error("Tidak dapat menghapus kategori yang masih memiliki item RAB");
      return;
    }

    const updated = categories.filter((cat) => cat.id !== category.id);
    onUpdateCategories(updated);
    toast.success("Kategori berhasil dihapus");
  };

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) {
      toast.error("Nama kategori tidak boleh kosong");
      return;
    }

    if (categories.some((cat) => cat.name.toLowerCase() === newCategoryName.trim().toLowerCase())) {
      toast.error("Kategori dengan nama tersebut sudah ada");
      return;
    }

    const newCategory: Category = {
      id: `custom-${Date.now()}`,
      name: newCategoryName.trim(),
      isDefault: false,
    };

    onUpdateCategories([...categories, newCategory]);
    setNewCategoryName("");
    toast.success("Kategori berhasil ditambahkan");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>⚙️ Atur Kategori</DialogTitle>
          <DialogDescription>
            Kelola kategori untuk proyek ini. Perubahan hanya berlaku untuk proyek ini dan tidak
            akan mempengaruhi master data kategori pekerjaan.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Add New Category */}
          <div className="bg-slate-50 p-4 rounded-lg border">
            <h4 className="font-semibold mb-3 text-sm">Tambah Kategori Baru</h4>
            <div className="flex gap-2">
              <Input
                placeholder="Nama kategori baru..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleAddCategory();
                  }
                }}
              />
              <Button onClick={handleAddCategory}>
                <Plus className="h-4 w-4 mr-2" />
                Tambah
              </Button>
            </div>
          </div>

          {/* Category List */}
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Daftar Kategori</h4>
            {categories.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                Belum ada kategori. Tambahkan kategori pertama Anda!
              </div>
            ) : (
              <div className="space-y-2">
                {categories.map((category, index) => (
                  <div
                    key={category.id}
                    className="flex items-center gap-3 p-3 border rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <span className="text-slate-500 font-mono text-sm w-8">
                      {index + 1}.
                    </span>

                    {editingId === category.id ? (
                      <>
                        <Input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="flex-1"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveEdit();
                            if (e.key === "Escape") handleCancelEdit();
                          }}
                        />
                        <Button size="sm" variant="ghost" onClick={handleSaveEdit}>
                          <Check className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                          <X className="h-4 w-4 text-red-600" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 font-medium">{category.name}</span>
                        {category.isDefault && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                            Default
                          </span>
                        )}
                        {usedCategories.has(category.name) && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                            Ada item
                          </span>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleStartEdit(category)}
                        >
                          <Edit2 className="h-4 w-4 text-blue-600" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(category)}
                          disabled={usedCategories.has(category.name)}
                        >
                          <Trash2
                            className={`h-4 w-4 ${
                              usedCategories.has(category.name)
                                ? "text-slate-300"
                                : "text-red-600"
                            }`}
                          />
                        </Button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-yellow-50 border-l-4 border-yellow-500 p-3 rounded text-sm">
            <p className="text-yellow-800">
              <strong>Tips:</strong> Kategori yang memiliki item RAB tidak dapat dihapus. Pindahkan
              atau hapus item terlebih dahulu.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
