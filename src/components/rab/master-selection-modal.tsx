"use client";

import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Checkbox } from "~/components/ui/checkbox";
import { Badge } from "~/components/ui/badge";
import { Search, FileText, Eye } from "lucide-react";
import { formatCurrency } from "~/lib/utils";
import { AHSDetailModal } from "./ahs-detail-modal";

interface MasterSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  masterPekerjaan: any[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onSelectAll: (checked: boolean) => void;
  onConfirm: () => void;
  categoryName?: string;
}

export function MasterSelectionModal({
  isOpen,
  onClose,
  masterPekerjaan,
  selectedIds,
  onToggleSelect,
  onSelectAll,
  onConfirm,
  categoryName,
}: MasterSelectionModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [ahsModalPekerjaan, setAhsModalPekerjaan] = useState<any>(null);

  // Filter pekerjaan berdasarkan search
  const filteredPekerjaan = useMemo(() => {
    if (!searchQuery.trim()) return masterPekerjaan;

    const query = searchQuery.toLowerCase();
    return masterPekerjaan.filter((p) =>
      p.name?.toLowerCase().includes(query) ||
      p.kategori?.name?.toLowerCase().includes(query) ||
      p.satuan?.name?.toLowerCase().includes(query)
    );
  }, [masterPekerjaan, searchQuery]);

  const allSelected = filteredPekerjaan.length > 0 && 
    filteredPekerjaan.every((p) => selectedIds.has(p.id));

  const handleConfirm = () => {
    onConfirm();
    setSearchQuery(""); // Reset search on confirm
  };

  const handleClose = () => {
    onClose();
    setSearchQuery(""); // Reset search on close
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              Pilih dari Master Data
              {categoryName && (
                <span className="text-sm font-normal text-slate-600 ml-2">
                  - Kategori: {categoryName}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Cari berdasarkan nama, kategori, atau satuan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Table */}
          <div className="flex-1 overflow-auto border rounded-lg">
            {filteredPekerjaan.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                <FileText className="h-12 w-12 mb-4 text-slate-300" />
                <p className="text-lg font-medium">
                  {searchQuery ? "Tidak ada hasil" : "Tidak ada data master pekerjaan"}
                </p>
                {searchQuery && (
                  <p className="text-sm mt-1">Coba kata kunci pencarian yang berbeda</p>
                )}
              </div>
            ) : (
              <Table>
                <TableHeader className="sticky top-0 bg-white z-10 shadow-sm">
                  <TableRow>
                    <TableHead className="w-[50px]">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={(checked) => onSelectAll(!!checked)}
                      />
                    </TableHead>
                    <TableHead>Nama Pekerjaan</TableHead>
                    <TableHead className="w-[180px]">Kategori</TableHead>
                    <TableHead className="w-[100px] text-center">Satuan</TableHead>
                    <TableHead className="w-[150px] text-right">Harga Satuan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPekerjaan.map((pekerjaan) => {
                    const harga = typeof pekerjaan.unit_price === "object"
                      ? parseFloat(pekerjaan.unit_price.toString())
                      : Number(pekerjaan.unit_price || 0);
                    const hasAHS = pekerjaan.calculation_type === "AHS";

                    return (
                      <TableRow key={pekerjaan.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.has(pekerjaan.id)}
                            onCheckedChange={() => onToggleSelect(pekerjaan.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">
                          {pekerjaan.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-blue-50 text-blue-700">
                            {pekerjaan.kategori?.name || "Lainnya"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {pekerjaan.satuan?.symbol || pekerjaan.satuan?.name || "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <span className="font-semibold">{formatCurrency(harga)}</span>
                            {hasAHS && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0"
                                onClick={() => setAhsModalPekerjaan(pekerjaan)}
                                title="Lihat detail AHS"
                              >
                                <Eye className="h-4 w-4 text-blue-600" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>

          {/* Footer with count and actions */}
          <DialogFooter className="flex items-center justify-between">
            <div className="text-sm text-slate-600">
              {selectedIds.size > 0 && (
                <span className="font-semibold text-blue-600">
                  {selectedIds.size} item dipilih
                </span>
              )}
              {searchQuery && (
                <span className="ml-2">
                  (menampilkan {filteredPekerjaan.length} dari {masterPekerjaan.length} total)
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                Batal
              </Button>
              <Button onClick={handleConfirm} disabled={selectedIds.size === 0}>
                Tambah ({selectedIds.size} item)
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AHS Detail Modal */}
      <AHSDetailModal
        isOpen={!!ahsModalPekerjaan}
        onClose={() => setAhsModalPekerjaan(null)}
        pekerjaan={ahsModalPekerjaan}
      />
    </>
  );
}
