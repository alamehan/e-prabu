import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
} from "~/server/api/trpc";
import {
  createRABItemSchema,
  updateRABItemSchema,
  createVolumeDetailSchema,
  updateVolumeDetailSchema,
} from "~/lib/validations";
import {
  calculateJumlahVolume,
  calculateTotalVolume,
  calculateJumlahBiaya,
  calculateRABTotals,
} from "~/lib/calculations";

export const rabRouter = createTRPCRouter({
  // ==========================================
  // 1. GET ITEMS BY PROJECT
  // ==========================================
  getItemsByProject: protectedProcedure
    .input(z.object({ project_id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      return await ctx.db.rABItem.findMany({
        where: {
          project_id: input.project_id,
        },
        include: {
          volume_details: {
            orderBy: {
              sort_order: "asc",
            },
          },
          pekerjaan: {
            include: {
              satuan: true,
            },
          },
        },
        orderBy: {
          sort_order: "asc",
        },
      });
    }),

  // ==========================================
  // 2. CREATE RAB ITEM
  // ==========================================
  createItem: protectedProcedure
    .input(createRABItemSchema)
    .mutation(async ({ ctx, input }) => {
      // Get project to check status and ownership
      const project = await ctx.db.project.findUnique({
        where: { id: input.project_id },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Project must be DRAFT
      if (project.status !== "DRAFT") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "RAB hanya dapat ditambahkan pada proyek dengan status DRAFT",
        });
      }

      // User must be owner
      if (project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk menambahkan RAB pada proyek ini",
        });
      }

      // Create RAB item
      const rabItem = await ctx.db.rABItem.create({
        data: {
          ...input,
          volume_total: 0,
          jumlah_biaya: 0,
        },
      });

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_RAB_ITEM",
          description: `Menambah item RAB: ${rabItem.uraian_pekerjaan}`,
          details_after: rabItem,
        },
      });

      return rabItem;
    }),

  // ==========================================
  // 3. UPDATE RAB ITEM
  // ==========================================
  updateItem: protectedProcedure
    .input(updateRABItemSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      // Get existing RAB item with project
      const existingItem = await ctx.db.rABItem.findUnique({
        where: { id },
        include: {
          project: true,
        },
      });

      if (!existingItem) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Item RAB tidak ditemukan",
        });
      }

      // Project must be DRAFT
      if (existingItem.project.status !== "DRAFT") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "RAB hanya dapat diubah pada proyek dengan status DRAFT",
        });
      }

      // User must be owner
      if (existingItem.project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk mengubah RAB pada proyek ini",
        });
      }

      // Update RAB item
      const updatedItem = await ctx.db.rABItem.update({
        where: { id },
        data,
      });

      // If harga_satuan changed, recalculate jumlah_biaya and project total
      if (data.harga_satuan !== undefined) {
        const newJumlahBiaya = calculateJumlahBiaya(
          data.harga_satuan,
          updatedItem.volume_total
        );

        await ctx.db.rABItem.update({
          where: { id },
          data: { jumlah_biaya: newJumlahBiaya },
        });

        // Recalculate project total
        await recalculateProjectTotal(ctx, existingItem.project_id);
      }

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_RAB_ITEM",
          description: `Mengubah item RAB: ${updatedItem.uraian_pekerjaan}`,
          details_before: existingItem,
          details_after: updatedItem,
        },
      });

      return updatedItem;
    }),

  // ==========================================
  // 4. DELETE RAB ITEM
  // ==========================================
  deleteItem: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      // Get RAB item with project
      const rabItem = await ctx.db.rABItem.findUnique({
        where: { id: input.id },
        include: {
          project: true,
        },
      });

      if (!rabItem) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Item RAB tidak ditemukan",
        });
      }

      // Project must be DRAFT
      if (rabItem.project.status !== "DRAFT") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "RAB hanya dapat dihapus pada proyek dengan status DRAFT",
        });
      }

      // User must be owner
      if (rabItem.project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk menghapus RAB pada proyek ini",
        });
      }

      const projectId = rabItem.project_id;

      // Delete RAB item (volume details will cascade)
      await ctx.db.rABItem.delete({
        where: { id: input.id },
      });

      // Recalculate project total
      await recalculateProjectTotal(ctx, projectId);

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "DELETE_RAB_ITEM",
          description: `Menghapus item RAB: ${rabItem.uraian_pekerjaan}`,
          details_before: rabItem,
        },
      });

      return { message: "Item RAB berhasil dihapus" };
    }),

  // ==========================================
  // 5. ADD VOLUME DETAIL
  // ==========================================
  addVolumeDetail: protectedProcedure
    .input(createVolumeDetailSchema)
    .mutation(async ({ ctx, input }) => {
      // Get RAB item with project
      const rabItem = await ctx.db.rABItem.findUnique({
        where: { id: input.rab_item_id },
        include: {
          project: true,
        },
      });

      if (!rabItem) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Item RAB tidak ditemukan",
        });
      }

      // Project must be DRAFT
      if (rabItem.project.status !== "DRAFT") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Volume detail hanya dapat ditambahkan pada proyek dengan status DRAFT",
        });
      }

      // User must be owner
      if (rabItem.project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk menambahkan volume detail pada proyek ini",
        });
      }

      // Use transaction for multi-step update
      const result = await ctx.db.$transaction(async (tx) => {
        // Calculate jumlah_volume
        const jumlah_volume = calculateJumlahVolume(input.jumlah, input.volume);

        // Create volume detail
        const volumeDetail = await tx.volumeDetail.create({
          data: {
            ...input,
            jumlah_volume,
          },
        });

        // Recalculate RAB item totals
        await recalculateRABItemTotals(tx, input.rab_item_id);

        // Recalculate project total
        await recalculateProjectTotalTx(tx, rabItem.project_id);

        return volumeDetail;
      });

      return result;
    }),

  // ==========================================
  // 6. UPDATE VOLUME DETAIL
  // ==========================================
  updateVolumeDetail: protectedProcedure
    .input(updateVolumeDetailSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      // Get existing volume detail with RAB item and project
      const existingDetail = await ctx.db.volumeDetail.findUnique({
        where: { id },
        include: {
          rab_item: {
            include: {
              project: true,
            },
          },
        },
      });

      if (!existingDetail) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Volume detail tidak ditemukan",
        });
      }

      // Project must be DRAFT
      if (existingDetail.rab_item.project.status !== "DRAFT") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Volume detail hanya dapat diubah pada proyek dengan status DRAFT",
        });
      }

      // User must be owner
      if (existingDetail.rab_item.project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk mengubah volume detail pada proyek ini",
        });
      }

      // Use transaction for multi-step update
      const result = await ctx.db.$transaction(async (tx) => {
        // Recalculate jumlah_volume if jumlah or volume changed
        let updatedData: typeof data & { jumlah_volume?: number } = { ...data };
        if (data.jumlah !== undefined || data.volume !== undefined) {
          const jumlah = data.jumlah ?? Number(existingDetail.jumlah);
          const volume = data.volume ?? Number(existingDetail.volume);
          updatedData.jumlah_volume = calculateJumlahVolume(jumlah, volume);
        }

        // Update volume detail
        const updatedDetail = await tx.volumeDetail.update({
          where: { id },
          data: updatedData,
        });

        // Recalculate RAB item totals
        await recalculateRABItemTotals(tx, existingDetail.rab_item_id);

        // Recalculate project total
        await recalculateProjectTotalTx(tx, existingDetail.rab_item.project_id);

        return updatedDetail;
      });

      return result;
    }),

  // ==========================================
  // 7. DELETE VOLUME DETAIL
  // ==========================================
  deleteVolumeDetail: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      // Get volume detail with RAB item and project
      const volumeDetail = await ctx.db.volumeDetail.findUnique({
        where: { id: input.id },
        include: {
          rab_item: {
            include: {
              project: true,
            },
          },
        },
      });

      if (!volumeDetail) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Volume detail tidak ditemukan",
        });
      }

      // Project must be DRAFT
      if (volumeDetail.rab_item.project.status !== "DRAFT") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Volume detail hanya dapat dihapus pada proyek dengan status DRAFT",
        });
      }

      // User must be owner
      if (volumeDetail.rab_item.project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk menghapus volume detail pada proyek ini",
        });
      }

      const rabItemId = volumeDetail.rab_item_id;
      const projectId = volumeDetail.rab_item.project_id;

      // Use transaction for multi-step update
      await ctx.db.$transaction(async (tx) => {
        // Delete volume detail
        await tx.volumeDetail.delete({
          where: { id: input.id },
        });

        // Recalculate RAB item totals
        await recalculateRABItemTotals(tx, rabItemId);

        // Recalculate project total
        await recalculateProjectTotalTx(tx, projectId);
      });

      return { message: "Volume detail berhasil dihapus" };
    }),

  // ==========================================
  // 8. GET RAB TOTALS
  // ==========================================
  getRABTotals: protectedProcedure
    .input(z.object({ project_id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      // Get all RAB items for project
      const rabItems = await ctx.db.rABItem.findMany({
        where: {
          project_id: input.project_id,
        },
        select: {
          jumlah_biaya: true,
        },
      });

      // Get PPN percentage from SystemSettings
      const ppnSetting = await ctx.db.systemSettings.findUnique({
        where: { key: "ppn_percentage" },
      });

      const ppn_percentage = ppnSetting ? parseFloat(ppnSetting.value) : 11;

      // Calculate totals
      const totals = calculateRABTotals(rabItems, ppn_percentage);

      return totals;
    }),
});

