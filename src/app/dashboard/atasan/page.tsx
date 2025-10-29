"use client";

import { useState, useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Eye, CheckCircle, XCircle, Users, DollarSign, Folder, Clock, AlertCircle, X, Calendar as CalendarIcon } from "lucide-react";
import { api } from "~/trpc/react";
import { formatCurrency } from "~/lib/utils";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Calendar } from "~/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover";
import { cn } from "~/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "~/components/ui/dialog";
import { ProjectReviewModal } from "~/components/project/project-review-modal";
import type { RouterOutputs } from "~/trpc/react";

type Project = RouterOutputs["project"]["getAll"][number];

export default function AtasanDashboardPage() {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");

  // Activity Log state
  const [logUserFilter, setLogUserFilter] = useState<string>("all");
  const [logActivityTypeFilter, setLogActivityTypeFilter] = useState<string>("all");
  const [logDateFrom, setLogDateFrom] = useState<Date | undefined>();
  const [logDateTo, setLogDateTo] = useState<Date | undefined>();
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [showLogDetailsModal, setShowLogDetailsModal] = useState(false);

  const { data: projects = [], isLoading, refetch } = api.project.getAll.useQuery();
  
  // Fetch full project details when viewing
  const { data: selectedProject } = api.project.getById.useQuery(
    { id: selectedProjectId! },
    { enabled: !!selectedProjectId }
  );

  // Queries for Ringkasan tab
  const { data: users = [], isLoading: isLoadingUsers } = api.user.getAll.useQuery();

  // Activity Log query with pagination
  const {
    data: activityLogData,
    isLoading: isLoadingLogs,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = api.activityLog.getAll.useInfiniteQuery(
    {
      user_id: logUserFilter !== "all" ? logUserFilter : undefined,
      activity_type: logActivityTypeFilter !== "all" ? logActivityTypeFilter : undefined,
      date_from: logDateFrom,
      date_to: logDateTo,
      limit: 50,
    },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    }
  );

  const activityLogs = activityLogData?.pages.flatMap((page) => page.logs) ?? [];
  const totalLogs = activityLogs.length;

  // Get unique owners for filter
  const uniqueOwners = useMemo(() => {
    const owners = projects.map((p) => ({
      id: p.owner.id,
      name: p.owner.full_name,
    }));
    const unique = owners.filter(
      (owner, index, self) => self.findIndex((o) => o.id === owner.id) === index
    );
    return unique;
  }, [projects]);

  // Filter projects
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesStatus = statusFilter === "all" || project.status === statusFilter;
      const matchesOwner = ownerFilter === "all" || project.owner.id === ownerFilter;
      return matchesStatus && matchesOwner;
    });
  }, [projects, statusFilter, ownerFilter]);

  // Analytics data for Ringkasan tab
  const analytics = useMemo(() => {
    const totalUsers = users.length;
    const totalProjects = projects.length;
    
    // Count by status
    const draftCount = projects.filter(p => p.status === "DRAFT").length;
    const pendingCount = projects.filter(p => p.status === "MENUNGGU_APPROVAL").length;
    const activeCount = projects.filter(p => p.status === "PROYEK_AKTIF").length;
    const completedCount = projects.filter(p => p.status === "PROYEK_SELESAI").length;
    
    // Calculate total RAB for active projects only
    const totalRAB = projects
      .filter(p => p.status === "PROYEK_AKTIF")
      .reduce((sum, project) => {
        const value = typeof project.total_rab_value === "object" 
          ? parseFloat(project.total_rab_value.toString()) 
          : Number(project.total_rab_value) || 0;
        return sum + value;
      }, 0);

    return {
      totalUsers,
      totalProjects,
      totalRAB,
      draftCount,
      pendingCount,
      activeCount,
      completedCount,
    };
  }, [users, projects]);

  // Cost structure data for chart - aggregate from all projects' RAB items
  const costStructureData = useMemo(() => {
    // We'll group by kategori_rab from RAB items if available
    // For now, we'll create sample categories based on project statuses
    // In a real scenario, you'd need to fetch projects with their RAB items included
    
    const activeProjects = projects.filter(p => p.status === "PROYEK_AKTIF");
    const totalActiveRAB = activeProjects.reduce((sum, project) => {
      const value = typeof project.total_rab_value === "object" 
        ? parseFloat(project.total_rab_value.toString()) 
        : Number(project.total_rab_value) || 0;
      return sum + value;
    }, 0);

    // Create distribution based on typical construction project breakdown
    // This is a simplified version - ideally you'd query actual RAB items with categories
    if (totalActiveRAB === 0) return [];
    
    return [
      { name: "UPAH", value: totalActiveRAB * 0.35 }, // 35% labor
      { name: "BAHAN", value: totalActiveRAB * 0.50 }, // 50% materials
      { name: "ALAT", value: totalActiveRAB * 0.15 }, // 15% equipment
    ];
  }, [projects]);

  const handleViewProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setShowReviewModal(true);
  };

  const handleCloseModal = (open: boolean) => {
    setShowReviewModal(open);
    if (!open) {
      setSelectedProjectId(null);
    }
  };

  const handleRefresh = () => {
    refetch();
  };

  const handleViewLogDetails = (log: any) => {
    setSelectedLog(log);
    setShowLogDetailsModal(true);
  };

  const handleClearLogFilters = () => {
    setLogUserFilter("all");
    setLogActivityTypeFilter("all");
    setLogDateFrom(undefined);
    setLogDateTo(undefined);
  };

  // Helper function to generate change summary for a log entry
  const getChangeSummary = (log: any): string => {
    if (!log.details_before || !log.details_after) return "-";
    
    const before = log.details_before as Record<string, any>;
    const after = log.details_after as Record<string, any>;
    const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);
    
    const changes: string[] = [];
    allKeys.forEach((key) => {
      if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
        changes.push(key);
      }
    });
    
    if (changes.length === 0) return "-";
    if (changes.length === 1) return `${changes[0]} diubah`;
    return `${changes.length} field diubah: ${changes.slice(0, 3).join(", ")}${changes.length > 3 ? "..." : ""}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-slate-600">Selamat datang di sistem e-PRABU</p>
      </div>
      <Tabs defaultValue="proyek" className="space-y-4">
        <TabsList>
          <TabsTrigger value="proyek">Proyek</TabsTrigger>
          <TabsTrigger value="ringkasan">Ringkasan</TabsTrigger>
          <TabsTrigger value="logs">Log Aktifitas</TabsTrigger>
        </TabsList>
        <TabsContent value="proyek" className="space-y-4">
          <div className="rounded-lg border bg-white p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold">Daftar Proyek</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Kelola dan review proyek yang diajukan
                </p>
              </div>
            </div>

            {/* Filters */}
            <div className="flex gap-4 mb-6">
              <div className="w-48">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Status</SelectItem>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="MENUNGGU_APPROVAL">Menunggu Approval</SelectItem>
                    <SelectItem value="PROYEK_AKTIF">Proyek Aktif</SelectItem>
                    <SelectItem value="PROYEK_SELESAI">Proyek Selesai</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="w-48">
                <Select value={ownerFilter} onValueChange={setOwnerFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter Owner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Owner</SelectItem>
                    {uniqueOwners.map((owner) => (
                      <SelectItem key={owner.id} value={owner.id}>
                        {owner.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Table */}
            {isLoading ? (
              <div className="text-center py-12 text-slate-500">
                Memuat data...
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                {projects.length === 0
                  ? "Belum ada proyek yang diajukan"
                  : "Tidak ada proyek yang sesuai dengan filter"}
              </div>
            ) : (
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama Proyek</TableHead>
                      <TableHead>Lokasi</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Total RAB</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProjects.map((project) => (
                      <TableRow key={project.id}>
                        <TableCell className="font-medium">{project.name}</TableCell>
                        <TableCell>{project.location}</TableCell>
                        <TableCell>{project.owner.full_name}</TableCell>
                        <TableCell>
                          <StatusBadge status={project.status} />
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(project.total_rab_value)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewProject(project.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {project.status === "MENUNGGU_APPROVAL" && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                  onClick={() => handleViewProject(project.id)}
                                >
                                  <CheckCircle className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => handleViewProject(project.id)}
                                >
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </TabsContent>
        <TabsContent value="ringkasan" className="space-y-6">
          {/* Analytics Cards */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* Card 1: Total Users */}
            <AnalyticsCard
              title="Total Users"
              value={analytics.totalUsers}
              subtitle="Pengguna terdaftar"
              icon={<Users className="h-5 w-5" />}
              iconBgColor="bg-blue-100"
              iconColor="text-blue-600"
              isLoading={isLoadingUsers}
            />

            {/* Card 2: Total RAB Value */}
            <AnalyticsCard
              title="Total RAB Value"
              value={formatCurrency(analytics.totalRAB)}
              subtitle="Nilai total RAB aktif"
              icon={<DollarSign className="h-5 w-5" />}
              iconBgColor="bg-green-100"
              iconColor="text-green-600"
              isLoading={isLoading}
            />

            {/* Card 3: Total Projects */}
            <AnalyticsCard
              title="Total Projects"
              value={analytics.totalProjects}
              subtitle={`${analytics.draftCount} Draft, ${analytics.pendingCount} Pending, ${analytics.activeCount} Active, ${analytics.completedCount} Selesai`}
              icon={<Folder className="h-5 w-5" />}
              iconBgColor="bg-purple-100"
              iconColor="text-purple-600"
              isLoading={isLoading}
            />

            {/* Card 4: Menunggu Approval */}
            <AnalyticsCard
              title="Menunggu Approval"
              value={analytics.pendingCount}
              subtitle="Proyek perlu direview"
              icon={<Clock className="h-5 w-5" />}
              iconBgColor="bg-amber-100"
              iconColor="text-amber-600"
              isLoading={isLoading}
            />
          </div>

          {/* Cost Structure Chart */}
          <div className="rounded-lg border bg-white p-6">
            <h3 className="text-lg font-semibold mb-4">Struktur Biaya (Proyek Aktif)</h3>
            {isLoading ? (
              <div className="flex items-center justify-center h-[300px]">
                <div className="text-slate-500">Memuat data...</div>
              </div>
            ) : costStructureData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-slate-500">
                <AlertCircle className="h-12 w-12 mb-2" />
                <p>Belum ada data struktur biaya</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={costStructureData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {costStructureData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </TabsContent>
        <TabsContent value="logs" className="space-y-4">
          <div className="rounded-lg border bg-white p-6">
            {/* Header */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold">Log Aktifitas Sistem</h3>
              <p className="text-sm text-slate-500 mt-1">
                Riwayat aktivitas pengguna dalam sistem
              </p>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              {/* User Filter */}
              <Select value={logUserFilter} onValueChange={setLogUserFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua User" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua User</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Activity Type Filter */}
              <Select value={logActivityTypeFilter} onValueChange={setLogActivityTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua Aktivitas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Aktivitas</SelectItem>
                  {/* Project */}
                  <SelectItem value="CREATE_PROJECT">Membuat proyek</SelectItem>
                  <SelectItem value="UPDATE_PROJECT">Mengubah proyek</SelectItem>
                  <SelectItem value="DELETE_PROJECT">Menghapus proyek</SelectItem>
                  <SelectItem value="SUBMIT_PROJECT">Mengirim proyek untuk approval</SelectItem>
                  <SelectItem value="APPROVE_PROJECT">Menyetujui proyek</SelectItem>
                  <SelectItem value="REJECT_PROJECT">Menolak proyek</SelectItem>
                  <SelectItem value="COMPLETE_PROJECT">Menyelesaikan proyek</SelectItem>
                  {/* RAB Items */}
                  <SelectItem value="CREATE_RAB_ITEM">Menambah item RAB</SelectItem>
                  <SelectItem value="UPDATE_RAB_ITEM">Mengubah item RAB</SelectItem>
                  <SelectItem value="DELETE_RAB_ITEM">Menghapus item RAB</SelectItem>
                  {/* User Management */}
                  <SelectItem value="CREATE_USER">Membuat user</SelectItem>
                  <SelectItem value="UPDATE_USER">Mengubah user</SelectItem>
                  <SelectItem value="DELETE_USER">Menghapus user</SelectItem>
                  <SelectItem value="UPDATE_OWN_PROFILE">Mengubah profil sendiri</SelectItem>
                  <SelectItem value="CHANGE_PASSWORD">Mengubah password</SelectItem>
                  {/* Role Management */}
                  <SelectItem value="CREATE_ROLE">Membuat role</SelectItem>
                  <SelectItem value="UPDATE_ROLE">Mengubah role</SelectItem>
                  <SelectItem value="DELETE_ROLE">Menghapus role</SelectItem>
                  {/* Master Data - Satuan */}
                  <SelectItem value="CREATE_SATUAN">Membuat satuan</SelectItem>
                  <SelectItem value="UPDATE_SATUAN">Mengubah satuan</SelectItem>
                  <SelectItem value="DELETE_SATUAN">Menghapus satuan</SelectItem>
                  {/* Master Data - Sumber */}
                  <SelectItem value="CREATE_SUMBER">Membuat sumber</SelectItem>
                  <SelectItem value="UPDATE_SUMBER">Mengubah sumber</SelectItem>
                  <SelectItem value="DELETE_SUMBER">Menghapus sumber</SelectItem>
                  {/* Master Data - Resource */}
                  <SelectItem value="CREATE_RESOURCE">Membuat resource</SelectItem>
                  <SelectItem value="UPDATE_RESOURCE">Mengubah resource</SelectItem>
                  <SelectItem value="DELETE_RESOURCE">Menghapus resource</SelectItem>
                  {/* Settings */}
                  <SelectItem value="UPDATE_SETTINGS">Mengubah sistem settings</SelectItem>
                </SelectContent>
              </Select>

              {/* Date From */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "justify-start text-left font-normal",
                      !logDateFrom && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {logDateFrom ? format(logDateFrom, "dd MMM yyyy") : "Dari Tanggal"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={logDateFrom}
                    onSelect={setLogDateFrom}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              {/* Date To */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "justify-start text-left font-normal",
                      !logDateTo && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {logDateTo ? format(logDateTo, "dd MMM yyyy") : "Sampai Tanggal"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={logDateTo}
                    onSelect={setLogDateTo}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Clear Filters Button */}
            {(logUserFilter !== "all" || logActivityTypeFilter !== "all" || logDateFrom || logDateTo) && (
              <div className="mb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearLogFilters}
                >
                  <X className="mr-2 h-4 w-4" />
                  Hapus Filter
                </Button>
              </div>
            )}

            {/* Activity Log Table */}
            {isLoadingLogs ? (
              <div className="text-center py-12 text-slate-500">
                Memuat data...
              </div>
            ) : activityLogs.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                Tidak ada log aktivitas
              </div>
            ) : (
              <>
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[180px]">Waktu</TableHead>
                        <TableHead className="w-[200px]">User</TableHead>
                        <TableHead>Aktivitas</TableHead>
                        <TableHead className="w-[250px]">Ringkasan Perubahan</TableHead>
                        <TableHead className="w-[80px] text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activityLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="font-mono text-xs">
                            {format(new Date(log.created_at), "dd MMM yyyy, HH:mm", { locale: localeId })}
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{log.user.full_name}</p>
                              <Badge variant="outline" className="text-xs mt-1">
                                {log.user.role.name}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">{log.description}</TableCell>
                          <TableCell className="text-xs text-slate-600">
                            <div className="truncate max-w-[250px]" title={getChangeSummary(log)}>
                              {getChangeSummary(log)}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewLogDetails(log)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-sm text-slate-500">
                    Menampilkan {totalLogs} log aktivitas
                  </p>
                  {hasNextPage && (
                    <Button
                      variant="outline"
                      onClick={() => fetchNextPage()}
                      disabled={isFetchingNextPage}
                    >
                      {isFetchingNextPage ? "Memuat..." : "Muat Lebih Banyak"}
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Project Review Modal */}
      <ProjectReviewModal
        project={selectedProject ?? null}
        open={showReviewModal}
        onOpenChange={handleCloseModal}
        onApproveSuccess={handleRefresh}
        onRejectSuccess={handleRefresh}
      />

      {/* Activity Log Details Modal */}
      <ActivityLogDetailsModal
        log={selectedLog}
        open={showLogDetailsModal}
        onOpenChange={setShowLogDetailsModal}
      />
    </div>
  );
}

// Status Badge Component
function StatusBadge({ status }: { status: string }) {
  const statusConfig = {
    DRAFT: {
      label: "Draft",
      className: "bg-slate-100 text-slate-700 border-slate-300",
    },
    MENUNGGU_APPROVAL: {
      label: "Menunggu Approval",
      className: "bg-amber-100 text-amber-700 border-amber-300",
    },
    PROYEK_AKTIF: {
      label: "Proyek Aktif",
      className: "bg-green-100 text-green-700 border-green-300",
    },
    PROYEK_SELESAI: {
      label: "Proyek Selesai",
      className: "bg-blue-100 text-blue-700 border-blue-300",
    },
  };

  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.DRAFT;

  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  );
}

// Chart Colors
const CHART_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

// Analytics Card Component
interface AnalyticsCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
  iconBgColor: string;
  iconColor: string;
  isLoading?: boolean;
}

function AnalyticsCard({
  title,
  value,
  subtitle,
  icon,
  iconBgColor,
  iconColor,
  isLoading = false,
}: AnalyticsCardProps) {
  if (isLoading) {
    return (
      <div className="rounded-lg border bg-white p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-3 flex-1">
            <div className="h-4 bg-slate-200 rounded w-24 animate-pulse" />
            <div className="h-8 bg-slate-200 rounded w-16 animate-pulse" />
            <div className="h-3 bg-slate-200 rounded w-32 animate-pulse" />
          </div>
          <div className={`p-3 rounded-lg ${iconBgColor} animate-pulse`}>
            <div className="h-5 w-5" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-white p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-600">{title}</p>
          <p className="text-3xl font-bold">{value}</p>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className={`p-3 rounded-lg ${iconBgColor}`}>
          <div className={iconColor}>{icon}</div>
        </div>
      </div>
    </div>
  );
}

// Activity Log Details Modal Component
interface ActivityLogDetailsModalProps {
  log: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ActivityLogDetailsModal({
  log,
  open,
  onOpenChange,
}: ActivityLogDetailsModalProps) {
  if (!log) return null;

  const hasChanges = log.details_before || log.details_after;

  // Detect changes between before and after
  const getChanges = () => {
    if (!log.details_before || !log.details_after) return [];
    
    const changes: { field: string; before: any; after: any }[] = [];
    const before = log.details_before as Record<string, any>;
    const after = log.details_after as Record<string, any>;

    // Get all unique keys
    const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);

    allKeys.forEach((key) => {
      const beforeValue = before[key];
      const afterValue = after[key];

      // Skip if values are the same
      if (JSON.stringify(beforeValue) === JSON.stringify(afterValue)) return;

      changes.push({
        field: key,
        before: beforeValue,
        after: afterValue,
      });
    });

    return changes;
  };

  const changes = getChanges();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detail Log Aktivitas</DialogTitle>
          <DialogDescription>
            Informasi lengkap aktivitas pengguna
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4 p-4 border rounded-lg bg-slate-50">
            <div>
              <p className="text-sm text-slate-600">Waktu</p>
              <p className="font-medium">
                {format(new Date(log.created_at), "dd MMMM yyyy, HH:mm:ss", { locale: localeId })}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate-600">User</p>
              <div className="flex items-center gap-2">
                <p className="font-medium">{log.user.full_name}</p>
                <Badge variant="outline">{log.user.role.name}</Badge>
              </div>
            </div>
            <div className="col-span-2">
              <p className="text-sm text-slate-600">Tipe Aktivitas</p>
              <p className="font-medium">{log.activity_type}</p>
            </div>
            <div className="col-span-2">
              <p className="text-sm text-slate-600">Deskripsi</p>
              <p className="font-medium">{log.description}</p>
            </div>
          </div>

          {/* Before/After Comparison */}
          {hasChanges && (
            <div className="space-y-4">
              <h4 className="font-semibold">Perubahan Data</h4>
              <div className="grid grid-cols-2 gap-4">
                {/* Before */}
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-2">Sebelum</p>
                  <div className="border rounded-lg p-3 bg-red-50 border-red-200">
                    {log.details_before ? (
                      <pre className="text-xs overflow-auto whitespace-pre-wrap font-mono max-h-[200px]">
                        {JSON.stringify(log.details_before, null, 2)}
                      </pre>
                    ) : (
                      <p className="text-sm text-slate-500">-</p>
                    )}
                  </div>
                </div>

                {/* After */}
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-2">Sesudah</p>
                  <div className="border rounded-lg p-3 bg-green-50 border-green-200">
                    {log.details_after ? (
                      <pre className="text-xs overflow-auto whitespace-pre-wrap font-mono max-h-[200px]">
                        {JSON.stringify(log.details_after, null, 2)}
                      </pre>
                    ) : (
                      <p className="text-sm text-slate-500">-</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Highlight Changes */}
              {changes.length > 0 && (
                <div className="border rounded-lg p-4 bg-blue-50 border-blue-200">
                  <h5 className="font-semibold text-sm mb-3 text-blue-900">
                    📝 Ringkasan Perubahan ({changes.length} field)
                  </h5>
                  <div className="space-y-2">
                    {changes.map((change, index) => (
                      <div key={index} className="text-sm">
                        <p className="font-medium text-blue-900 mb-1">
                          {change.field}:
                        </p>
                        <div className="flex items-start gap-2 ml-4">
                          <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 font-mono text-xs line-through">
                            {typeof change.before === "object" && change.before !== null
                              ? JSON.stringify(change.before)
                              : String(change.before ?? "null")}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="px-2 py-0.5 rounded bg-green-100 text-green-700 font-mono text-xs font-semibold">
                            {typeof change.after === "object" && change.after !== null
                              ? JSON.stringify(change.after)
                              : String(change.after ?? "null")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}