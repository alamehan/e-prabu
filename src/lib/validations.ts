import { z } from "zod";

// ==========================================
// PROJECT VALIDATIONS
// ==========================================

export const createProjectSchema = z.object({
  name: z.string().min(5, "Nama minimal 5 karakter").max(200, "Nama maksimal 200 karakter"),
  cover_photo_url: z.string().url().optional().nullable(),
  location: z.string().min(1, "Lokasi wajib diisi"),
  institution: z.string().min(1, "Instansi wajib diisi"),
  unit_satker: z.string().min(1, "Unit/Satker wajib diisi"),
  description: z.string().min(1, "Deskripsi wajib diisi"),
  duration_days: z.number().int().positive().optional().nullable(),
});

export const updateProjectSchema = createProjectSchema.partial();

export const submitProjectSchema = z.object({
  id: z.string().cuid(),
});

export const approveProjectSchema = z.object({
  id: z.string().cuid(),
});

export const rejectProjectSchema = z.object({
  id: z.string().cuid(),
  rejection_reason: z.string().min(10, "Alasan penolakan minimal 10 karakter"),
});

// ==========================================
// RAB VALIDATIONS
// ==========================================

export const createRABItemSchema = z.object({
  project_id: z.string().cuid(),
  pekerjaan_id: z.string().cuid().optional().nullable(),
  uraian_pekerjaan: z.string().min(1, "Uraian pekerjaan wajib diisi"),
  harga_satuan: z.number().positive("Harga satuan harus positif"),
  satuan: z.string().min(1, "Satuan wajib diisi"),
  kategori_rab: z.string().min(1, "Kategori wajib diisi"),
  sort_order: z.number().int().default(0),
});

export const updateRABItemSchema = createRABItemSchema.partial().extend({
  id: z.string().cuid(),
  volume_total: z.number().optional(),
  jumlah_biaya: z.number().optional(),
  volume_details: z.any().optional(),
});

export const createVolumeDetailSchema = z.object({
  rab_item_id: z.string().cuid(),
  keterangan: z.string().min(1, "Keterangan wajib diisi"),
  jumlah: z.number().positive("Jumlah harus positif"),
  volume: z.number().positive("Volume harus positif"),
  sort_order: z.number().int().default(0),
});

export const updateVolumeDetailSchema = createVolumeDetailSchema.partial().extend({
  id: z.string().cuid(),
});

// ==========================================
// CHECKLIST VALIDATIONS
// ==========================================

export const createChecklistItemSchema = z.object({
  project_id: z.string().cuid(),
  item_description: z.string().min(1, "Deskripsi item wajib diisi"),
  bobot: z.number().positive("Bobot harus positif"),
  satuan: z.string().min(1, "Satuan wajib diisi"),
  status: z.enum(["SESUAI", "TIDAK_SESUAI", "NA"]),
  keterangan: z.string().optional().nullable(),
  attachment_url: z.string().url().optional().nullable(),
  sort_order: z.number().int().default(0),
});

export const updateChecklistItemSchema = createChecklistItemSchema.partial().extend({
  id: z.string().cuid(),
});

// ==========================================
// MASTER DATA VALIDATIONS
// ==========================================

export const createMasterSatuanSchema = z.object({
  name: z.string().min(1, "Nama satuan wajib diisi"),
  symbol: z.string().min(1, "Simbol wajib diisi"),
  category: z.string().min(1, "Kategori wajib diisi"),
  description: z.string().optional().nullable(),
});

export const updateMasterSatuanSchema = createMasterSatuanSchema.partial().extend({
  id: z.string().cuid(),
});

export const createMasterSumberSchema = z.object({
  name: z.string().min(1, "Nama sumber wajib diisi"),
  description: z.string().optional().nullable(),
  file_url: z.string().url().optional().nullable(),
});

export const updateMasterSumberSchema = createMasterSumberSchema.partial().extend({
  id: z.string().cuid(),
});

export const createMasterResourceSchema = z.object({
  type: z.enum(["UPAH", "BAHAN", "ALAT"]),
  name: z.string().min(1, "Nama resource wajib diisi"),
  price: z.number().positive("Harga harus positif"),
  category: z.string().min(1, "Kategori wajib diisi"),
  notes: z.string().optional().nullable(),
  satuan_id: z.string().cuid(),
  sumber_id: z.string().cuid(),
});

export const updateMasterResourceSchema = createMasterResourceSchema.partial().extend({
  id: z.string().cuid(),
});

export const createMasterKategoriPekerjaanSchema = z.object({
  name: z.string().min(1, "Nama kategori wajib diisi"),
  notes: z.string().optional().nullable(),
});

export const updateMasterKategoriPekerjaanSchema = createMasterKategoriPekerjaanSchema.partial().extend({
  id: z.string().cuid(),
});

export const createMasterPekerjaanSchema = z.object({
  name: z.string().min(1, "Nama pekerjaan wajib diisi"),
  unit_price: z.number().nonnegative("Harga satuan tidak boleh negatif"),
  calculation_type: z.enum(["AHS", "MANUAL"]),
  kategori_id: z.string().cuid(),
  satuan_id: z.string().cuid(),
});

export const updateMasterPekerjaanSchema = createMasterPekerjaanSchema.partial().extend({
  id: z.string().cuid(),
});

export const createAHSComponentSchema = z.object({
  pekerjaan_id: z.string().cuid(),
  resource_id: z.string().cuid(),
  coefficient: z.number().positive("Koefisien harus positif"),
  sort_order: z.number().int().default(0),
});

export const updateAHSComponentSchema = createAHSComponentSchema.partial().extend({
  id: z.string().cuid(),
});

// ==========================================
// USER VALIDATIONS
// ==========================================

export const createUserSchema = z.object({
  full_name: z.string().min(1, "Nama lengkap wajib diisi"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  profile_picture_url: z.string().url().optional().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  role_id: z.string().cuid(),
});

export const updateUserSchema = createUserSchema.partial().extend({
  id: z.string().cuid(),
});

export const updateOwnProfileSchema = z.object({
  full_name: z.string().min(1, "Nama lengkap wajib diisi").optional(),
  email: z.string().email("Email tidak valid").optional(),
  profile_picture_url: z.string().url().optional().nullable(),
});

export const changePasswordSchema = z.object({
  old_password: z.string().min(1, "Password lama wajib diisi"),
  new_password: z.string().min(8, "Password baru minimal 8 karakter"),
  confirm_password: z.string().min(8, "Konfirmasi password minimal 8 karakter"),
}).refine((data) => data.new_password === data.confirm_password, {
  message: "Password baru dan konfirmasi tidak cocok",
  path: ["confirm_password"],
});

// ==========================================
// SETTINGS VALIDATIONS
// ==========================================

export const updateSettingsSchema = z.object({
  ppn_percentage: z.number().min(0).max(100).optional(),
  jasa_kontraktor_percentage: z.number().min(0).max(100).optional(),
  unit_name: z.string().optional(),
  currency: z.string().optional(),
  number_format: z.string().optional(),
});