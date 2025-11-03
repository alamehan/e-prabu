"use client";

import { useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Eye } from "lucide-react";
import { formatCurrency } from "~/lib/utils";
import { AHSDetailModal } from "./ahs-detail-modal";
import { VolumeDetailModal } from "./volume-detail-modal";
import { api } from "~/trpc/react";

interface RABReadOnlyViewProps {
  project: any;
}

export function RABReadOnlyView({ project }: RABReadOnlyViewProps) {
  const [ahsModalPekerjaan, setAhsModalPekerjaan] = useState<any>(null);
  const [volumeModalItem, setVolumeModalItem] = useState<any>(null);
  
  // Fetch current settings (for DRAFT projects to use live PPN)
  const { data: settingsData } = api.settings.getAll.useQuery();

  // Group RAB items by category
  const rabByKategori = useMemo(() => {
    if (!project?.rab_items) return {};
    return project.rab_items.reduce((acc: any, item: any) => {
      const kategori = item.kategori_rab || "Lainnya";
      if (!acc[kategori]) acc[kategori] = [];
      acc[kategori].push(item);
      return acc;
    }, {});
  }, [project?.rab_items]);

  // Calculate totals
  const calculations = useMemo(() => {
    if (!project?.rab_items) return { subtotal: 0, ppn: 0, grandTotal: 0, ppnPercentage: 11 };
    
    const subtotal = project.rab_items.reduce((sum: number, item: any) => {
      const value = typeof item.jumlah_biaya === "object" 
        ? parseFloat(item.jumlah_biaya.toString()) 
        : Number(item.jumlah_biaya);
      return sum + value;
    }, 0);
    
    // For DRAFT projects: use current settings (live sync)
    // For non-DRAFT projects: use frozen ppn_percentage from project
    let ppnPercentage: number;
    if (project.status === "DRAFT") {
      ppnPercentage = settingsData?.ppn_percentage 
        ? parseFloat(settingsData.ppn_percentage) 
        : 11;
    } else {
      ppnPercentage = project.ppn_percentage
        ? (typeof project.ppn_percentage === "object"
          ? parseFloat(project.ppn_percentage.toString())
          : Number(project.ppn_percentage))
        : 11;
    }
    
    const ppn = subtotal * (ppnPercentage / 100);
    return { subtotal, ppn, grandTotal: subtotal + ppn, ppnPercentage };
  }, [project?.rab_items, project?.ppn_percentage, project?.status, settingsData?.ppn_percentage]);

  if (!project || !project.rab_items || project.rab_items.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p className="text-lg">Belum ada item RAB</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {Object.entries(rabByKategori).map(([kategori, items]: [string, any]) => (
          <div key={kategori} className="rounded-lg border bg-white overflow-hidden">
            <div className="bg-slate-50 px-4 py-3 border-b">
              <h4 className="font-semibold">📁 {kategori}</h4>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">No</TableHead>
                  <TableHead>Uraian Pekerjaan</TableHead>
                  <TableHead className="w-[120px]">Asal Data</TableHead>
                  <TableHead className="w-[100px]">Satuan</TableHead>
                  <TableHead className="w-[150px] text-right">Harga Satuan</TableHead>
                  <TableHead className="w-[120px] text-right">Volume</TableHead>
                  <TableHead className="w-[150px] text-right">Jumlah Harga</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item: any, index: number) => {
                  const hargaSatuan = typeof item.harga_satuan === "object" 
                    ? parseFloat(item.harga_satuan.toString()) 
                    : Number(item.harga_satuan);
                  const volume = typeof item.volume_total === "object" 
                    ? parseFloat(item.volume_total.toString()) 
                    : Number(item.volume_total || 0);
                  const jumlahBiaya = typeof item.jumlah_biaya === "object" 
                    ? parseFloat(item.jumlah_biaya.toString()) 
                    : Number(item.jumlah_biaya);
                  const hasAHS = item.pekerjaan?.calculation_type === "AHS";
                  // Frozen = from master data AND project is not DRAFT
                  const isFrozen = item.pekerjaan_id && project.status !== "DRAFT";
                  const isLive = item.pekerjaan_id && project.status === "DRAFT";

                  return (
                    <TableRow key={item.id}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{item.uraian_pekerjaan}</span>
                          {isFrozen && (
                            <span className="px-2 py-0.5 text-xs font-semibold rounded bg-gray-100 text-gray-700" title="Data frozen (snapshot)">
                              FROZEN
                            </span>
                          )}
                          {isLive && (
                            <span className="px-2 py-0.5 text-xs font-semibold rounded bg-green-100 text-green-700" title="Data mengikuti master (live sync)">
                              LIVE
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={item.pekerjaan_id ? "bg-blue-50 text-blue-700" : "bg-gray-50 text-gray-700"}
                        >
                          {item.pekerjaan_id ? "Master Data" : "Input Manual"}
                        </Badge>
                      </TableCell>
                      <TableCell>{item.satuan || "-"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span>{formatCurrency(hargaSatuan)}</span>
                          {hasAHS && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0"
                              onClick={() => setAhsModalPekerjaan(item.pekerjaan)}
                              title="Lihat detail AHS"
                            >
                              <Eye className="h-4 w-4 text-blue-600" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span>{volume.toFixed(2)}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0"
                            onClick={() => setVolumeModalItem(item)}
                            title="Lihat detail volume"
                          >
                            <Eye className="h-4 w-4 text-green-600" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(jumlahBiaya)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ))}

        {/* Totals */}
        <div className="rounded-lg border bg-white p-6">
          <div className="space-y-2">
            <div className="flex justify-between text-lg">
              <span className="font-medium">Subtotal:</span>
              <span className="font-bold">{formatCurrency(calculations.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="flex items-center gap-2">
                PPN ({calculations.ppnPercentage}%):
                {project.status !== "DRAFT" && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded bg-gray-100 text-gray-700" title="Nilai PPN di-freeze saat submit">
                    FROZEN
                  </span>
                )}
                {project.status === "DRAFT" && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded bg-green-100 text-green-700" title="Mengikuti setting PPN (live sync)">
                    LIVE
                  </span>
                )}
              </span>
              <span className="font-semibold">{formatCurrency(calculations.ppn)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between text-xl">
              <span className="font-bold">Grand Total:</span>
              <span className="font-bold text-green-600">{formatCurrency(calculations.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* AHS Detail Modal */}
      <AHSDetailModal
        isOpen={!!ahsModalPekerjaan}
        onClose={() => setAhsModalPekerjaan(null)}
        pekerjaan={ahsModalPekerjaan}
      />

      {/* Volume Detail Modal */}
      <VolumeDetailModal
        isOpen={!!volumeModalItem}
        onClose={() => setVolumeModalItem(null)}
        rabItem={volumeModalItem}
      />
    </>
  );
}
