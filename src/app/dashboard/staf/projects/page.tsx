"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { Plus, MoreVertical, Eye, Edit, Trash2, Folder, Calendar } from "lucide-react";
import { formatCurrency } from "~/lib/utils";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { toast } from "sonner";

export default function StafProjectsPage() {
  const router = useRouter();
  const [selectedTab, setSelectedTab] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    cover_photo_url: "",
    location: "",
    institution: "",
    unit_satker: "",
    description: "",
  });

  const { data: projects = [], isLoading, refetch } = api.project.getAll.useQuery();

  // Filter projects by tab
  const filteredProjects = useMemo(() => {
    if (selectedTab === "all") return projects;
    
    const statusMap: Record<string, string> = {
      draft: "DRAFT",
      menunggu: "MENUNGGU_APPROVAL",
      aktif: "PROYEK_AKTIF",
      selesai: "PROYEK_SELESAI",
    };
    
    return projects.filter(p => p.status === statusMap[selectedTab]);
  }, [projects, selectedTab]);

  // Create mutation
  const createMutation = api.project.create.useMutation({
    onSuccess: () => {
      toast.success("Proyek berhasil dibuat");
      handleCloseModal();
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal membuat proyek", {
        description: error.message,
      });
    },
  });

  // Update mutation
  const updateMutation = api.project.update.useMutation({
    onSuccess: () => {
      toast.success("Proyek berhasil diperbarui");
      handleCloseModal();
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui proyek", {
        description: error.message,
      });
    },
  });

  // Delete mutation
  const deleteMutation = api.project.delete.useMutation({
    onSuccess: () => {
      toast.success("Proyek berhasil dihapus");
      setShowDeleteDialog(false);
      setDeletingProjectId(null);
      refetch();
    },
    onError: (error) => {
      toast.error("Gagal menghapus proyek", {
        description: error.message,
      });
    },
  });

  const handleOpenCreateModal = () => {
    setEditingProject(null);
    setFormData({
      name: "",
      cover_photo_url: "",
      location: "",
      institution: "",
      unit_satker: "",
      description: "",
    });
    setShowCreateModal(true);
  };

  const handleOpenEditModal = (project: any) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      cover_photo_url: project.cover_photo_url || "",
      location: project.location,
      institution: project.institution,
      unit_satker: project.unit_satker,
      description: project.description,
    });
    setShowCreateModal(true);
  };

  const handleCloseModal = () => {
    setShowCreateModal(false);
    setEditingProject(null);
    setFormData({
      name: "",
      cover_photo_url: "",
      location: "",
      institution: "",
      unit_satker: "",
      description: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (formData.name.length < 5 || formData.name.length > 200) {
      toast.error("Nama proyek harus 5-200 karakter");
      return;
    }

    if (!formData.location || !formData.institution || !formData.unit_satker || !formData.description) {
      toast.error("Semua field wajib diisi");
      return;
    }

    if (editingProject) {
      updateMutation.mutate({
        id: editingProject.id,
        ...formData,
      });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDeleteClick = (projectId: string) => {
    setDeletingProjectId(projectId);
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = () => {
    if (deletingProjectId) {
      deleteMutation.mutate({ id: deletingProjectId });
    }
  };

  const getStatusBadge = (status: string) => {
    const config = {
      DRAFT: { label: "Draft", className: "bg-slate-100 text-slate-700" },
      MENUNGGU_APPROVAL: { label: "Menunggu Approval", className: "bg-amber-100 text-amber-700" },
      PROYEK_AKTIF: { label: "Aktif", className: "bg-green-100 text-green-700" },
      PROYEK_SELESAI: { label: "Selesai", className: "bg-blue-100 text-blue-700" },
    };
    return config[status as keyof typeof config] || config.DRAFT;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Proyek Saya</h1>
          <p className="text-slate-600">Kelola semua proyek Anda</p>
        </div>
        <Button onClick={handleOpenCreateModal}>
          <Plus className="mr-2 h-4 w-4" />
          Tambah Proyek
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="all">Semua</TabsTrigger>
          <TabsTrigger value="draft">Draft</TabsTrigger>
          <TabsTrigger value="menunggu">Menunggu</TabsTrigger>
          <TabsTrigger value="aktif">Aktif</TabsTrigger>
          <TabsTrigger value="selesai">Selesai</TabsTrigger>
        </TabsList>

        <TabsContent value={selectedTab}>
          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="rounded-lg border bg-white p-6 animate-pulse">
                  <div className="h-32 bg-slate-200 rounded mb-4" />
                  <div className="h-6 bg-slate-200 rounded mb-2" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="rounded-lg border bg-white p-12 text-center">
              <Folder className="h-12 w-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                Tidak ada proyek {selectedTab !== "all" && `dengan status ${selectedTab}`}
              </h3>
              <p className="text-slate-600 mb-4">
                {selectedTab === "all" 
                  ? "Mulai buat proyek pertama Anda" 
                  : "Coba filter tab lain atau buat proyek baru"}
              </p>
              {selectedTab === "all" && (
                <Button onClick={handleOpenCreateModal}>
                  <Plus className="mr-2 h-4 w-4" />
                  Tambah Proyek
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project) => {
                const statusBadge = getStatusBadge(project.status);
                const isDraft = project.status === "DRAFT";
                
                return (
                  <div
                    key={project.id}
                    className="rounded-lg border bg-white overflow-hidden hover:shadow-lg transition-shadow group"
                  >
                    {/* Cover Photo */}
                    <div className="h-32 bg-gradient-to-br from-blue-500 to-blue-600 relative overflow-hidden">
                      {project.cover_photo_url ? (
                        <img
                          src={project.cover_photo_url}
                          alt={project.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <Folder className="h-12 w-12 text-white opacity-50" />
                        </div>
                      )}
                      
                      {/* Actions Dropdown */}
                      <div className="absolute top-2 right-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="secondary"
                              size="sm"
                              className="h-8 w-8 p-0"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => router.push(`/dashboard/staf/projects/${project.id}`)}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              Lihat Detail
                            </DropdownMenuItem>
                            {isDraft && (
                              <>
                                <DropdownMenuItem onClick={() => handleOpenEditModal(project)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteClick(project.id)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Hapus
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    {/* Content */}
                    <div
                      className="p-4 space-y-3 cursor-pointer"
                      onClick={() => router.push(`/dashboard/staf/projects/${project.id}`)}
                    >
                      <div>
                        <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-blue-600 transition-colors">
                          {project.name}
                        </h3>
                        <Badge className={`mt-2 ${statusBadge.className}`}>
                          {statusBadge.label}
                        </Badge>
                      </div>

                      {project.location && (
                        <p className="text-sm text-slate-600 line-clamp-1">
                          📍 {project.location}
                        </p>
                      )}

                      <div className="pt-2 border-t">
                        <p className="text-xs text-slate-500">Total RAB</p>
                        <p className="text-lg font-bold text-green-600">
                          {formatCurrency(project.total_rab_value)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Calendar className="h-3 w-3" />
                        <span>
                          {format(new Date(project.updated_at), "dd MMM yyyy", { locale: localeId })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create/Edit Modal */}
      <Dialog open={showCreateModal} onOpenChange={handleCloseModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProject ? "Edit Proyek" : "Tambah Proyek Baru"}
            </DialogTitle>
            <DialogDescription>
              {editingProject 
                ? "Perbarui informasi proyek Anda" 
                : "Buat proyek baru untuk mulai membuat RAB"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">
                Nama Proyek <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Pembangunan Gedung Kantor"
                required
                minLength={5}
                maxLength={200}
              />
              <p className="text-xs text-slate-500 mt-1">5-200 karakter</p>
            </div>

            <div>
              <Label htmlFor="cover_photo_url">Cover Photo URL</Label>
              <Input
                id="cover_photo_url"
                type="url"
                value={formData.cover_photo_url}
                onChange={(e) => setFormData({ ...formData, cover_photo_url: e.target.value })}
                placeholder="https://example.com/photo.jpg"
              />
              <p className="text-xs text-slate-500 mt-1">Opsional</p>
            </div>

            <div>
              <Label htmlFor="location">
                Lokasi <span className="text-red-500">*</span>
              </Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Contoh: Jakarta Pusat"
                required
              />
            </div>

            <div>
              <Label htmlFor="institution">
                Instansi <span className="text-red-500">*</span>
              </Label>
              <Input
                id="institution"
                value={formData.institution}
                onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                placeholder="Contoh: Dinas Pekerjaan Umum"
                required
              />
            </div>

            <div>
              <Label htmlFor="unit_satker">
                Unit Satker <span className="text-red-500">*</span>
              </Label>
              <Input
                id="unit_satker"
                value={formData.unit_satker}
                onChange={(e) => setFormData({ ...formData, unit_satker: e.target.value })}
                placeholder="Contoh: Satker Infrastruktur"
                required
              />
            </div>

            <div>
              <Label htmlFor="description">
                Deskripsi <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Jelaskan detail proyek..."
                required
                className="min-h-[100px]"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseModal}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Menyimpan..."
                  : editingProject
                  ? "Perbarui"
                  : "Buat Proyek"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Proyek?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Proyek dan semua data RAB terkait akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMutation.isPending ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
