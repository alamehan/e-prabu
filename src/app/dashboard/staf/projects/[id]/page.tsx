"use client";

import { useState, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { api } from "~/trpc/react";
import { RABBuilder } from "~/components/rab/rab-builder";
import { ProjectInfo } from "~/components/project/project-info";
import { ChecklistForm } from "~/components/project/checklist-form";
import { generateRABPDF } from "~/components/pdf/rab-pdf";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { ArrowLeft, AlertCircle, FolderOpen, Printer } from "lucide-react";
import { toast } from "sonner";

export default function ProjectDetailPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;
  const [selectedTab, setSelectedTab] = useState("rab");
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const { data: project, isLoading, refetch } = api.project.getById.useQuery({ id: projectId });

  const isDraft = project?.status === "DRAFT";
  const isLocked = !isDraft;
  const showChecklistTab = project?.status === "PROYEK_AKTIF" || project?.status === "PROYEK_SELESAI";

  const handlePrintRAB = async () => {
    if (!project) return;
    
    setIsGeneratingPDF(true);
    toast.loading("Generating PDF...", { id: "pdf-generation" });
    
    try {
      const result = await generateRABPDF(project);
      
      if (result.success) {
        toast.success(`PDF berhasil diunduh: ${result.filename}`, { id: "pdf-generation" });
      } else {
        toast.error(`Gagal generate PDF: ${result.error}`, { id: "pdf-generation" });
      }
    } catch (error) {
      toast.error("Terjadi kesalahan saat generate PDF", { id: "pdf-generation" });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const getStatusBadge = (status: string): { label: string; className: string } => {
    const config: Record<string, { label: string; className: string }> = {
      DRAFT: { label: "Draft", className: "bg-slate-100 text-slate-700" },
      MENUNGGU_APPROVAL: { label: "Menunggu Approval", className: "bg-amber-100 text-amber-700" },
      PROYEK_AKTIF: { label: "Aktif", className: "bg-green-100 text-green-700" },
      PROYEK_SELESAI: { label: "Selesai", className: "bg-blue-100 text-blue-700" },
    };
    return config[status] ?? { label: "Draft", className: "bg-slate-100 text-slate-700" };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Memuat data proyek...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <FolderOpen className="h-16 w-16 text-slate-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Proyek Tidak Ditemukan</h2>
          <p className="text-slate-600 mb-4">Proyek yang Anda cari tidak ditemukan</p>
          <Button onClick={() => router.push("/dashboard/staf/projects")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali ke Daftar Proyek
          </Button>
        </div>
      </div>
    );
  }

  const statusBadge = getStatusBadge(project.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard/staf/projects")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Kembali
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{project.name}</h1>
            <p className="text-slate-600 text-sm">📍 {project.location}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isDraft && (
            <Button
              variant="outline"
              onClick={handlePrintRAB}
              disabled={isGeneratingPDF}
            >
              <Printer className="h-4 w-4 mr-2" />
              {isGeneratingPDF ? "Generating..." : "Print RAB"}
            </Button>
          )}
          <Badge className={statusBadge.className}>{statusBadge.label}</Badge>
        </div>
      </div>

      {/* Locked Banner */}
      {isLocked && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <div>
            <p className="font-medium text-amber-900">RAB Terkunci</p>
            <p className="text-sm text-amber-700">
              RAB tidak dapat diedit karena proyek sudah disubmit atau disetujui
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="info">Informasi Proyek</TabsTrigger>
          <TabsTrigger value="rab">Detail RAB</TabsTrigger>
          {showChecklistTab && <TabsTrigger value="checklist">Form Checklist</TabsTrigger>}
        </TabsList>

        {/* Tab: Informasi Proyek */}
        <TabsContent value="info">
          <ProjectInfo project={project} onUpdate={refetch} />
        </TabsContent>

        {/* Tab: Detail RAB */}
        <TabsContent value="rab">
          <RABBuilder project={project} isDraft={isDraft} onUpdate={refetch} />
        </TabsContent>

        {/* Tab: Form Checklist */}
        {showChecklistTab && (
          <TabsContent value="checklist">
            <ChecklistForm project={project} onUpdate={refetch} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
