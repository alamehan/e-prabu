import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
} from "~/server/api/trpc";
import { updateSettingsSchema } from "~/lib/validations";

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

      // Activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_SETTINGS",
          description: "Mengubah sistem settings",
          details_before: existingObject,
          details_after: newSettingsObject,
        },
      });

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
// HELPER FUNCTION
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
