-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'MENUNGGU_APPROVAL', 'PROYEK_AKTIF', 'PROYEK_SELESAI');

-- CreateEnum
CREATE TYPE "ChecklistStatus" AS ENUM ('SESUAI', 'TIDAK_SESUAI', 'NA');

-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('UPAH', 'BAHAN', 'ALAT');

-- CreateEnum
CREATE TYPE "PekerjaanCalculationType" AS ENUM ('AHS', 'MANUAL');

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "permissions" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "profile_picture_url" TEXT,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "role_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "cover_photo_url" TEXT,
    "location" TEXT NOT NULL,
    "institution" TEXT NOT NULL,
    "unit_satker" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
    "total_rab_value" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "rejection_reason" TEXT,
    "duration_days" INTEGER,
    "owner_id" TEXT NOT NULL,
    "approved_by_id" TEXT,
    "submitted_at" TIMESTAMP(3),
    "approved_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rab_items" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "pekerjaan_id" TEXT,
    "uraian_pekerjaan" TEXT NOT NULL,
    "harga_satuan" DECIMAL(15,2) NOT NULL,
    "satuan_id" TEXT,
    "satuan" TEXT NOT NULL,
    "volume_total" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "jumlah_biaya" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "kategori_rab" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rab_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "volume_details" (
    "id" TEXT NOT NULL,
    "rab_item_id" TEXT NOT NULL,
    "keterangan" TEXT NOT NULL,
    "jumlah" DECIMAL(12,3) NOT NULL,
    "volume" DECIMAL(12,3) NOT NULL,
    "jumlah_volume" DECIMAL(12,3) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "volume_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_items" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "item_description" TEXT NOT NULL,
    "bobot" DECIMAL(5,2) NOT NULL,
    "satuan" TEXT NOT NULL,
    "status" "ChecklistStatus" NOT NULL DEFAULT 'NA',
    "keterangan" TEXT,
    "attachment_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "checklist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_satuan" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "master_satuan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_sumber" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "file_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "master_sumber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_resources" (
    "id" TEXT NOT NULL,
    "type" "ResourceType" NOT NULL,
    "name" TEXT NOT NULL,
    "price" DECIMAL(15,2) NOT NULL,
    "category" TEXT NOT NULL,
    "notes" TEXT,
    "satuan_id" TEXT NOT NULL,
    "sumber_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "master_resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_kategori_pekerjaan" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "master_kategori_pekerjaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_pekerjaan" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit_price" DECIMAL(15,2) NOT NULL,
    "calculation_type" "PekerjaanCalculationType" NOT NULL DEFAULT 'MANUAL',
    "kategori_id" TEXT NOT NULL,
    "satuan_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "master_pekerjaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ahs_components" (
    "id" TEXT NOT NULL,
    "pekerjaan_id" TEXT NOT NULL,
    "resource_id" TEXT NOT NULL,
    "coefficient" DECIMAL(10,4) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ahs_components_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "activity_type" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "details_before" JSONB,
    "details_after" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "description" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_id_idx" ON "users"("role_id");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "projects_owner_id_idx" ON "projects"("owner_id");

-- CreateIndex
CREATE INDEX "projects_status_idx" ON "projects"("status");

-- CreateIndex
CREATE INDEX "projects_created_at_idx" ON "projects"("created_at");

-- CreateIndex
CREATE INDEX "rab_items_project_id_idx" ON "rab_items"("project_id");

-- CreateIndex
CREATE INDEX "volume_details_rab_item_id_idx" ON "volume_details"("rab_item_id");

-- CreateIndex
CREATE INDEX "checklist_items_project_id_idx" ON "checklist_items"("project_id");

-- CreateIndex
CREATE UNIQUE INDEX "master_satuan_symbol_key" ON "master_satuan"("symbol");

-- CreateIndex
CREATE UNIQUE INDEX "master_sumber_name_key" ON "master_sumber"("name");

-- CreateIndex
CREATE INDEX "master_resources_type_idx" ON "master_resources"("type");

-- CreateIndex
CREATE INDEX "master_resources_satuan_id_idx" ON "master_resources"("satuan_id");

-- CreateIndex
CREATE INDEX "master_resources_sumber_id_idx" ON "master_resources"("sumber_id");

-- CreateIndex
CREATE UNIQUE INDEX "master_kategori_pekerjaan_name_key" ON "master_kategori_pekerjaan"("name");

-- CreateIndex
CREATE INDEX "master_pekerjaan_kategori_id_idx" ON "master_pekerjaan"("kategori_id");

-- CreateIndex
CREATE INDEX "master_pekerjaan_satuan_id_idx" ON "master_pekerjaan"("satuan_id");

-- CreateIndex
CREATE INDEX "ahs_components_pekerjaan_id_idx" ON "ahs_components"("pekerjaan_id");

-- CreateIndex
CREATE INDEX "ahs_components_resource_id_idx" ON "ahs_components"("resource_id");

-- CreateIndex
CREATE INDEX "activity_logs_user_id_idx" ON "activity_logs"("user_id");

-- CreateIndex
CREATE INDEX "activity_logs_activity_type_idx" ON "activity_logs"("activity_type");

-- CreateIndex
CREATE INDEX "activity_logs_created_at_idx" ON "activity_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_key_key" ON "system_settings"("key");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rab_items" ADD CONSTRAINT "rab_items_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rab_items" ADD CONSTRAINT "rab_items_pekerjaan_id_fkey" FOREIGN KEY ("pekerjaan_id") REFERENCES "master_pekerjaan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rab_items" ADD CONSTRAINT "rab_items_satuan_id_fkey" FOREIGN KEY ("satuan_id") REFERENCES "master_satuan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "volume_details" ADD CONSTRAINT "volume_details_rab_item_id_fkey" FOREIGN KEY ("rab_item_id") REFERENCES "rab_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_items" ADD CONSTRAINT "checklist_items_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_resources" ADD CONSTRAINT "master_resources_satuan_id_fkey" FOREIGN KEY ("satuan_id") REFERENCES "master_satuan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_resources" ADD CONSTRAINT "master_resources_sumber_id_fkey" FOREIGN KEY ("sumber_id") REFERENCES "master_sumber"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_pekerjaan" ADD CONSTRAINT "master_pekerjaan_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "master_kategori_pekerjaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_pekerjaan" ADD CONSTRAINT "master_pekerjaan_satuan_id_fkey" FOREIGN KEY ("satuan_id") REFERENCES "master_satuan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ahs_components" ADD CONSTRAINT "ahs_components_pekerjaan_id_fkey" FOREIGN KEY ("pekerjaan_id") REFERENCES "master_pekerjaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ahs_components" ADD CONSTRAINT "ahs_components_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "master_resources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
