"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "~/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { formatCurrency } from "~/lib/utils";
import { api } from "~/trpc/react";
import { Badge } from "~/components/ui/badge";

interface AHSDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  pekerjaan: any;
}

export function AHSDetailModal({ isOpen, onClose, pekerjaan }: AHSDetailModalProps) {
  const { data: settingsData } = api.settings.getAll.useQuery();
  
  if (!pekerjaan) return null;

  const ahsComponents = pekerjaan.ahs_components || [];

  // Group by resource type
  const groupedComponents = {
    UPAH: ahsComponents.filter((c: any) => c.resource?.type === "UPAH"),
    BAHAN: ahsComponents.filter((c: any) => c.resource?.type === "BAHAN"),
    ALAT: ahsComponents.filter((c: any) => c.resource?.type === "ALAT"),
  };

  // Calculate subtotals
  const harga = (comp: any) => {
    const coeff = typeof comp.coefficient === "object" 
      ? parseFloat(comp.coefficient.toString()) 
      : Number(comp.coefficient || 0);
    const price = typeof comp.resource?.price === "object"
      ? parseFloat(comp.resource.price.toString())
      : Number(comp.resource?.price || 0);
    return coeff * price;
  };

  const subtotalUpah = groupedComponents.UPAH.reduce((sum: number, comp: any) => sum + harga(comp), 0);
  const subtotalBahan = groupedComponents.BAHAN.reduce((sum: number, comp: any) => sum + harga(comp), 0);
  const subtotalAlat = groupedComponents.ALAT.reduce((sum: number, comp: any) => sum + harga(comp), 0);
  const subtotal = subtotalUpah + subtotalBahan + subtotalAlat;
  
  // Add Jasa Kontraktor
  const jasaPercentage = settingsData?.jasa_kontraktor_percentage 
    ? parseFloat(settingsData.jasa_kontraktor_percentage) 
    : 10;
  const jasaKontraktor = subtotal * (jasaPercentage / 100);
  const grandTotal = subtotal + jasaKontraktor;

  const renderComponentRows = (components: any[], startNo: number) => {
    return components.map((comp, idx) => {
      const coeff = typeof comp.coefficient === "object"
        ? parseFloat(comp.coefficient.toString())
        : Number(comp.coefficient || 0);
      const price = typeof comp.resource?.price === "object"
        ? parseFloat(comp.resource.price.toString())
        : Number(comp.resource?.price || 0);
      const total = coeff * price;

      return (
        <TableRow key={comp.id}>
          <TableCell className="text-center">{startNo + idx}</TableCell>
          <TableCell>
            <Badge variant="outline" className={
              comp.resource?.type === "UPAH" ? "bg-blue-50 text-blue-700" :
              comp.resource?.type === "BAHAN" ? "bg-green-50 text-green-700" :
              "bg-orange-50 text-orange-700"
            }>
              {comp.resource?.type}
            </Badge>
          </TableCell>
          <TableCell>{comp.resource?.name || "-"}</TableCell>
          <TableCell className="text-center">{comp.resource?.satuan?.symbol || "-"}</TableCell>
          <TableCell className="text-right font-mono">{coeff.toFixed(4)}</TableCell>
          <TableCell className="text-right">{formatCurrency(price)}</TableCell>
          <TableCell className="text-right font-semibold">{formatCurrency(total)}</TableCell>
        </TableRow>
      );
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">
            📊 Detail Analisa Harga Satuan (AHS)
          </DialogTitle>
          <div className="text-sm text-slate-600">
            Pekerjaan: <span className="font-semibold">{pekerjaan.name}</span>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {ahsComponents.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Tidak ada komponen AHS untuk pekerjaan ini
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="text-center w-[60px]">No</TableHead>
                    <TableHead className="w-[100px]">Jenis</TableHead>
                    <TableHead>Nama Resource</TableHead>
                    <TableHead className="text-center w-[80px]">Satuan</TableHead>
                    <TableHead className="text-right w-[100px]">Koefisien</TableHead>
                    <TableHead className="text-right w-[130px]">Harga Satuan</TableHead>
                    <TableHead className="text-right w-[130px]">Jumlah</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* UPAH Section */}
                  {groupedComponents.UPAH.length > 0 && (
                    <>
                      {renderComponentRows(groupedComponents.UPAH, 1)}
                      <TableRow className="bg-blue-50">
                        <TableCell colSpan={6} className="text-right font-semibold">
                          Subtotal Upah:
                        </TableCell>
                        <TableCell className="text-right font-bold text-blue-700">
                          {formatCurrency(subtotalUpah)}
                        </TableCell>
                      </TableRow>
                    </>
                  )}

                  {/* BAHAN Section */}
                  {groupedComponents.BAHAN.length > 0 && (
                    <>
                      {renderComponentRows(
                        groupedComponents.BAHAN,
                        groupedComponents.UPAH.length + 1
                      )}
                      <TableRow className="bg-green-50">
                        <TableCell colSpan={6} className="text-right font-semibold">
                          Subtotal Bahan:
                        </TableCell>
                        <TableCell className="text-right font-bold text-green-700">
                          {formatCurrency(subtotalBahan)}
                        </TableCell>
                      </TableRow>
                    </>
                  )}

                  {/* ALAT Section */}
                  {groupedComponents.ALAT.length > 0 && (
                    <>
                      {renderComponentRows(
                        groupedComponents.ALAT,
                        groupedComponents.UPAH.length + groupedComponents.BAHAN.length + 1
                      )}
                      <TableRow className="bg-orange-50">
                        <TableCell colSpan={6} className="text-right font-semibold">
                          Subtotal Alat:
                        </TableCell>
                        <TableCell className="text-right font-bold text-orange-700">
                          {formatCurrency(subtotalAlat)}
                        </TableCell>
                      </TableRow>
                    </>
                  )}

                  {/* Subtotal */}
                  <TableRow className="bg-slate-100 border-t-2 border-slate-300">
                    <TableCell colSpan={6} className="text-right font-bold">
                      SUBTOTAL:
                    </TableCell>
                    <TableCell className="text-right font-bold text-slate-700">
                      {formatCurrency(subtotal)}
                    </TableCell>
                  </TableRow>

                  {/* Jasa Kontraktor */}
                  <TableRow className="bg-purple-50">
                    <TableCell colSpan={6} className="text-right font-semibold">
                      Jasa Kontraktor ({jasaPercentage}%):
                    </TableCell>
                    <TableCell className="text-right font-semibold text-purple-700">
                      {formatCurrency(jasaKontraktor)}
                    </TableCell>
                  </TableRow>

                  {/* Grand Total */}
                  <TableRow className="bg-green-100 border-t-2 border-green-300">
                    <TableCell colSpan={6} className="text-right font-bold text-lg">
                      TOTAL HARGA SATUAN:
                    </TableCell>
                    <TableCell className="text-right font-bold text-lg text-green-600">
                      {formatCurrency(grandTotal)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>

              <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded text-sm">
                <p className="text-blue-900">
                  <strong>Catatan:</strong> Total harga satuan (subtotal + jasa kontraktor {jasaPercentage}%) adalah{" "}
                  <span className="font-bold">{formatCurrency(grandTotal)}</span>.
                  {Math.abs(grandTotal - Number(pekerjaan.unit_price || 0)) < 0.01 ? (
                    <span className="text-green-700"> ✓ Sesuai dengan harga master pekerjaan.</span>
                  ) : (
                    <span className="text-amber-700"> ⚠ Berbeda dengan harga master pekerjaan ({formatCurrency(Number(pekerjaan.unit_price || 0))}).</span>
                  )}
                </p>
                <p className="text-purple-700 mt-2">
                  <strong>Detail:</strong> Subtotal ({formatCurrency(subtotal)}) + Jasa Kontraktor {jasaPercentage}% ({formatCurrency(jasaKontraktor)}) = {formatCurrency(grandTotal)}
                </p>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
