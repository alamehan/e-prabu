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

interface VolumeDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  rabItem: any;
}

export function VolumeDetailModal({ isOpen, onClose, rabItem }: VolumeDetailModalProps) {
  if (!rabItem) return null;

  const volumeDetails = rabItem.volume_details || [];
  const totalVolume = volumeDetails.reduce((sum: number, detail: any) => {
    const jumlahVolume = typeof detail.jumlah_volume === "object"
      ? parseFloat(detail.jumlah_volume.toString())
      : Number(detail.jumlah_volume || 0);
    return sum + jumlahVolume;
  }, 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detail Volume</DialogTitle>
          <DialogDescription>
            {rabItem.uraian_pekerjaan}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {volumeDetails.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Belum ada detail volume
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-[60px]">No</TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead className="text-right w-[100px]">Jumlah</TableHead>
                    <TableHead className="text-right w-[100px]">Volume</TableHead>
                    <TableHead className="text-right w-[120px]">Jumlah × Volume</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {volumeDetails.map((detail: any, index: number) => {
                    const jumlah = typeof detail.jumlah === "object"
                      ? parseFloat(detail.jumlah.toString())
                      : Number(detail.jumlah || 0);
                    const volume = typeof detail.volume === "object"
                      ? parseFloat(detail.volume.toString())
                      : Number(detail.volume || 0);
                    const jumlahVolume = typeof detail.jumlah_volume === "object"
                      ? parseFloat(detail.jumlah_volume.toString())
                      : Number(detail.jumlah_volume || 0);

                    return (
                      <TableRow key={detail.id}>
                        <TableCell className="text-center">{index + 1}</TableCell>
                        <TableCell>{detail.keterangan || "-"}</TableCell>
                        <TableCell className="text-right font-mono">{jumlah.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-mono">{volume.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-bold">{jumlahVolume.toFixed(2)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <div className="bg-slate-100 p-4 rounded-lg border-l-4 border-blue-500">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-lg">Total Volume:</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {totalVolume.toFixed(2)} {rabItem.satuan}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
