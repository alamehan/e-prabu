"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { Badge } from "~/components/ui/badge";
import { formatCurrency } from "~/lib/utils";
import { toast } from "sonner";
import {
  Calendar,
  MapPin,
  Building2,
  FileText,
  Image as ImageIcon,
  Edit2,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
} from "lucide-react";
import type { RouterOutputs } from "~/trpc/react";

type ProjectWithDetails = RouterOutputs["project"]["getById"];

interface ProjectInfoProps {
  project: ProjectWithDetails;
  onUpdate?: () => void;
}

const updateProjectSchema = z.object({
  name: z.string().min(1, "Nama proyek wajib diisi"),
  location: z.string().min(1, "Lokasi wajib diisi"),
  institution: z.string().min(1, "Instansi wajib diisi"),
  unit_satker: z.string().min(1, "Unit/Satker wajib diisi"),
  description: z.string().min(1, "Deskripsi wajib diisi"),
  cover_photo_url: z.string().optional(),
});

type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export function ProjectInfo({ project, onUpdate }: ProjectInfoProps) {
  const [isEditing, setIsEditing] = useState(false);
  const isDraft = project.status === "DRAFT";

  const updateMutation = api.project.update.useMutation({
    onSuccess: () => {
      toast.success("Proyek berhasil diperbarui");
      setIsEditing(false);
      onUpdate?.();
    },
    onError: (error) => {
      toast.error(error.message || "Gagal memperbarui proyek");
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<UpdateProjectInput>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: {
      name: project.name,
      location: project.location,
      institution: project.institution,
      unit_satker: project.unit_satker,
      description: project.description,
      cover_photo_url: project.cover_photo_url || "",
    },
  });

  const onSubmit = (data: UpdateProjectInput) => {
    updateMutation.mutate({
      id: project.id,
      ...data,
    });
  };

  const handleCancelEdit = () => {
    reset();
    setIsEditing(false);
  };

  const getStatusConfig = (status: string): { label: string; className: string; icon: React.ReactNode } => {
    const defaultConfig = {
      label: "Draft",
      className: "bg-slate-100 text-slate-700",
      icon: <FileText className="h-4 w-4" />,
    };

    const configs: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
      DRAFT: defaultConfig,
      MENUNGGU_APPROVAL: {
        label: "Menunggu Approval",
        className: "bg-amber-100 text-amber-700",
        icon: <Clock className="h-4 w-4" />,
      },
      PROYEK_AKTIF: {
        label: "Proyek Aktif",
        className: "bg-green-100 text-green-700",
        icon: <CheckCircle2 className="h-4 w-4" />,
      },
      PROYEK_SELESAI: {
        label: "Proyek Selesai",
        className: "bg-blue-100 text-blue-700",
        icon: <CheckCircle2 className="h-4 w-4" />,
      },
    };
    
    return configs[status] ?? defaultConfig;
  };

  const statusConfig = getStatusConfig(project.status);

  // EDIT MODE - Only for DRAFT projects
  if (isDraft && isEditing) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Edit Informasi Proyek</h2>
          <Button variant="ghost" size="sm" onClick={handleCancelEdit}>
            <X className="h-4 w-4 mr-2" />
            Batal
          </Button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Cover Photo */}
          <div className="rounded-lg border bg-white p-6">
            <Label htmlFor="cover_photo_url">Cover Photo URL</Label>
            <div className="mt-2">
              <Input
                id="cover_photo_url"
                {...register("cover_photo_url")}
                placeholder="https://example.com/image.jpg"
              />
              {errors.cover_photo_url && (
                <p className="text-sm text-red-600 mt-1">{errors.cover_photo_url.message}</p>
              )}
            </div>
          </div>

          {/* Basic Info */}
          <div className="rounded-lg border bg-white p-6 space-y-4">
            <h3 className="font-semibold text-lg">Informasi Dasar</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="name">Nama Proyek *</Label>
                <Input
                  id="name"
                  {...register("name")}
                  placeholder="Masukkan nama proyek"
                  className={errors.name ? "border-red-500" : ""}
                />
                {errors.name && (
                  <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="location">Lokasi *</Label>
                <Input
                  id="location"
                  {...register("location")}
                  placeholder="Masukkan lokasi"
                  className={errors.location ? "border-red-500" : ""}
                />
                {errors.location && (
                  <p className="text-sm text-red-600 mt-1">{errors.location.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="institution">Instansi *</Label>
                <Input
                  id="institution"
                  {...register("institution")}
                  placeholder="Masukkan instansi"
                  className={errors.institution ? "border-red-500" : ""}
                />
                {errors.institution && (
                  <p className="text-sm text-red-600 mt-1">{errors.institution.message}</p>
                )}
              </div>

              <div className="col-span-2">
                <Label htmlFor="unit_satker">Unit/Satker *</Label>
                <Input
                  id="unit_satker"
                  {...register("unit_satker")}
                  placeholder="Masukkan unit/satker"
                  className={errors.unit_satker ? "border-red-500" : ""}
                />
                {errors.unit_satker && (
                  <p className="text-sm text-red-600 mt-1">{errors.unit_satker.message}</p>
                )}
              </div>

              <div className="col-span-2">
                <Label htmlFor="description">Deskripsi *</Label>
                <Textarea
                  id="description"
                  {...register("description")}
                  placeholder="Masukkan deskripsi proyek"
                  rows={4}
                  className={errors.description ? "border-red-500" : ""}
                />
                {errors.description && (
                  <p className="text-sm text-red-600 mt-1">{errors.description.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancelEdit}
              disabled={updateMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </div>
    );
  }

  // VIEW MODE - For all projects
  return (
    <div className="space-y-6">
      {/* Header with Edit Button */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Informasi Proyek</h2>
        {isDraft && (
          <Button onClick={() => setIsEditing(true)} size="sm">
            <Edit2 className="h-4 w-4 mr-2" />
            Edit
          </Button>
        )}
      </div>

      {/* Cover Photo */}
      {project.cover_photo_url && (
        <div className="rounded-lg overflow-hidden border">
          <img
            src={project.cover_photo_url}
            alt={project.name}
            className="w-full h-64 object-cover"
          />
        </div>
      )}

      {/* Status Badge */}
      <div className="rounded-lg border bg-white p-6">
        <div className="flex items-center gap-2">
          <Label className="text-slate-600">Status Proyek:</Label>
          <Badge className={statusConfig.className}>
            <span className="flex items-center gap-1">
              {statusConfig.icon}
              {statusConfig.label}
            </span>
          </Badge>
        </div>

        {/* Rejection Reason */}
        {project.rejection_reason && isDraft && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-900">Alasan Penolakan:</p>
                <p className="text-sm text-red-700 mt-1">{project.rejection_reason}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Basic Information */}
      <div className="rounded-lg border bg-white p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5 text-blue-600" />
          Informasi Dasar
        </h3>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <Label className="text-slate-600 flex items-center gap-1">
              <FileText className="h-4 w-4" />
              Nama Proyek
            </Label>
            <p className="font-semibold text-lg mt-1">{project.name}</p>
          </div>

          <div>
            <Label className="text-slate-600 flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              Lokasi
            </Label>
            <p className="font-medium mt-1">{project.location}</p>
          </div>

          <div>
            <Label className="text-slate-600 flex items-center gap-1">
              <Building2 className="h-4 w-4" />
              Instansi
            </Label>
            <p className="font-medium mt-1">{project.institution}</p>
          </div>

          <div>
            <Label className="text-slate-600 flex items-center gap-1">
              <Building2 className="h-4 w-4" />
              Unit/Satker
            </Label>
            <p className="font-medium mt-1">{project.unit_satker}</p>
          </div>

          <div className="col-span-2">
            <Label className="text-slate-600">Deskripsi</Label>
            <p className="font-medium mt-1 text-slate-700 leading-relaxed">
              {project.description}
            </p>
          </div>
        </div>
      </div>

      {/* Project Statistics */}
      <div className="rounded-lg border bg-white p-6">
        <h3 className="text-lg font-semibold mb-4">Statistik Proyek</h3>
        <div className="grid grid-cols-2 gap-6">
          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
            <Label className="text-green-700 text-sm">Total RAB</Label>
            <p className="text-3xl font-bold text-green-600 mt-2">
              {formatCurrency(project.total_rab_value)}
            </p>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <Label className="text-blue-700 text-sm">Jumlah Item RAB</Label>
            <p className="text-3xl font-bold text-blue-600 mt-2">
              {project.rab_items.length}
            </p>
          </div>
        </div>
      </div>

      {/* Timeline - Only for non-DRAFT projects */}
      {!isDraft && (
        <div className="rounded-lg border bg-white p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-purple-600" />
            Timeline Proyek
          </h3>
          <div className="space-y-4">
            {/* Created */}
            <div className="flex items-start gap-3 pb-4 border-b">
              <div className="p-2 bg-slate-100 rounded-full">
                <Calendar className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="font-semibold">Proyek Dibuat</p>
                <p className="text-sm text-slate-600">
                  {format(new Date(project.created_at), "dd MMMM yyyy 'pukul' HH:mm", { locale: localeId })}
                </p>
                <p className="text-sm text-slate-500 mt-1">Oleh: {project.owner.full_name}</p>
              </div>
            </div>

            {/* Submitted */}
            {project.submitted_at && (
              <div className="flex items-start gap-3 pb-4 border-b">
                <div className="p-2 bg-amber-100 rounded-full">
                  <Clock className="h-4 w-4 text-amber-600" />
                </div>
                <div>
                  <p className="font-semibold">Disubmit untuk Approval</p>
                  <p className="text-sm text-slate-600">
                    {format(new Date(project.submitted_at), "dd MMMM yyyy 'pukul' HH:mm", { locale: localeId })}
                  </p>
                </div>
              </div>
            )}

            {/* Approved */}
            {project.approved_at && project.approved_by && (
              <div className="flex items-start gap-3 pb-4 border-b">
                <div className="p-2 bg-green-100 rounded-full">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold">Proyek Disetujui</p>
                  <p className="text-sm text-slate-600">
                    {format(new Date(project.approved_at), "dd MMMM yyyy 'pukul' HH:mm", { locale: localeId })}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">Oleh: {project.approved_by.full_name}</p>
                </div>
              </div>
            )}

            {/* Completed */}
            {project.completed_at && (
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-full">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold">Proyek Selesai</p>
                  <p className="text-sm text-slate-600">
                    {format(new Date(project.completed_at), "dd MMMM yyyy 'pukul' HH:mm", { locale: localeId })}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Owner Information */}
      <div className="rounded-lg border bg-white p-6">
        <h3 className="text-lg font-semibold mb-4">Informasi Pengelola</h3>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <Label className="text-slate-600">Dibuat Oleh</Label>
            <p className="font-medium mt-1">{project.owner.full_name}</p>
            <p className="text-sm text-slate-500">{project.owner.email}</p>
          </div>
          {project.approved_by && (
            <div>
              <Label className="text-slate-600">Disetujui Oleh</Label>
              <p className="font-medium mt-1">{project.approved_by.full_name}</p>
              <p className="text-sm text-slate-500">{project.approved_by.email}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
