/**
 * Backfill frozen tax values for existing non-Draft projects
 * 
 * This script updates existing projects that don't have frozen tax values.
 * It sets ppn_percentage and jasa_kontraktor_percentage from current SystemSettings.
 * 
 * Run with: npx tsx scripts/backfill-frozen-tax-values.ts
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🔍 Starting backfill for frozen tax values...\n");

  // Get current settings values
  const ppnSetting = await prisma.systemSettings.findUnique({
    where: { key: "ppn_percentage" },
  });
  const jasaSetting = await prisma.systemSettings.findUnique({
    where: { key: "jasa_kontraktor_percentage" },
  });

  const defaultPPN = ppnSetting ? parseFloat(ppnSetting.value) : 11;
  const defaultJasa = jasaSetting ? parseFloat(jasaSetting.value) : 10;

  console.log(`📊 Current SystemSettings:`);
  console.log(`   - PPN: ${defaultPPN}%`);
  console.log(`   - Jasa Kontraktor: ${defaultJasa}%\n`);

  // Find all non-Draft projects without frozen values
  const projectsToUpdate = await prisma.project.findMany({
    where: {
      status: {
        not: "DRAFT",
      },
      OR: [
        { ppn_percentage: null },
        { jasa_kontraktor_percentage: null },
      ],
    },
    select: {
      id: true,
      name: true,
      status: true,
      ppn_percentage: true,
      jasa_kontraktor_percentage: true,
    },
  });

  console.log(`📝 Found ${projectsToUpdate.length} projects to update:\n`);

  if (projectsToUpdate.length === 0) {
    console.log("✅ All non-Draft projects already have frozen tax values!");
    return;
  }

  // Update each project
  let updated = 0;
  for (const project of projectsToUpdate) {
    console.log(`   Updating: ${project.name} (${project.status})`);
    
    await prisma.project.update({
      where: { id: project.id },
      data: {
        ppn_percentage: project.ppn_percentage ?? defaultPPN,
        jasa_kontraktor_percentage: project.jasa_kontraktor_percentage ?? defaultJasa,
      },
    });

    updated++;
  }

  console.log(`\n✅ Successfully updated ${updated} projects!`);
  console.log(`\n📌 Summary:`);
  console.log(`   - Total projects updated: ${updated}`);
  console.log(`   - PPN set to: ${defaultPPN}%`);
  console.log(`   - Jasa Kontraktor set to: ${defaultJasa}%`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (e) => {
    console.error("\n❌ Error during backfill:");
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