// ==========================================
// HELPER FUNCTIONS
// ==========================================

/**
 * Recalculate RAB item volume_total and jumlah_biaya
 */
async function recalculateRABItemTotals(
  tx: any,
  rabItemId: string
): Promise<void> {
  // Get all volume details for this RAB item
  const volumeDetails = await tx.volumeDetail.findMany({
    where: { rab_item_id: rabItemId },
    select: { jumlah_volume: true },
  });

  // Calculate total volume
  const volume_total = calculateTotalVolume(volumeDetails);

  // Get RAB item to get harga_satuan
  const rabItem = await tx.rABItem.findUnique({
    where: { id: rabItemId },
    select: { harga_satuan: true },
  });

  if (!rabItem) return;

  // Calculate jumlah_biaya
  const jumlah_biaya = calculateJumlahBiaya(rabItem.harga_satuan, volume_total);

  // Update RAB item
  await tx.rABItem.update({
    where: { id: rabItemId },
    data: {
      volume_total,
      jumlah_biaya,
    },
  });
}

/**
 * Recalculate project total_rab_value (transaction version)
 */
async function recalculateProjectTotalTx(
  tx: any,
  projectId: string
): Promise<void> {
  // Get all RAB items for project
  const rabItems = await tx.rABItem.findMany({
    where: { project_id: projectId },
    select: { jumlah_biaya: true },
  });

  // Get PPN percentage
  const ppnSetting = await tx.systemSettings.findUnique({
    where: { key: "ppn_percentage" },
  });

  const ppn_percentage = ppnSetting ? parseFloat(ppnSetting.value) : 11;

  // Calculate grand total
  const { grand_total } = calculateRABTotals(rabItems, ppn_percentage);

  // Update project
  await tx.project.update({
    where: { id: projectId },
    data: { total_rab_value: grand_total },
  });
}

/**
 * Recalculate project total_rab_value (non-transaction version)
 */
async function recalculateProjectTotal(
  ctx: any,
  projectId: string
): Promise<void> {
  // Get all RAB items for project
  const rabItems = await ctx.db.rABItem.findMany({
    where: { project_id: projectId },
    select: { jumlah_biaya: true },
  });

  // Get PPN percentage
  const ppnSetting = await ctx.db.systemSettings.findUnique({
    where: { key: "ppn_percentage" },
  });

  const ppn_percentage = ppnSetting ? parseFloat(ppnSetting.value) : 11;

  // Calculate grand total
  const { grand_total } = calculateRABTotals(rabItems, ppn_percentage);

  // Update project
  await ctx.db.project.update({
    where: { id: projectId },
    data: { total_rab_value: grand_total },
  });
}
