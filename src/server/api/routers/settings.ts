import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
} from "~/server/api/trpc";
import { updateSettingsSchema } from "~/lib/validations";
import { calculateRABTotals, calculateAHSUnitPrice } from "~/lib/calculations";
import { syncMasterDataToDraftRABs } from "./rab";

// ==========================================
// MIDDLEWARE: ATASAN ONLY
// ==========================================
const atasanOnlyProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.session.user.role.name !== "Atasan") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Hanya Atasan yang dapat mengakses fitur ini",
    });
  }
  return next();
});

export const settingsRouter = createTRPCRouter({
  // ==========================================
  // 1. GET ALL SETTINGS
  // ==========================================
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const settings = await ctx.db.systemSettings.findMany();

    // Transform array to object: { key: value }
    const settingsObject = settings.reduce(
      (acc, setting) => {
        acc[setting.key] = setting.value;
        return acc;
      },
      {} as Record<string, string>
    );

    return settingsObject;
  }),

  // ==========================================
  // 2. UPDATE SETTINGS
  // ==========================================
  update: atasanOnlyProcedure
    .input(updateSettingsSchema)
    .mutation(async ({ ctx, input }) => {
      // Get existing settings for activity log
      const existingSettings = await ctx.db.systemSettings.findMany();
      const existingObject = existingSettings.reduce(
        (acc, setting) => {
          acc[setting.key] = setting.value;
          return acc;
        },
        {} as Record<string, string>
      );

      // Update settings in transaction
      const updatedSettings = await ctx.db.$transaction(async (tx) => {
        const updates: Record<string, string> = {};

        // Update each setting that was provided
        for (const [key, value] of Object.entries(input)) {
          if (value !== undefined) {
            await tx.systemSettings.upsert({
              where: { key },
              update: { value: String(value) },
              create: {
                key,
                value: String(value),
                description: getSettingDescription(key),
              },
            });
            updates[key] = String(value);
          }
        }

        return updates;
      });

      // Get all settings after update
      const allSettings = await ctx.db.systemSettings.findMany();
      const newSettingsObject = allSettings.reduce(
        (acc, setting) => {
          acc[setting.key] = setting.value;
          return acc;
        },
        {} as Record<string, string>
      );

      // Activity log (optional - skip if error to not block settings update)
      try {
        await ctx.db.activityLog.create({
          data: {
            user_id: ctx.session.user.id,
            activity_type: "UPDATE_SETTINGS",
            description: "Mengubah sistem settings",
            details_before: existingObject,
            details_after: newSettingsObject,
          },
        });
      } catch (logError) {
        console.warn("Failed to create activity log (non-critical):", logError);
        // Continue anyway - activity log is not critical for settings update
      }

      // If PPN or Jasa Kontraktor changed, recalculate all DRAFT projects
      const ppnChanged = input.ppn_percentage !== undefined && 
        Number(input.ppn_percentage) !== parseFloat(existingObject.ppn_percentage || "11");
      const jasaChanged = input.jasa_kontraktor_percentage !== undefined && 
        Number(input.jasa_kontraktor_percentage) !== parseFloat(existingObject.jasa_kontraktor_percentage || "10");

      if (ppnChanged || jasaChanged) {
        console.log("🔄 Recalculating DRAFT projects due to PPN/Jasa change");
        try {
          await recalculateAllDraftProjects(ctx);
          console.log("✅ DRAFT projects recalculated successfully");
        } catch (error) {
          console.error("❌ Error recalculating DRAFT projects:", error);
          // Don't throw - settings update should still succeed
        }
      }

      // If Jasa Kontraktor changed, recalculate all AHS master pekerjaan
      if (jasaChanged) {
        console.log("🔄 Recalculating all AHS master pekerjaan due to Jasa Kontraktor change");
        try {
          await recalculateAllAHSPekerjaan(ctx);
          console.log("✅ AHS master pekerjaan recalculated successfully");
        } catch (error) {
          console.error("❌ Error recalculating AHS pekerjaan:", error);
          // Don't throw - settings update should still succeed
        }
      }

      return newSettingsObject;
    }),

  // ==========================================
  // 3. GET SINGLE SETTING
  // ==========================================
  get: protectedProcedure
    .input(z.object({ key: z.string() }))
    .query(async ({ ctx, input }) => {
      const setting = await ctx.db.systemSettings.findUnique({
        where: { key: input.key },
      });

      if (!setting) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `Setting dengan key '${input.key}' tidak ditemukan`,
        });
      }

      return setting.value;
    }),
});

