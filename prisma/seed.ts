import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // ==========================================
  // ROLES
  // ==========================================
  const atasanRole = await prisma.role.upsert({
    where: { name: "Atasan" },
    update: {
      permissions: [
        // Users - Full Access
        "users.create",
        "users.read",
        "users.update",
        "users.delete",
        // Projects - Full Access
        "projects.create",
        "projects.read",
        "projects.update",
        "projects.delete",
        "projects.approve",
        "projects.reject",
        // Master Data - Full Access
        "master.create",
        "master.read",
        "master.update",
        "master.delete",
        // Settings - Full Access
        "settings.read",
        "settings.update",
        // Logs - Read Access
        "logs.read",
      ],
    },
    create: {
      name: "Atasan",
      description: "Manager dengan full access",
      permissions: [
        // Users - Full Access
        "users.create",
        "users.read",
        "users.update",
        "users.delete",
        // Projects - Full Access
        "projects.create",
        "projects.read",
        "projects.update",
        "projects.delete",
        "projects.approve",
        "projects.reject",
        // Master Data - Full Access
        "master.create",
        "master.read",
        "master.update",
        "master.delete",
        // Settings - Full Access
        "settings.read",
        "settings.update",
        // Logs - Read Access
        "logs.read",
      ],
    },
  });

  const stafRole = await prisma.role.upsert({
    where: { name: "Staf" },
    update: {
      permissions: [
        // Projects - Limited (Own Projects Only)
        "projects.create",
        "projects.read",
        "projects.update",
        // Master Data - Read Only
        "master.read",
      ],
    },
    create: {
      name: "Staf",
      description: "Staff dengan limited access",
      permissions: [
        // Projects - Limited (Own Projects Only)
        "projects.create",
        "projects.read",
        "projects.update",
        // Master Data - Read Only
        "master.read",
      ],
    },
  });

  console.log("✅ Created 2 roles");

  // ==========================================
  // USERS
  // ==========================================
  const hashedPassword = await bcrypt.hash("password123", 10);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@e-prabu.com" },
    update: {},
    create: {
      full_name: "Admin e-PRABU",
      email: "admin@e-prabu.com",
      password: hashedPassword,
      status: "ACTIVE",
      role_id: atasanRole.id,
    },
  });

  const stafUser = await prisma.user.upsert({
    where: { email: "staf@e-prabu.com" },
    update: {},
    create: {
      full_name: "Budi Santoso",
      email: "staf@e-prabu.com",
      password: hashedPassword,
      status: "ACTIVE",
      role_id: stafRole.id,
    },
  });

  console.log("✅ Created 2 users (password: password123)");

  // ==========================================
  // MASTER SATUAN
  // ==========================================
  const satuanMeter = await prisma.masterSatuan.upsert({
    where: { symbol: "m" },
    update: {},
    create: {
      name: "Meter",
      symbol: "m",
      category: "Satuan Panjang",
      description: "Satuan untuk mengukur panjang",
    },
  });

  const satuanM2 = await prisma.masterSatuan.upsert({
    where: { symbol: "m²" },
    update: {},
    create: {
      name: "Meter Persegi",
      symbol: "m²",
      category: "Satuan Luas",
      description: "Satuan untuk mengukur luas",
    },
  });

  const satuanM3 = await prisma.masterSatuan.upsert({
    where: { symbol: "m³" },
    update: {},
    create: {
      name: "Meter Kubik",
      symbol: "m³",
      category: "Satuan Volume",
      description: "Satuan untuk mengukur volume",
    },
  });

  const satuanKg = await prisma.masterSatuan.upsert({
    where: { symbol: "kg" },
    update: {},
    create: {
      name: "Kilogram",
      symbol: "kg",
      category: "Satuan Berat",
      description: "Satuan untuk mengukur berat",
    },
  });

  const satuanOH = await prisma.masterSatuan.upsert({
    where: { symbol: "OH" },
    update: {},
    create: {
      name: "Orang Hari",
      symbol: "OH",
      category: "Satuan Tenaga Kerja",
      description: "Satuan untuk upah pekerja per hari",
    },
  });

  const satuanLs = await prisma.masterSatuan.upsert({
    where: { symbol: "ls" },
    update: {},
    create: {
      name: "Lump Sum",
      symbol: "ls",
      category: "Satuan Paket",
      description: "Satuan untuk pekerjaan borongan",
    },
  });

  console.log("✅ Created 6 master satuan");

  // ==========================================
  // MASTER SUMBER
  // ==========================================
  const sumberSNI = await prisma.masterSumber.upsert({
    where: { name: "SNI 2022" },
    update: {},
    create: {
      name: "SNI 2022",
      description: "Standar Nasional Indonesia 2022",
    },
  });

  const sumberInternal = await prisma.masterSumber.upsert({
    where: { name: "Library Internal" },
    update: {},
    create: {
      name: "Library Internal",
      description: "Database harga internal perusahaan",
    },
  });

  console.log("✅ Created 2 master sumber");

  // ==========================================
  // MASTER RESOURCES - UPAH
  // ==========================================
  const upahMandor = await prisma.masterResource.create({
    data: {
      type: "UPAH",
      name: "Mandor",
      price: 180000,
      category: "Tenaga Kerja",
      notes: "Mandor untuk supervisi pekerjaan",
      satuan_id: satuanOH.id,
      sumber_id: sumberSNI.id,
    },
  });

  const upahTukangBatu = await prisma.masterResource.create({
    data: {
      type: "UPAH",
      name: "Tukang Batu",
      price: 150000,
      category: "Tenaga Kerja",
      notes: "Tukang batu ahli",
      satuan_id: satuanOH.id,
      sumber_id: sumberSNI.id,
    },
  });

  const upahPekerja = await prisma.masterResource.create({
    data: {
      type: "UPAH",
      name: "Pekerja",
      price: 120000,
      category: "Tenaga Kerja",
      notes: "Pekerja umum",
      satuan_id: satuanOH.id,
      sumber_id: sumberSNI.id,
    },
  });

  // ==========================================
  // MASTER RESOURCES - BAHAN
  // ==========================================
  const bahanSemen = await prisma.masterResource.create({
    data: {
      type: "BAHAN",
      name: "Semen Portland",
      price: 1500,
      category: "Bahan Bangunan",
      notes: "Semen tipe I, 50kg per sak",
      satuan_id: satuanKg.id,
      sumber_id: sumberInternal.id,
    },
  });

  const bahanPasir = await prisma.masterResource.create({
    data: {
      type: "BAHAN",
      name: "Pasir Pasang",
      price: 250000,
      category: "Bahan Bangunan",
      notes: "Pasir untuk pasangan",
      satuan_id: satuanM3.id,
      sumber_id: sumberInternal.id,
    },
  });

  const bahanBatu = await prisma.masterResource.create({
    data: {
      type: "BAHAN",
      name: "Batu Kali",
      price: 300000,
      category: "Bahan Bangunan",
      notes: "Batu kali untuk pondasi",
      satuan_id: satuanM3.id,
      sumber_id: sumberInternal.id,
    },
  });

  // ==========================================
  // MASTER RESOURCES - ALAT
  // ==========================================
  const alatMolen = await prisma.masterResource.create({
    data: {
      type: "ALAT",
      name: "Concrete Mixer",
      price: 50000,
      category: "Peralatan",
      notes: "Molen untuk mengaduk beton",
      satuan_id: satuanOH.id,
      sumber_id: sumberSNI.id,
    },
  });

  console.log("✅ Created 7 master resources (3 upah, 3 bahan, 1 alat)");

  // ==========================================
  // MASTER KATEGORI PEKERJAAN
  // ==========================================
  const kategoriPersiapan = await prisma.masterKategoriPekerjaan.upsert({
    where: { name: "Pekerjaan Persiapan" },
    update: {},
    create: {
      name: "Pekerjaan Persiapan",
      notes: "Pekerjaan awal sebelum konstruksi",
    },
  });

  const kategoriStruktural = await prisma.masterKategoriPekerjaan.upsert({
    where: { name: "Pekerjaan Struktural" },
    update: {},
    create: {
      name: "Pekerjaan Struktural",
      notes: "Pekerjaan struktur bangunan",
    },
  });

  const kategoriFinishing = await prisma.masterKategoriPekerjaan.upsert({
    where: { name: "Pekerjaan Finishing" },
    update: {},
    create: {
      name: "Pekerjaan Finishing",
      notes: "Pekerjaan penyelesaian akhir",
    },
  });

  console.log("✅ Created 3 master kategori pekerjaan");

  // ==========================================
  // MASTER PEKERJAAN WITH AHS
  // ==========================================
  
  // Pekerjaan 1: Pembersihan Lokasi (Manual, no AHS)
  const pekerjaanBersih = await prisma.masterPekerjaan.create({
    data: {
      name: "Pembersihan Lokasi",
      unit_price: 15000,
      calculation_type: "MANUAL",
      kategori_id: kategoriPersiapan.id,
      satuan_id: satuanM2.id,
    },
  });

  // Pekerjaan 2: Pasangan Batu Kali (AHS)
  const pekerjaanPasanganBatu = await prisma.masterPekerjaan.create({
    data: {
      name: "Pasangan Batu Kali 1:4",
      unit_price: 0, // Will be calculated from AHS
      calculation_type: "AHS",
      kategori_id: kategoriStruktural.id,
      satuan_id: satuanM3.id,
      ahs_components: {
        create: [
          // Upah
          {
            resource_id: upahMandor.id,
            coefficient: 0.025,
            sort_order: 1,
          },
          {
            resource_id: upahTukangBatu.id,
            coefficient: 0.35,
            sort_order: 2,
          },
          {
            resource_id: upahPekerja.id,
            coefficient: 0.7,
            sort_order: 3,
          },
          // Bahan
          {
            resource_id: bahanSemen.id,
            coefficient: 157,
            sort_order: 4,
          },
          {
            resource_id: bahanPasir.id,
            coefficient: 0.52,
            sort_order: 5,
          },
          {
            resource_id: bahanBatu.id,
            coefficient: 1.1,
            sort_order: 6,
          },
          // Alat
          {
            resource_id: alatMolen.id,
            coefficient: 0.015,
            sort_order: 7,
          },
        ],
      },
    },
  });

  // Calculate AHS unit price
  const ahsComponents = await prisma.aHSComponent.findMany({
    where: { pekerjaan_id: pekerjaanPasanganBatu.id },
    include: { resource: true },
  });

  let totalUnitPrice = 0;
  ahsComponents.forEach((comp) => {
    totalUnitPrice += Number(comp.resource.price) * Number(comp.coefficient);
  });

  await prisma.masterPekerjaan.update({
    where: { id: pekerjaanPasanganBatu.id },
    data: { unit_price: Math.round(totalUnitPrice) },
  });

  console.log("✅ Created 2 master pekerjaan (1 manual, 1 with AHS)");

  // ==========================================
  // SYSTEM SETTINGS
  // ==========================================
  await prisma.systemSettings.upsert({
    where: { key: "ppn_percentage" },
    update: {},
    create: {
      key: "ppn_percentage",
      value: "11",
      description: "Persentase PPN",
    },
  });

  await prisma.systemSettings.upsert({
    where: { key: "jasa_kontraktor_percentage" },
    update: {},
    create: {
      key: "jasa_kontraktor_percentage",
      value: "10",
      description: "Persentase Jasa Kontraktor",
    },
  });

  await prisma.systemSettings.upsert({
    where: { key: "unit_name" },
    update: {},
    create: {
      key: "unit_name",
      value: "Bagian Perencanaan",
      description: "Nama unit/satker",
    },
  });

  await prisma.systemSettings.upsert({
    where: { key: "currency" },
    update: {},
    create: {
      key: "currency",
      value: "IDR",
      description: "Mata uang",
    },
  });

  console.log("✅ Created 4 system settings");

  console.log("\n🎉 Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });