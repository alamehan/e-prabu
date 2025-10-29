import { Label } from "~/components/ui/label";
import { formatCurrency } from "~/lib/utils";

interface ProjectInfoProps {
  project: any;
}

export function ProjectInfo({ project }: ProjectInfoProps) {
  return (
    <div className="rounded-lg border bg-white p-6">
      <h3 className="text-lg font-semibold mb-4">Detail Proyek</h3>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-slate-600">Nama Proyek</Label>
          <p className="font-medium">{project.name}</p>
        </div>
        <div>
          <Label className="text-slate-600">Lokasi</Label>
          <p className="font-medium">{project.location}</p>
        </div>
        <div>
          <Label className="text-slate-600">Instansi</Label>
          <p className="font-medium">{project.institution}</p>
        </div>
        <div>
          <Label className="text-slate-600">Unit Satker</Label>
          <p className="font-medium">{project.unit_satker}</p>
        </div>
        <div className="col-span-2">
          <Label className="text-slate-600">Deskripsi</Label>
          <p className="font-medium">{project.description}</p>
        </div>
        <div>
          <Label className="text-slate-600">Total RAB</Label>
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(project.total_rab_value)}
          </p>
        </div>
        <div>
          <Label className="text-slate-600">Jumlah Item RAB</Label>
          <p className="text-2xl font-bold">{project._count.rab_items}</p>
        </div>
      </div>
    </div>
  );
}
