import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
} from "~/server/api/trpc";
import {
  createMasterSatuanSchema,
  updateMasterSatuanSchema,
  createMasterSumberSchema,
  updateMasterSumberSchema,
  createMasterResourceSchema,
  updateMasterResourceSchema,
  createMasterKategoriPekerjaanSchema,
  updateMasterKategoriPekerjaanSchema,
  createMasterPekerjaanSchema,
  updateMasterPekerjaanSchema,
  createAHSComponentSchema,
  updateAHSComponentSchema,
} from "~/lib/validations";
import { calculateAHSUnitPrice } from "~/lib/calculations";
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

export const masterDataRouter = createTRPCRouter({
  // ==========================================
  // 1. MASTER SATUAN
  // ==========================================
  getSatuanAll: protectedProcedure.query(async ({ ctx }) => {
    return await ctx.db.masterSatuan.findMany({
      orderBy: { name: "asc" },
    });
  }),

  getSatuanById: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const satuan = await ctx.db.masterSatuan.findUnique({
        where: { id: input.id },
      });

      if (!satuan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Satuan tidak ditemukan",
        });
      }

      return satuan;
    }),

  createSatuan: atasanOnlyProcedure
    .input(createMasterSatuanSchema)
    .mutation(async ({ ctx, input }) => {
      const satuan = await ctx.db.masterSatuan.create({
        data: input,
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_SATUAN",
          description: `Membuat satuan: ${satuan.name} (${satuan.symbol})`,
          details_after: satuan,
        },
      });

      return satuan;
    }),

  updateSatuan: atasanOnlyProcedure
    .input(updateMasterSatuanSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      const existing = await ctx.db.masterSatuan.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Satuan tidak ditemukan",
        });
      }

      const updated = await ctx.db.masterSatuan.update({
        where: { id },
        data,
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_SATUAN",
          description: `Mengubah satuan: ${updated.name}`,
          details_before: existing,
          details_after: updated,
        },
      });

      return updated;
    }),

  deleteSatuan: atasanOnlyProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const satuan = await ctx.db.masterSatuan.findUnique({
        where: { id: input.id },
      });

      if (!satuan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Satuan tidak ditemukan",
        });
      }

      // Check dependencies
      const [resourceCount, pekerjaanCount] = await Promise.all([
        ctx.db.masterResource.count({
          where: { satuan_id: input.id },
        }),
        ctx.db.masterPekerjaan.count({
          where: { satuan_id: input.id },
        }),
      ]);

      const totalDeps = resourceCount + pekerjaanCount;

      if (totalDeps > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Tidak dapat menghapus. Digunakan oleh ${resourceCount} resource dan ${pekerjaanCount} pekerjaan.`,
        });
      }

      await ctx.db.masterSatuan.delete({
        where: { id: input.id },
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "DELETE_SATUAN",
          description: `Menghapus satuan: ${satuan.name}`,
          details_before: satuan,
        },
      });

      return { message: "Satuan berhasil dihapus" };
    }),

  // ==========================================
  // 2. MASTER SUMBER
  // ==========================================
  getSumberAll: protectedProcedure.query(async ({ ctx }) => {
    return await ctx.db.masterSumber.findMany({
      orderBy: { name: "asc" },
    });
  }),

  getSumberById: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const sumber = await ctx.db.masterSumber.findUnique({
        where: { id: input.id },
      });

      if (!sumber) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Sumber tidak ditemukan",
        });
      }

      return sumber;
    }),

  createSumber: atasanOnlyProcedure
    .input(createMasterSumberSchema)
    .mutation(async ({ ctx, input }) => {
      const sumber = await ctx.db.masterSumber.create({
        data: input,
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_SUMBER",
          description: `Membuat sumber: ${sumber.name}`,
          details_after: sumber,
        },
      });

      return sumber;
    }),

  updateSumber: atasanOnlyProcedure
    .input(updateMasterSumberSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      const existing = await ctx.db.masterSumber.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Sumber tidak ditemukan",
        });
      }

      const updated = await ctx.db.masterSumber.update({
        where: { id },
        data,
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_SUMBER",
          description: `Mengubah sumber: ${updated.name}`,
          details_before: existing,
          details_after: updated,
        },
      });

      return updated;
    }),

  deleteSumber: atasanOnlyProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const sumber = await ctx.db.masterSumber.findUnique({
        where: { id: input.id },
      });

      if (!sumber) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Sumber tidak ditemukan",
        });
      }

      // Check dependencies
      const resourceCount = await ctx.db.masterResource.count({
        where: { sumber_id: input.id },
      });

      if (resourceCount > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Tidak dapat menghapus. Digunakan oleh ${resourceCount} resource.`,
        });
      }

      await ctx.db.masterSumber.delete({
        where: { id: input.id },
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "DELETE_SUMBER",
          description: `Menghapus sumber: ${sumber.name}`,
          details_before: sumber,
        },
      });

      return { message: "Sumber berhasil dihapus" };
    }),

  // ==========================================
  // 3. MASTER RESOURCE (Upah/Bahan/Alat)
  // ==========================================
  getResourceAll: protectedProcedure
    .input(
      z.object({
        type: z.enum(["UPAH", "BAHAN", "ALAT"]).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return await ctx.db.masterResource.findMany({
        where: input.type ? { type: input.type } : undefined,
        include: {
          satuan: true,
          sumber: true,
        },
        orderBy: { name: "asc" },
      });
    }),

  getResourceById: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const resource = await ctx.db.masterResource.findUnique({
        where: { id: input.id },
        include: {
          satuan: true,
          sumber: true,
        },
      });

      if (!resource) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Resource tidak ditemukan",
        });
      }

      return resource;
    }),

  createResource: atasanOnlyProcedure
    .input(createMasterResourceSchema)
    .mutation(async ({ ctx, input }) => {
      const resource = await ctx.db.masterResource.create({
        data: input,
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_RESOURCE",
          description: `Membuat resource ${resource.type}: ${resource.name}`,
          details_after: resource,
        },
      });

      return resource;
    }),

  updateResource: atasanOnlyProcedure
    .input(updateMasterResourceSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      const existing = await ctx.db.masterResource.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Resource tidak ditemukan",
        });
      }

      const updated = await ctx.db.masterResource.update({
        where: { id },
        data,
      });

      // If price changed, check affected pekerjaan with AHS
      if (data.price !== undefined) {
        const affectedPekerjaan = await ctx.db.aHSComponent.findMany({
          where: { resource_id: id },
          include: {
            pekerjaan: true,
          },
        });

        if (affectedPekerjaan.length > 0) {
          // Recalculate all affected pekerjaan
          for (const comp of affectedPekerjaan) {
            await recalculatePekerjaanUnitPrice(ctx, comp.pekerjaan_id);
          }
        }
      }

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_RESOURCE",
          description: `Mengubah resource: ${updated.name}`,
          details_before: existing,
          details_after: updated,
        },
      });

      return updated;
    }),

  deleteResource: atasanOnlyProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const resource = await ctx.db.masterResource.findUnique({
        where: { id: input.id },
      });

      if (!resource) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Resource tidak ditemukan",
        });
      }

      // Check dependencies
      const ahsCount = await ctx.db.aHSComponent.count({
        where: { resource_id: input.id },
      });

      if (ahsCount > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Tidak dapat menghapus. Digunakan oleh ${ahsCount} komponen AHS.`,
        });
      }

      await ctx.db.masterResource.delete({
        where: { id: input.id },
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "DELETE_RESOURCE",
          description: `Menghapus resource: ${resource.name}`,
          details_before: resource,
        },
      });

      return { message: "Resource berhasil dihapus" };
    }),

  // ==========================================
  // 4. MASTER KATEGORI PEKERJAAN
  // ==========================================
  getKategoriPekerjaanAll: protectedProcedure.query(async ({ ctx }) => {
    return await ctx.db.masterKategoriPekerjaan.findMany({
      orderBy: { name: "asc" },
    });
  }),

  getKategoriPekerjaanById: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const kategori = await ctx.db.masterKategoriPekerjaan.findUnique({
        where: { id: input.id },
      });

      if (!kategori) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Kategori pekerjaan tidak ditemukan",
        });
      }

      return kategori;
    }),

  createKategoriPekerjaan: atasanOnlyProcedure
    .input(createMasterKategoriPekerjaanSchema)
    .mutation(async ({ ctx, input }) => {
      const kategori = await ctx.db.masterKategoriPekerjaan.create({
        data: input,
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_KATEGORI_PEKERJAAN",
          description: `Membuat kategori pekerjaan: ${kategori.name}`,
          details_after: kategori,
        },
      });

      return kategori;
    }),

  updateKategoriPekerjaan: atasanOnlyProcedure
    .input(updateMasterKategoriPekerjaanSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      const existing = await ctx.db.masterKategoriPekerjaan.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Kategori pekerjaan tidak ditemukan",
        });
      }

      const updated = await ctx.db.masterKategoriPekerjaan.update({
        where: { id },
        data,
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_KATEGORI_PEKERJAAN",
          description: `Mengubah kategori pekerjaan: ${updated.name}`,
          details_before: existing,
          details_after: updated,
        },
      });

      return updated;
    }),

  deleteKategoriPekerjaan: atasanOnlyProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const kategori = await ctx.db.masterKategoriPekerjaan.findUnique({
        where: { id: input.id },
      });

      if (!kategori) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Kategori pekerjaan tidak ditemukan",
        });
      }

      // Check dependencies
      const pekerjaanCount = await ctx.db.masterPekerjaan.count({
        where: { kategori_id: input.id },
      });

      if (pekerjaanCount > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Tidak dapat menghapus. Digunakan oleh ${pekerjaanCount} pekerjaan.`,
        });
      }

      await ctx.db.masterKategoriPekerjaan.delete({
        where: { id: input.id },
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "DELETE_KATEGORI_PEKERJAAN",
          description: `Menghapus kategori pekerjaan: ${kategori.name}`,
          details_before: kategori,
        },
      });

      return { message: "Kategori pekerjaan berhasil dihapus" };
    }),

  // ==========================================
  // 5. MASTER PEKERJAAN
  // ==========================================
  getPekerjaanAll: protectedProcedure.query(async ({ ctx }) => {
    return await ctx.db.masterPekerjaan.findMany({
      include: {
        kategori: true,
        satuan: true,
        ahs_components: {
          include: {
            resource: {
              include: {
                satuan: true,
              },
            },
          },
          orderBy: { sort_order: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });
  }),

  getPekerjaanById: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const pekerjaan = await ctx.db.masterPekerjaan.findUnique({
        where: { id: input.id },
        include: {
          kategori: true,
          satuan: true,
          ahs_components: {
            include: {
              resource: {
                include: {
                  satuan: true,
                  sumber: true,
                },
              },
            },
            orderBy: { sort_order: "asc" },
          },
        },
      });

      if (!pekerjaan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Pekerjaan tidak ditemukan",
        });
      }

      // Calculate AHS breakdown if calculation_type is AHS
      let ahsBreakdown = null;
      if (pekerjaan.calculation_type === "AHS" && pekerjaan.ahs_components.length > 0) {
        ahsBreakdown = calculateAHSUnitPrice(
          pekerjaan.ahs_components.map((comp) => ({
            resource: {
              type: comp.resource.type,
              price: comp.resource.price,
            },
            coefficient: comp.coefficient,
          }))
        );
      }

      return { ...pekerjaan, ahsBreakdown };
    }),

  createPekerjaan: atasanOnlyProcedure
    .input(createMasterPekerjaanSchema)
    .mutation(async ({ ctx, input }) => {
      const pekerjaan = await ctx.db.masterPekerjaan.create({
        data: input,
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_PEKERJAAN",
          description: `Membuat pekerjaan: ${pekerjaan.name}`,
          details_after: pekerjaan,
        },
      });

      return pekerjaan;
    }),

  updatePekerjaan: atasanOnlyProcedure
    .input(updateMasterPekerjaanSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      const existing = await ctx.db.masterPekerjaan.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Pekerjaan tidak ditemukan",
        });
      }

      const updated = await ctx.db.masterPekerjaan.update({
        where: { id },
        data,
      });

      // Sync changes to DRAFT RAB items
      const syncedCount = await syncMasterDataToDraftRABs(ctx, id);

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_PEKERJAAN",
          description: `Mengubah pekerjaan: ${updated.name}. Sync ke ${syncedCount} RAB DRAFT.`,
          details_before: existing,
          details_after: updated,
        },
      });

      return updated;
    }),

  deletePekerjaan: atasanOnlyProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const pekerjaan = await ctx.db.masterPekerjaan.findUnique({
        where: { id: input.id },
      });

      if (!pekerjaan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Pekerjaan tidak ditemukan",
        });
      }

      // Check dependencies (only external usage, not internal components)
      const rabCount = await ctx.db.rABItem.count({
        where: { pekerjaan_id: input.id },
      });

      if (rabCount > 0) {
        // Get unique project count for better info
        const projects = await ctx.db.rABItem.findMany({
          where: { pekerjaan_id: input.id },
          select: { project_id: true },
          distinct: ['project_id'],
        });

        const projectCount = projects.length;

        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Tidak dapat menghapus. Digunakan oleh ${rabCount} RAB items di ${projectCount} proyek.`,
        });
      }

      // Delete pekerjaan (AHS components will cascade delete automatically)
      await ctx.db.masterPekerjaan.delete({
        where: { id: input.id },
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "DELETE_PEKERJAAN",
          description: `Menghapus pekerjaan: ${pekerjaan.name}`,
          details_before: pekerjaan,
        },
      });

      return { message: "Pekerjaan berhasil dihapus" };
    }),

  // ==========================================
  // 6. AHS COMPONENTS
  // ==========================================
  getAHSComponentsByPekerjaan: protectedProcedure
    .input(z.object({ pekerjaan_id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      return await ctx.db.aHSComponent.findMany({
        where: { pekerjaan_id: input.pekerjaan_id },
        include: {
          resource: {
            include: {
              satuan: true,
              sumber: true,
            },
          },
        },
        orderBy: { sort_order: "asc" },
      });
    }),

  createAHSComponent: atasanOnlyProcedure
    .input(createAHSComponentSchema)
    .mutation(async ({ ctx, input }) => {
      const component = await ctx.db.aHSComponent.create({
        data: input,
      });

      // NO auto-recalculate - user must click "Simpan & Hitung" manually
      // This prevents unwanted table updates when user just previews changes

      try {
        await ctx.db.activityLog.create({
          data: {
            user_id: ctx.session.user.id,
            activity_type: "CREATE_AHS_COMPONENT",
            description: `Menambah komponen AHS untuk pekerjaan`,
            details_after: component,
          },
        });
      } catch (logError) {
        console.warn("Failed to create activity log (non-critical):", logError);
      }

      return component;
    }),

  updateAHSComponent: atasanOnlyProcedure
    .input(updateAHSComponentSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      const existing = await ctx.db.aHSComponent.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Komponen AHS tidak ditemukan",
        });
      }

      const updated = await ctx.db.aHSComponent.update({
        where: { id },
        data,
      });

      // NO auto-recalculate - user must click "Simpan & Hitung" manually

      try {
        await ctx.db.activityLog.create({
          data: {
            user_id: ctx.session.user.id,
            activity_type: "UPDATE_AHS_COMPONENT",
            description: `Mengubah komponen AHS`,
            details_before: existing,
            details_after: updated,
          },
        });
      } catch (logError) {
        console.warn("Failed to create activity log (non-critical):", logError);
      }

      return updated;
    }),

  deleteAHSComponent: atasanOnlyProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const component = await ctx.db.aHSComponent.findUnique({
        where: { id: input.id },
      });

      if (!component) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Komponen AHS tidak ditemukan",
        });
      }

      const pekerjaanId = component.pekerjaan_id;

      await ctx.db.aHSComponent.delete({
        where: { id: input.id },
      });

      // NO auto-recalculate - user must click "Simpan & Hitung" manually

      try {
        await ctx.db.activityLog.create({
          data: {
            user_id: ctx.session.user.id,
            activity_type: "DELETE_AHS_COMPONENT",
            description: `Menghapus komponen AHS`,
            details_before: component,
          },
        });
      } catch (logError) {
        console.warn("Failed to create activity log (non-critical):", logError);
      }

      return { message: "Komponen AHS berhasil dihapus" };
    }),

  recalculateUnitPrice: atasanOnlyProcedure
    .input(z.object({ pekerjaan_id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const pekerjaan = await ctx.db.masterPekerjaan.findUnique({
        where: { id: input.pekerjaan_id },
      });

      if (!pekerjaan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Pekerjaan tidak ditemukan",
        });
      }

      if (pekerjaan.calculation_type !== "AHS") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Hanya pekerjaan dengan tipe AHS yang dapat dihitung ulang",
        });
      }

      const newUnitPrice = await recalculatePekerjaanUnitPrice(ctx, input.pekerjaan_id);

      // Sync price change to DRAFT RAB items
      const syncedCount = await syncMasterDataToDraftRABs(ctx, input.pekerjaan_id);

      // Activity log (optional - skip if error to not block recalculation)
      try {
        await ctx.db.activityLog.create({
          data: {
            user_id: ctx.session.user.id,
            activity_type: "RECALCULATE_UNIT_PRICE",
            description: `Menghitung ulang harga satuan pekerjaan: ${pekerjaan.name}. Sync ke ${syncedCount} RAB DRAFT.`,
            details_before: { unit_price: pekerjaan.unit_price },
            details_after: { unit_price: newUnitPrice },
          },
        });
      } catch (logError) {
        console.warn("Failed to create activity log (non-critical):", logError);
      }

      return { unit_price: newUnitPrice, synced_count: syncedCount };
    }),
});

// ==========================================
// HELPER FUNCTION: RECALCULATE PEKERJAAN UNIT PRICE
// ==========================================
async function recalculatePekerjaanUnitPrice(
  ctx: any,
  pekerjaanId: string
): Promise<number> {
  const pekerjaan = await ctx.db.masterPekerjaan.findUnique({
    where: { id: pekerjaanId },
    include: {
      ahs_components: {
        include: {
          resource: true,
        },
      },
    },
  });

  if (!pekerjaan || pekerjaan.calculation_type !== "AHS") {
    return 0;
  }

  // Get jasa kontraktor percentage from settings
  const jasaSetting = await ctx.db.systemSettings.findUnique({
    where: { key: "jasa_kontraktor_percentage" },
  });
  const jasaPercentage = jasaSetting ? parseFloat(jasaSetting.value) : 10;

  // Calculate unit price from AHS components (including jasa kontraktor)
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

  // Update pekerjaan with new unit price (subtotal + jasa kontraktor)
  await ctx.db.masterPekerjaan.update({
    where: { id: pekerjaanId },
    data: { unit_price: breakdown.total_unit_price },
  });

  return breakdown.total_unit_price;
}

