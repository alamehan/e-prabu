import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
export default function AtasanDashboardPage() {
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
            <h3 className="text-lg font-semibold">Daftar Proyek</h3>
            <p className="text-sm text-slate-500 mt-1">
              Implementasi di Phase 6 - Feature 2
            </p>
          </div>
        </TabsContent>
        <TabsContent value="ringkasan" className="space-y-4">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-lg border bg-white p-6">
              <h3 className="text-sm font-medium text-slate-600">Total Proyek</h3>
              <p className="mt-2 text-3xl font-bold">0</p>
            </div>
            <div className="rounded-lg border bg-white p-6">
              <h3 className="text-sm font-medium text-slate-600">Menunggu Approval</h3>
              <p className="mt-2 text-3xl font-bold text-amber-600">0</p>
            </div>
            <div className="rounded-lg border bg-white p-6">
              <h3 className="text-sm font-medium text-slate-600">Total RAB</h3>
              <p className="mt-2 text-3xl font-bold text-green-600">Rp 0</p>
            </div>
          </div>
          <p className="text-sm text-slate-500 text-center">
            Data real akan diimplementasikan di Phase 6 - Feature 3
          </p>
        </TabsContent>
        <TabsContent value="logs" className="space-y-4">
          <div className="rounded-lg border bg-white p-6">
            <h3 className="text-lg font-semibold">Log Aktifitas Sistem</h3>
            <p className="text-sm text-slate-500 mt-1">
              Implementasi di Phase 6 - Feature 4
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}