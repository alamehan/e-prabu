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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { Checkbox } from "~/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Plus, Pencil, Trash2, Search, ArrowLeft, Eye, EyeOff, Shield, Users as UsersIcon } from "lucide-react";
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
import { useSession } from "next-auth/react";

type TabType = "USER" | "ROLE";

type User = {
  id: string;
  full_name: string;
  email: string;
  profile_picture_url: string | null;
  status: "ACTIVE" | "INACTIVE";
  role_id: string;
  role: {
    id: string;
    name: string;
    description: string | null;
    permissions: string[];
  };
  created_at: Date;
  updated_at: Date;
};

type UserFormData = {
  full_name: string;
  email: string;
  password: string;
  profile_picture_url: string;
  status: "ACTIVE" | "INACTIVE";
  role_id: string;
};

type Role = {
  id: string;
  name: string;
  description: string | null;
  permissions: string[];
  _count?: {
    users: number;
  };
  created_at: Date;
  updated_at: Date;
};

type RoleFormData = {
  name: string;
  description: string;
  permissions: string[];
};

const PERMISSION_CATEGORIES = {
  users: {
    label: "Users",
    permissions: [
      { id: "users.create", label: "Create User" },
      { id: "users.read", label: "Read User" },
      { id: "users.update", label: "Update User" },
      { id: "users.delete", label: "Delete User" },
    ],
  },
  projects: {
    label: "Projects",
    permissions: [
      { id: "projects.create", label: "Create Project" },
      { id: "projects.read", label: "Read Project" },
      { id: "projects.update", label: "Update Project" },
      { id: "projects.delete", label: "Delete Project" },
      { id: "projects.approve", label: "Approve Project" },
      { id: "projects.reject", label: "Reject Project" },
    ],
  },
  masterData: {
    label: "Master Data",
    permissions: [
      { id: "master.create", label: "Create Master Data" },
      { id: "master.read", label: "Read Master Data" },
      { id: "master.update", label: "Update Master Data" },
      { id: "master.delete", label: "Delete Master Data" },
    ],
  },
  settings: {
    label: "Settings",
    permissions: [
      { id: "settings.read", label: "Read Settings" },
      { id: "settings.update", label: "Update Settings" },
    ],
  },
  logs: {
    label: "Activity Logs",
    permissions: [
      { id: "logs.read", label: "Read Logs" },
    ],
  },
};

