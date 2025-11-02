/*
  Warnings:

  - You are about to drop the column `satuan_id` on the `rab_items` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "rab_items" DROP CONSTRAINT "rab_items_satuan_id_fkey";

-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "jasa_kontraktor_percentage" DECIMAL(5,2),
ADD COLUMN     "ppn_percentage" DECIMAL(5,2);

-- AlterTable
ALTER TABLE "rab_items" DROP COLUMN "satuan_id";