// ==========================================
// HELPER FUNCTIONS
// ==========================================
function getSettingDescription(key: string): string {
  const descriptions: Record<string, string> = {
    ppn_percentage: "Persentase PPN untuk perhitungan RAB",
    jasa_kontraktor_percentage: "Persentase jasa kontraktor",
    unit_name: "Nama unit/organisasi",
    currency: "Mata uang yang digunakan",
    number_format: "Format penulisan angka",
  };

  return descriptions[key] || "";
}

/**
 * Recalculate total_rab_value for all DRAFT projects
 * Called when PPN or Jasa Kontraktor settings change
 */
async function recalculateAllDraftProjects(ctx: any): Promise<void> {
  // Get all DRAFT projects
  const draftProjects = await ctx.db.project.findMany({
    where: { status: "DRAFT" },
    include: {
      rab_items: {
        select: { jumlah_biaya: true },
      },
    },
  });

  console.log(`📊 Found ${draftProjects.length} DRAFT projects to recalculate`);

  // Get current PPN setting
  const ppnSetting = await ctx.db.systemSettings.findUnique({
    where: { key: "ppn_percentage" },
  });
  const ppn_percentage = ppnSetting ? parseFloat(ppnSetting.value) : 11;
  console.log(`💰 Using PPN: ${ppn_percentage}%`);

  // Recalculate each DRAFT project
  for (const project of draftProjects) {
    const rabItems = project.rab_items.map((item: any) => ({
      jumlah_biaya: typeof item.jumlah_biaya === "object" 
        ? parseFloat(item.jumlah_biaya.toString()) 
        : Number(item.jumlah_biaya)
    }));

    const { subtotal, ppn, grand_total } = calculateRABTotals(rabItems, ppn_percentage);
    
    console.log(`  Project ${project.id}: subtotal=${subtotal}, ppn=${ppn}, grand_total=${grand_total}`);

    await ctx.db.project.update({
      where: { id: project.id },
      data: { total_rab_value: grand_total },
    });
  }
  
  console.log(`✅ Updated ${draftProjects.length} DRAFT projects`);
}

/**
 * Recalculate unit_price for all master pekerjaan with AHS calculation
 * Called when Jasa Kontraktor setting changes
 */
async function recalculateAllAHSPekerjaan(ctx: any): Promise<void> {
  // Get all AHS pekerjaan
  const ahsPekerjaan = await ctx.db.masterPekerjaan.findMany({
    where: { calculation_type: "AHS" },
    include: {
      ahs_components: {
        include: {
          resource: true,
        },
      },
    },
  });

  console.log(`📊 Found ${ahsPekerjaan.length} AHS pekerjaan to recalculate`);

  // Get current jasa kontraktor setting
  const jasaSetting = await ctx.db.systemSettings.findUnique({
    where: { key: "jasa_kontraktor_percentage" },
  });
  const jasaPercentage = jasaSetting ? parseFloat(jasaSetting.value) : 10;
  console.log(`💰 Using Jasa Kontraktor: ${jasaPercentage}%`);

  // Recalculate each AHS pekerjaan
  for (const pekerjaan of ahsPekerjaan) {
    const breakdown = calculateAHSUnitPrice(
      pekerjaan.ahs_components.map((comp: any) => ({
        resource: {
          type: comp.resource.type,
          price: comp.resource.price,
        },
        coefficient: comp.coefficient,
      })),
      jasaPercentage
    );

    console.log(`  Pekerjaan ${pekerjaan.name}: old=${pekerjaan.unit_price}, new=${breakdown.total_unit_price}`);

    await ctx.db.masterPekerjaan.update({
      where: { id: pekerjaan.id },
      data: { unit_price: breakdown.total_unit_price },
    });
  }

  console.log(`✅ Updated ${ahsPekerjaan.length} AHS pekerjaan`);

  // Also sync to DRAFT RAB items that use these pekerjaan
  for (const pekerjaan of ahsPekerjaan) {
    await syncMasterDataToDraftRABs(ctx, pekerjaan.id);
  }
}