export default function OrganisasiPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<TabType>("USER");
  
  // USER STATE
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [showUserDeleteDialog, setShowUserDeleteDialog] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userSorting, setUserSorting] = useState<SortingState>([]);
  const [showPassword, setShowPassword] = useState(false);
  const [userFormData, setUserFormData] = useState<UserFormData>({
    full_name: "",
    email: "",
    password: "",
    profile_picture_url: "",
    status: "ACTIVE",
    role_id: "",
  });

  // ROLE STATE
  const [showRoleDialog, setShowRoleDialog] = useState(false);
  const [showRoleDeleteDialog, setShowRoleDeleteDialog] = useState(false);
  const [showViewPermissionsDialog, setShowViewPermissionsDialog] = useState(false);
  const [viewingRole, setViewingRole] = useState<Role | null>(null);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [deletingRoleId, setDeletingRoleId] = useState<string | null>(null);
  const [roleSearchQuery, setRoleSearchQuery] = useState("");
  const [roleSorting, setRoleSorting] = useState<SortingState>([]);
  const [roleFormData, setRoleFormData] = useState<RoleFormData>({
    name: "",
    description: "",
    permissions: [],
  });

  // QUERIES
  const { data: userList = [], refetch: refetchUsers } = api.user.getAll.useQuery();
  const { data: roles = [], refetch: refetchRoles } = api.user.getAllRoles.useQuery();

  // USER MUTATIONS
  const createUserMutation = api.user.create.useMutation({
    onSuccess: () => {
      toast.success("User berhasil ditambahkan");
      setShowUserDialog(false);
      resetUserForm();
      refetchUsers();
    },
    onError: (error) => {
      toast.error("Gagal menambahkan user", { description: error.message });
    },
  });

  const updateUserMutation = api.user.update.useMutation({
    onSuccess: () => {
      toast.success("User berhasil diperbarui");
      setShowUserDialog(false);
      resetUserForm();
      refetchUsers();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui user", { description: error.message });
    },
  });

  const deleteUserMutation = api.user.delete.useMutation({
    onSuccess: () => {
      toast.success("User berhasil dihapus");
      setShowUserDeleteDialog(false);
      setDeletingUserId(null);
      refetchUsers();
    },
    onError: (error) => {
      toast.error("Gagal menghapus user", { description: error.message });
    },
  });

  // ROLE MUTATIONS
  const createRoleMutation = api.user.createRole.useMutation({
    onSuccess: () => {
      toast.success("Role berhasil ditambahkan");
      setShowRoleDialog(false);
      resetRoleForm();
      refetchRoles();
    },
    onError: (error) => {
      toast.error("Gagal menambahkan role", { description: error.message });
    },
  });

  const updateRoleMutation = api.user.updateRole.useMutation({
    onSuccess: () => {
      toast.success("Role berhasil diperbarui");
      setShowRoleDialog(false);
      resetRoleForm();
      refetchRoles();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui role", { description: error.message });
    },
  });

  const deleteRoleMutation = api.user.deleteRole.useMutation({
    onSuccess: () => {
      toast.success("Role berhasil dihapus");
      setShowRoleDeleteDialog(false);
      setDeletingRoleId(null);
      refetchRoles();
    },
    onError: (error) => {
      toast.error("Gagal menghapus role", { description: error.message });
    },
  });

  // USER HANDLERS
  const resetUserForm = () => {
    setUserFormData({
      full_name: "",
      email: "",
      password: "",
      profile_picture_url: "",
      status: "ACTIVE",
      role_id: "",
    });
    setEditingUserId(null);
    setShowPassword(false);
  };

  const handleOpenUserDialog = (user?: User) => {
    if (user) {
      setEditingUserId(user.id);
      setUserFormData({
        full_name: user.full_name,
        email: user.email,
        password: "",
        profile_picture_url: user.profile_picture_url || "",
        status: user.status,
        role_id: user.role_id,
      });
    } else {
      resetUserForm();
    }
    setShowUserDialog(true);
  };

  const handleSubmitUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userFormData.full_name.trim() || !userFormData.email.trim() || !userFormData.role_id) {
      toast.error("Nama, email, dan role wajib diisi");
      return;
    }
    if (!editingUserId && (!userFormData.password.trim() || userFormData.password.length < 8)) {
      toast.error("Password minimal 8 karakter");
      return;
    }

    if (editingUserId) {
      updateUserMutation.mutate({
        id: editingUserId,
        full_name: userFormData.full_name,
        email: userFormData.email,
        profile_picture_url: userFormData.profile_picture_url || null,
        status: userFormData.status,
        role_id: userFormData.role_id,
      });
    } else {
      createUserMutation.mutate({
        full_name: userFormData.full_name,
        email: userFormData.email,
        password: userFormData.password,
        profile_picture_url: userFormData.profile_picture_url || null,
        status: userFormData.status,
        role_id: userFormData.role_id,
      });
    }
  };

  const handleDeleteUser = () => {
    if (deletingUserId) {
      deleteUserMutation.mutate({ id: deletingUserId });
    }
  };

  // ROLE HANDLERS
  const resetRoleForm = () => {
    setRoleFormData({
      name: "",
      description: "",
      permissions: [],
    });
    setEditingRoleId(null);
  };

  const handleOpenRoleDialog = (role?: Role) => {
    if (role) {
      setEditingRoleId(role.id);
      setRoleFormData({
        name: role.name,
        description: role.description || "",
        permissions: role.permissions,
      });
    } else {
      resetRoleForm();
    }
    setShowRoleDialog(true);
  };

  const handleSubmitRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleFormData.name.trim()) {
      toast.error("Nama role wajib diisi");
      return;
    }

    if (editingRoleId) {
      updateRoleMutation.mutate({
        id: editingRoleId,
        name: roleFormData.name,
        description: roleFormData.description || null,
        permissions: roleFormData.permissions,
      });
    } else {
      createRoleMutation.mutate({
        name: roleFormData.name,
        description: roleFormData.description || null,
        permissions: roleFormData.permissions,
      });
    }
  };

  const handleDeleteRole = () => {
    if (deletingRoleId) {
      deleteRoleMutation.mutate({ id: deletingRoleId });
    }
  };

  const handlePermissionToggle = (permissionId: string) => {
    setRoleFormData((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter((p) => p !== permissionId)
        : [...prev.permissions, permissionId],
    }));
  };

  const handleCategoryToggle = (category: keyof typeof PERMISSION_CATEGORIES) => {
    const categoryPermissions = PERMISSION_CATEGORIES[category].permissions.map((p) => p.id);
    const allSelected = categoryPermissions.every((p) => roleFormData.permissions.includes(p));

    if (allSelected) {
      setRoleFormData((prev) => ({
        ...prev,
        permissions: prev.permissions.filter((p) => !categoryPermissions.includes(p)),
      }));
    } else {
      setRoleFormData((prev) => ({
        ...prev,
        permissions: [...new Set([...prev.permissions, ...categoryPermissions])],
      }));
    }
  };

  const isBuiltInRole = (roleName: string) => roleName === "Atasan" || roleName === "Staf";

  // USER TABLE COLUMNS
  const userColumns: ColumnDef<User>[] = [
    { accessorKey: "no", header: "No", cell: ({ row }) => row.index + 1, enableSorting: false },
    {
      accessorKey: "full_name",
      header: "Nama",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {row.original.profile_picture_url ? (
            <img src={row.original.profile_picture_url} alt={row.original.full_name} className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-semibold text-sm">
              {row.original.full_name.charAt(0).toUpperCase()}
            </div>
          )}
          <span>{row.original.full_name}</span>
        </div>
      ),
    },
    { accessorKey: "email", header: "Email" },
    {
      accessorKey: "role.name",
      header: "Role",
      cell: ({ row }) => <span className="px-2 py-1 text-xs font-semibold rounded bg-blue-100 text-blue-700">{row.original.role.name}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span className={`px-2 py-1 text-xs font-semibold rounded ${row.original.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
          {row.original.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      cell: ({ row }) => {
        const isSelf = session?.user?.id === row.original.id;
        return (
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => handleOpenUserDialog(row.original)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setDeletingUserId(row.original.id); setShowUserDeleteDialog(true); }} disabled={isSelf} title={isSelf ? "Tidak dapat menghapus akun sendiri" : "Hapus user"}>
              <Trash2 className={`h-4 w-4 ${isSelf ? "text-gray-400" : "text-red-600"}`} />
            </Button>
          </div>
        );
      },
      enableSorting: false,
    },
  ];

  // ROLE TABLE COLUMNS
  const roleColumns: ColumnDef<Role>[] = [
    { accessorKey: "no", header: "No", cell: ({ row }) => row.index + 1, enableSorting: false },
    {
      accessorKey: "name",
      header: "Nama Role",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-blue-600" />
          <span className="font-semibold">{row.original.name}</span>
          {isBuiltInRole(row.original.name) && <span className="px-2 py-0.5 text-xs font-semibold rounded bg-amber-100 text-amber-700">Built-in</span>}
        </div>
      ),
    },
    { accessorKey: "description", header: "Deskripsi", cell: ({ row }) => row.original.description || "-" },
    { 
      accessorKey: "permissions", 
      header: "Permissions", 
      cell: ({ row }) => (
        <button 
          onClick={() => { setViewingRole(row.original); setShowViewPermissionsDialog(true); }}
          className="text-sm text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
        >
          {row.original.permissions.length} permissions
        </button>
      )
    },
    {
      accessorKey: "_count.users",
      header: "Users",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <UsersIcon className="h-4 w-4 text-slate-500" />
          <span>{row.original._count?.users || 0}</span>
        </div>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      cell: ({ row }) => {
        const isBuiltIn = isBuiltInRole(row.original.name);
        return (
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => handleOpenRoleDialog(row.original)} disabled={isBuiltIn} title={isBuiltIn ? "Role bawaan tidak dapat diubah" : "Edit role"}>
              <Pencil className={`h-4 w-4 ${isBuiltIn ? "text-gray-400" : ""}`} />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setDeletingRoleId(row.original.id); setShowRoleDeleteDialog(true); }} disabled={isBuiltIn} title={isBuiltIn ? "Role bawaan tidak dapat dihapus" : "Hapus role"}>
              <Trash2 className={`h-4 w-4 ${isBuiltIn ? "text-gray-400" : "text-red-600"}`} />
            </Button>
          </div>
        );
      },
      enableSorting: false,
    },
  ];

  // Filtered data and tables
  const filteredUsers = useMemo(() => {
    if (!userSearchQuery) return userList;
    return userList.filter((user) => user.full_name.toLowerCase().includes(userSearchQuery.toLowerCase()) || user.email.toLowerCase().includes(userSearchQuery.toLowerCase()) || user.role.name.toLowerCase().includes(userSearchQuery.toLowerCase()));
  }, [userList, userSearchQuery]);

  const filteredRoles = useMemo(() => {
    if (!roleSearchQuery) return roles;
    return roles.filter((role) => role.name.toLowerCase().includes(roleSearchQuery.toLowerCase()) || role.description?.toLowerCase().includes(roleSearchQuery.toLowerCase()));
  }, [roles, roleSearchQuery]);

  const userTable = useReactTable({ data: filteredUsers, columns: userColumns, state: { sorting: userSorting }, onSortingChange: setUserSorting, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel() });
  const roleTable = useReactTable({ data: filteredRoles, columns: roleColumns, state: { sorting: roleSorting }, onSortingChange: setRoleSorting, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel() });

  const deletingUser = userList.find((u) => u.id === deletingUserId);
  const deletingRole = roles.find((r) => r.id === deletingRoleId);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => router.push("/dashboard/atasan/master")} title="Kembali ke Master Data">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Organisasi</h1>
            <p className="text-slate-600 mt-1">Kelola user dan role/peran untuk akses sistem</p>
          </div>
        </div>
        <Button onClick={() => activeTab === "USER" ? handleOpenUserDialog() : handleOpenRoleDialog()}>
          <Plus className="mr-2 h-4 w-4" />
          {activeTab === "USER" ? "Tambah User" : "Tambah Role"}
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => { setActiveTab(value as TabType); setUserSearchQuery(""); setRoleSearchQuery(""); setUserSorting([]); setRoleSorting([]); }}>
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="USER">User</TabsTrigger>
          <TabsTrigger value="ROLE">Role</TabsTrigger>
        </TabsList>

        {/* USER TAB */}
        <TabsContent value="USER" className="space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
            <Input placeholder="Cari user berdasarkan nama, email, atau role..." value={userSearchQuery} onChange={(e) => setUserSearchQuery(e.target.value)} className="pl-10" />
          </div>

          <div className="rounded-lg border bg-white">
            <Table>
              <TableHeader>
                {userTable.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {userTable.getRowModel().rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={userColumns.length} className="text-center text-slate-500 py-8">
                      {userSearchQuery ? "Tidak ada user yang sesuai dengan pencarian" : "Belum ada data user"}
                    </TableCell>
                  </TableRow>
                ) : (
                  userTable.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* ROLE TAB */}
        <TabsContent value="ROLE" className="space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
            <Input placeholder="Cari role berdasarkan nama atau deskripsi..." value={roleSearchQuery} onChange={(e) => setRoleSearchQuery(e.target.value)} className="pl-10" />
          </div>

          <div className="rounded-lg border bg-white">
            <Table>
              <TableHeader>
                {roleTable.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {roleTable.getRowModel().rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={roleColumns.length} className="text-center text-slate-500 py-8">
                      {roleSearchQuery ? "Tidak ada role yang sesuai dengan pencarian" : "Belum ada data role"}
                    </TableCell>
                  </TableRow>
                ) : (
                  roleTable.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* USER DIALOG */}
      <Dialog open={showUserDialog} onOpenChange={(open) => { if (!open) { setShowUserDialog(false); resetUserForm(); } }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSubmitUser}>
            <DialogHeader>
              <DialogTitle>{editingUserId ? "Edit User" : "Tambah User"}</DialogTitle>
              <DialogDescription>{editingUserId ? "Perbarui informasi user. Password tidak dapat diubah di sini." : "Isi form di bawah untuk menambahkan user baru."}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="full_name">Nama Lengkap *</Label>
                <Input id="full_name" value={userFormData.full_name} onChange={(e) => setUserFormData({ ...userFormData, full_name: e.target.value })} placeholder="Contoh: John Doe" />
              </div>
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input id="email" type="email" value={userFormData.email} onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })} placeholder="user@example.com" />
              </div>
              {!editingUserId && (
                <div>
                  <Label htmlFor="password">Password *</Label>
                  <div className="relative">
                    <Input id="password" type={showPassword ? "text" : "password"} value={userFormData.password} onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })} placeholder="Minimal 8 karakter" />
                    <Button type="button" variant="ghost" size="sm" className="absolute right-0 top-0 h-full px-3" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Minimal 8 karakter</p>
                </div>
              )}
              <div>
                <Label htmlFor="role_id">Role *</Label>
                <Select value={userFormData.role_id} onValueChange={(value) => setUserFormData({ ...userFormData, role_id: value })}>
                  <SelectTrigger><SelectValue placeholder="Pilih role" /></SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (<SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="profile_picture_url">URL Foto Profil</Label>
                <Input id="profile_picture_url" value={userFormData.profile_picture_url} onChange={(e) => setUserFormData({ ...userFormData, profile_picture_url: e.target.value })} placeholder="https://example.com/photo.jpg (opsional)" />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="status">Status</Label>
                <div className="flex items-center gap-2">
                  <span className={`text-sm ${userFormData.status === "INACTIVE" ? "font-semibold" : ""}`}>Nonaktif</span>
                  <Switch id="status" checked={userFormData.status === "ACTIVE"} onCheckedChange={(checked) => setUserFormData({ ...userFormData, status: checked ? "ACTIVE" : "INACTIVE" })} />
                  <span className={`text-sm ${userFormData.status === "ACTIVE" ? "font-semibold" : ""}`}>Aktif</span>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowUserDialog(false)}>Batal</Button>
              <Button type="submit" disabled={createUserMutation.isPending || updateUserMutation.isPending}>
                {createUserMutation.isPending || updateUserMutation.isPending ? "Menyimpan..." : editingUserId ? "Perbarui" : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* USER DELETE DIALOG */}
      <AlertDialog open={showUserDeleteDialog} onOpenChange={setShowUserDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus User</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus user <strong>{deletingUser?.full_name}</strong> ({deletingUser?.email})?<br /><br />Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingUserId(null)}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} disabled={deleteUserMutation.isPending} className="bg-red-600 hover:bg-red-700">
              {deleteUserMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ROLE DIALOG */}
      <Dialog open={showRoleDialog} onOpenChange={(open) => { if (!open) { setShowRoleDialog(false); resetRoleForm(); } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSubmitRole}>
            <DialogHeader>
              <DialogTitle>{editingRoleId ? "Edit Role" : "Tambah Role"}</DialogTitle>
              <DialogDescription>{editingRoleId ? "Perbarui informasi role dan permissions." : "Isi form di bawah untuk menambahkan role baru."}</DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Nama Role *</Label>
                  <Input id="name" value={roleFormData.name} onChange={(e) => setRoleFormData({ ...roleFormData, name: e.target.value })} placeholder="Contoh: Manager, Supervisor" />
                </div>
                <div>
                  <Label htmlFor="description">Deskripsi</Label>
                  <Textarea id="description" value={roleFormData.description} onChange={(e) => setRoleFormData({ ...roleFormData, description: e.target.value })} placeholder="Deskripsi singkat tentang role ini (opsional)" rows={3} />
                </div>
              </div>
              <div className="space-y-4">
                <div className="border-t pt-4">
                  <Label className="text-base font-semibold">Permissions</Label>
                  <p className="text-sm text-slate-600 mt-1">Pilih permissions yang dapat diakses oleh role ini</p>
                </div>
                {Object.entries(PERMISSION_CATEGORIES).map(([categoryKey, category]) => {
                  const categoryPermissions = category.permissions.map((p) => p.id);
                  const allSelected = categoryPermissions.every((p) => roleFormData.permissions.includes(p));
                  const someSelected = categoryPermissions.some((p) => roleFormData.permissions.includes(p));
                  return (
                    <div key={categoryKey} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <Checkbox checked={allSelected} onCheckedChange={() => handleCategoryToggle(categoryKey as keyof typeof PERMISSION_CATEGORIES)} className={someSelected && !allSelected ? "data-[state=checked]:bg-slate-400" : ""} />
                        <Label className="text-base font-semibold cursor-pointer" onClick={() => handleCategoryToggle(categoryKey as keyof typeof PERMISSION_CATEGORIES)}>{category.label}</Label>
                        <span className="text-xs text-slate-500">({categoryPermissions.filter((p) => roleFormData.permissions.includes(p)).length}/{categoryPermissions.length})</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 ml-6">
                        {category.permissions.map((permission) => (
                          <div key={permission.id} className="flex items-center gap-2">
                            <Checkbox checked={roleFormData.permissions.includes(permission.id)} onCheckedChange={() => handlePermissionToggle(permission.id)} id={permission.id} />
                            <Label htmlFor={permission.id} className="text-sm cursor-pointer font-normal">{permission.label}</Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="bg-slate-50 rounded-lg p-3 text-sm">
                <span className="font-semibold">Total Permissions: </span>
                <span className="text-blue-600">{roleFormData.permissions.length}</span>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowRoleDialog(false)}>Batal</Button>
              <Button type="submit" disabled={createRoleMutation.isPending || updateRoleMutation.isPending}>
                {createRoleMutation.isPending || updateRoleMutation.isPending ? "Menyimpan..." : editingRoleId ? "Perbarui" : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ROLE DELETE DIALOG */}
      <AlertDialog open={showRoleDeleteDialog} onOpenChange={setShowRoleDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Role</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus role <strong>{deletingRole?.name}</strong>?<br /><br />
              {deletingRole?._count?.users && deletingRole._count.users > 0 ? (
                <span className="text-red-600 font-semibold">⚠️ Role ini digunakan oleh {deletingRole._count.users} user dan tidak dapat dihapus.</span>
              ) : (
                "Tindakan ini tidak dapat dibatalkan."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingRoleId(null)}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteRole} disabled={deleteRoleMutation.isPending || (deletingRole?._count?.users ?? 0) > 0} className="bg-red-600 hover:bg-red-700">
              {deleteRoleMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* VIEW PERMISSIONS DIALOG (READ-ONLY) */}
      <Dialog open={showViewPermissionsDialog} onOpenChange={setShowViewPermissionsDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-600" />
              Permissions - {viewingRole?.name}
            </DialogTitle>
            <DialogDescription>
              Daftar permissions yang dimiliki oleh role ini (read-only)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {Object.entries(PERMISSION_CATEGORIES).map(([categoryKey, category]) => {
              const categoryPermissions = category.permissions.map((p) => p.id);
              const selectedPermissions = categoryPermissions.filter((p) => viewingRole?.permissions.includes(p));
              const allSelected = selectedPermissions.length === categoryPermissions.length;
              const someSelected = selectedPermissions.length > 0;
              
              return (
                <div key={categoryKey} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Checkbox checked={allSelected} disabled className={someSelected && !allSelected ? "data-[state=checked]:bg-slate-400" : ""} />
                    <Label className="text-base font-semibold">{category.label}</Label>
                    <span className="text-xs text-slate-500">({selectedPermissions.length}/{categoryPermissions.length})</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 ml-6">
                    {category.permissions.map((permission) => (
                      <div key={permission.id} className="flex items-center gap-2">
                        <Checkbox checked={viewingRole?.permissions.includes(permission.id)} disabled id={`view-${permission.id}`} />
                        <Label htmlFor={`view-${permission.id}`} className="text-sm font-normal">{permission.label}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            <div className="bg-slate-50 rounded-lg p-3 text-sm">
              <span className="font-semibold">Total Permissions: </span>
              <span className="text-blue-600">{viewingRole?.permissions.length || 0}</span>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setShowViewPermissionsDialog(false)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
