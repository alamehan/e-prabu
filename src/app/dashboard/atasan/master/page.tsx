"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Database, Package, Users, Layers, Building2, FileText } from "lucide-react";

const masterDataModules = [
  {
    title: "Master Satuan",
    description: "Kelola satuan untuk perhitungan RAB (meter, kilogram, dll)",
    icon: Database,
    href: "/dashboard/atasan/master/satuan",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
  },
  {
    title: "Master Sumber",
    description: "Kelola sumber data dan referensi perhitungan",
    icon: FileText,
    href: "/dashboard/atasan/master/sumber",
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
  {
    title: "Master Resource",
    description: "Kelola upah, bahan, dan alat untuk perhitungan AHS",
    icon: Package,
    href: "/dashboard/atasan/master/resource",
    color: "text-purple-600",
    bgColor: "bg-purple-50",
  },
  {
    title: "Master Kategori Pekerjaan",
    description: "Kelola kategori untuk mengelompokkan pekerjaan",
    icon: Layers,
    href: "/dashboard/atasan/master/kategori-pekerjaan",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
  },
  {
    title: "Master Pekerjaan",
    description: "Kelola master pekerjaan dengan perhitungan AHS atau manual",
    icon: Building2,
    href: "/dashboard/atasan/master/pekerjaan",
    color: "text-red-600",
    bgColor: "bg-red-50",
  },
  {
    title: "Organisasi",
    description: "Kelola user dan role/peran untuk akses sistem",
    icon: Users,
    href: "/dashboard/atasan/master/organisasi",
    color: "text-cyan-600",
    bgColor: "bg-cyan-50",
  },
];

export default function MasterDataIndexPage() {
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Master Data</h1>
        <p className="text-slate-600 mt-1">
          Kelola data master untuk sistem perhitungan RAB
        </p>
      </div>

      {/* Module Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {masterDataModules.map((module) => {
          const Icon = module.icon;
          return (
            <Link key={module.href} href={module.href}>
              <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-slate-300">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg ${module.bgColor}`}>
                      <Icon className={`h-6 w-6 ${module.color}`} />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg">{module.title}</CardTitle>
                      <CardDescription className="mt-2 text-sm">
                        {module.description}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center text-sm text-slate-600">
                    <span>Lihat & Kelola</span>
                    <svg
                      className="ml-2 h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Info Section */}
      <Card className="bg-slate-50 border-slate-200">
        <CardHeader>
          <CardTitle className="text-base">📌 Informasi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-700">
          <p>
            <strong>Master Data</strong> adalah data referensi yang digunakan di seluruh sistem.
          </p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li><strong>Satuan:</strong> Unit pengukuran (m, m², m³, kg, dll)</li>
            <li><strong>Sumber:</strong> Referensi harga dan dokumen pendukung</li>
            <li><strong>Resource:</strong> Data upah, bahan, dan alat (dengan tabs untuk memisahkan)</li>
            <li><strong>Kategori Pekerjaan:</strong> Pengelompokan jenis pekerjaan</li>
            <li><strong>Pekerjaan:</strong> Item pekerjaan dengan perhitungan AHS atau manual</li>
            <li><strong>Organisasi:</strong> User dan role/peran untuk mengatur akses sistem</li>
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            💡 Perubahan pada master data akan mempengaruhi RAB yang sedang dalam status DRAFT.
            RAB yang sudah SUBMITTED atau APPROVED akan tetap menggunakan data snapshot saat dibuat.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
