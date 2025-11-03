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

      // If pekerjaan_id is provided, fetch master data for snapshot
      // DRAFT projects keep pekerjaan_id for relational sync
      if (input.pekerjaan_id) {
        const masterPekerjaan = await ctx.db.masterPekerjaan.findUnique({
          where: { id: input.pekerjaan_id },
          include: {
            satuan: true,
          },
        });

        if (!masterPekerjaan) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Pekerjaan master tidak ditemukan",
          });
        }

        // Create RAB item with master data snapshot + keep relational link for DRAFT
        const rabItem = await ctx.db.rABItem.create({
          data: {
            project_id: input.project_id,
            pekerjaan_id: input.pekerjaan_id, // Keep relational for DRAFT
            uraian_pekerjaan: masterPekerjaan.name, // Snapshot
            harga_satuan: masterPekerjaan.unit_price, // Snapshot
            satuan: masterPekerjaan.satuan?.symbol || "", // Snapshot
            kategori_rab: input.kategori_rab,
            sort_order: input.sort_order || 0,
            volume_total: 0,
            jumlah_biaya: 0,
          },
        });

        await ctx.db.activityLog.create({
          data: {
            user_id: ctx.session.user.id,
            activity_type: "CREATE_RAB_ITEM",
            description: `Menambah item RAB dari master: ${rabItem.uraian_pekerjaan}`,
            details_after: rabItem,
          },
        });

        return rabItem;
      }

      // Manual entry (no pekerjaan_id)
      const rabItem = await ctx.db.rABItem.create({
        data: {
          ...input,
          volume_total: 0,
          jumlah_biaya: 0,
        },
      });

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_RAB_ITEM",
          description: `Menambah item RAB manual: ${rabItem.uraian_pekerjaan}`,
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

      // If harga_satuan or volume_total or jumlah_biaya changed, recalculate project total
      if (data.harga_satuan !== undefined || data.volume_total !== undefined || data.jumlah_biaya !== undefined) {
        // If harga_satuan changed, recalculate jumlah_biaya
        if (data.harga_satuan !== undefined) {
          const newJumlahBiaya = calculateJumlahBiaya(
            data.harga_satuan,
            updatedItem.volume_total
          );

          await ctx.db.rABItem.update({
            where: { id },
            data: { jumlah_biaya: newJumlahBiaya },
          });
        }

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
  // 8. BULK UPDATE VOLUME DETAILS FOR ITEM
  // ==========================================
  updateVolumeDetailsForItem: protectedProcedure
    .input(z.object({
      rab_item_id: z.string().cuid(),
      volume_details: z.array(z.object({
        keterangan: z.string().optional().default(""),
        jumlah: z.number().default(0),
        volume: z.number().default(0),
        jumlah_volume: z.number().default(0),
      })),
    }))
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
          message: "Volume detail hanya dapat diubah pada proyek dengan status DRAFT",
        });
      }

      // User must be owner
      if (rabItem.project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk mengubah volume detail pada proyek ini",
        });
      }

      // Use transaction for bulk update
      await ctx.db.$transaction(async (tx) => {
        // 1. Delete all existing volume details for this RAB item
        await tx.volumeDetail.deleteMany({
          where: { rab_item_id: input.rab_item_id },
        });

        // 2. Create new volume details
        if (input.volume_details.length > 0) {
          await tx.volumeDetail.createMany({
            data: input.volume_details.map((detail, index) => ({
              rab_item_id: input.rab_item_id,
              keterangan: detail.keterangan || "",
              jumlah: detail.jumlah || 0,
              volume: detail.volume || 0,
              jumlah_volume: detail.jumlah_volume || 0,
              sort_order: index,
            })),
          });
        }

        // 3. Recalculate RAB item totals
        await recalculateRABItemTotals(tx, input.rab_item_id);

        // 4. Recalculate project total
        await recalculateProjectTotalTx(tx, rabItem.project_id);
      });

      return { message: "Volume detail berhasil diperbarui" };
    }),

  // ==========================================
  // 9. GET RAB TOTALS
  // ==========================================
  getRABTotals: protectedProcedure
    .input(z.object({ project_id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      // Get project to check status and frozen tax values
      const project = await ctx.db.project.findUnique({
        where: { id: input.project_id },
        select: {
          status: true,
          ppn_percentage: true,
          jasa_kontraktor_percentage: true,
        },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Get all RAB items for project
      const rabItems = await ctx.db.rABItem.findMany({
        where: {
          project_id: input.project_id,
        },
        select: {
          jumlah_biaya: true,
        },
      });

      // Determine PPN percentage:
      // - DRAFT: Use live settings (can change)
      // - Non-DRAFT: Use frozen values (document integrity)
      let ppn_percentage: number;
      if (project.status === "DRAFT") {
        const ppnSetting = await ctx.db.systemSettings.findUnique({
          where: { key: "ppn_percentage" },
        });
        ppn_percentage = ppnSetting ? parseFloat(ppnSetting.value) : 11;
      } else {
        ppn_percentage = project.ppn_percentage ? Number(project.ppn_percentage) : 11;
      }

      // Calculate totals
      const totals = calculateRABTotals(rabItems, ppn_percentage);

      return totals;
    }),

  // ==========================================
  // 10. BULK UPDATE CATEGORY
  // ==========================================
  bulkUpdateCategory: protectedProcedure
    .input(
      z.object({
        project_id: z.string().cuid(),
        old_category: z.string(),
        new_category: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Verify user owns the project or is Atasan
      const project = await ctx.db.project.findUnique({
        where: { id: input.project_id },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      const isAtasan = ctx.session.user.role.name === "Atasan";
      if (!isAtasan && project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses ke proyek ini",
        });
      }

      // Only allow updates for DRAFT projects
      if (project.status !== "DRAFT") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Kategori hanya dapat diubah untuk proyek dengan status DRAFT",
        });
      }

      // Update all RAB items with the old category to new category
      const result = await ctx.db.rABItem.updateMany({
        where: {
          project_id: input.project_id,
          kategori_rab: input.old_category,
        },
        data: {
          kategori_rab: input.new_category,
        },
      });

      return {
        success: true,
        updated_count: result.count,
      };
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
  // Get project to check status and frozen tax values
  const project = await tx.project.findUnique({
    where: { id: projectId },
    select: {
      status: true,
      ppn_percentage: true,
      jasa_kontraktor_percentage: true,
    },
  });

  if (!project) return;

  // Get all RAB items for project
  const rabItems = await tx.rABItem.findMany({
    where: { project_id: projectId },
    select: { jumlah_biaya: true },
  });

  // Determine PPN percentage:
  // - DRAFT: Use live settings (can change)
  // - Non-DRAFT: Use frozen values (document integrity)
  let ppn_percentage: number;
  if (project.status === "DRAFT") {
    const ppnSetting = await tx.systemSettings.findUnique({
      where: { key: "ppn_percentage" },
    });
    ppn_percentage = ppnSetting ? parseFloat(ppnSetting.value) : 11;
  } else {
    ppn_percentage = project.ppn_percentage ? Number(project.ppn_percentage) : 11;
  }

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
  // Get project to check status and frozen tax values
  const project = await ctx.db.project.findUnique({
    where: { id: projectId },
    select: {
      status: true,
      ppn_percentage: true,
      jasa_kontraktor_percentage: true,
    },
  });

  if (!project) return;

  // Get all RAB items for project
  const rabItems = await ctx.db.rABItem.findMany({
    where: { project_id: projectId },
    select: { jumlah_biaya: true },
  });

  // Determine PPN percentage:
  // - DRAFT: Use live settings (can change)
  // - Non-DRAFT: Use frozen values (document integrity)
  let ppn_percentage: number;
  if (project.status === "DRAFT") {
    const ppnSetting = await ctx.db.systemSettings.findUnique({
      where: { key: "ppn_percentage" },
    });
    ppn_percentage = ppnSetting ? parseFloat(ppnSetting.value) : 11;
  } else {
    ppn_percentage = project.ppn_percentage ? Number(project.ppn_percentage) : 11;
  }

  // Calculate grand total
  const { grand_total } = calculateRABTotals(rabItems, ppn_percentage);

  // Update project
  await ctx.db.project.update({
    where: { id: projectId },
    data: { total_rab_value: grand_total },
  });
}

// ==========================================
// HELPER: FREEZE RAB ITEMS (Status Change)
// ==========================================
// NOTE: This function now just ensures snapshot data is current
// We keep pekerjaan_id intact - freeze is determined by project.status
// DRAFT = sync enabled, Non-DRAFT = sync disabled
export async function freezeRABItems(ctx: any, projectId: string): Promise<void> {
  // Get all RAB items with pekerjaan_id (relational items)
  const rabItems = await ctx.db.rABItem.findMany({
    where: {
      project_id: projectId,
      pekerjaan_id: { not: null },
    },
    include: {
      pekerjaan: {
        include: {
          satuan: true,
        },
      },
    },
  });

  // Ensure snapshot data is up-to-date before freeze
  // Keep pekerjaan_id so it can be re-activated if project returns to DRAFT
  for (const item of rabItems) {
    if (!item.pekerjaan) continue;

    await ctx.db.rABItem.update({
      where: { id: item.id },
      data: {
        // Keep pekerjaan_id intact for potential unfreeze
        uraian_pekerjaan: item.pekerjaan.name,
        harga_satuan: item.pekerjaan.unit_price,
        satuan: item.pekerjaan.satuan?.symbol || item.satuan,
      },
    });
  }
}

// ==========================================
// HELPER: SYNC MASTER DATA TO DRAFT RABS
// ==========================================
// Call this when master pekerjaan data changes
export async function syncMasterDataToDraftRABs(
  ctx: any,
  pekerjaanId: string
): Promise<number> {
  // Get updated master data
  const masterPekerjaan = await ctx.db.masterPekerjaan.findUnique({
    where: { id: pekerjaanId },
    include: {
      satuan: true,
    },
  });

  if (!masterPekerjaan) return 0;

  // Find all DRAFT projects using this pekerjaan
  const draftRABItems = await ctx.db.rABItem.findMany({
    where: {
      pekerjaan_id: pekerjaanId,
      project: {
        status: "DRAFT",
      },
    },
    include: {
      project: true,
    },
  });

  // Update snapshot data for each DRAFT RAB item
  for (const item of draftRABItems) {
    await ctx.db.rABItem.update({
      where: { id: item.id },
      data: {
        uraian_pekerjaan: masterPekerjaan.name,
        harga_satuan: masterPekerjaan.unit_price,
        satuan: masterPekerjaan.satuan?.symbol || item.satuan,
      },
    });

    // Recalculate jumlah_biaya
    const updatedItem = await ctx.db.rABItem.findUnique({
      where: { id: item.id },
      include: {
        volume_details: true,
      },
    });

    if (updatedItem) {
      const volume_total = calculateTotalVolume(updatedItem.volume_details);
      const jumlah_biaya = calculateJumlahBiaya(
        updatedItem.harga_satuan,
        volume_total
      );

      await ctx.db.rABItem.update({
        where: { id: item.id },
        data: {
          volume_total,
          jumlah_biaya,
        },
      });

      // Recalculate project total
      await recalculateProjectTotal(ctx, item.project_id);
    }
  }

  return draftRABItems.length;
}

// ==========================================
// HELPER: SYNC PROJECT RAB ITEMS (Unfreeze)
// ==========================================
// Call this when project is rejected and returns to DRAFT
// Syncs all RAB items with their master data to catch up with changes during freeze
export async function syncProjectRABItemsWithMaster(
  ctx: any,
  projectId: string
): Promise<number> {
  // Get project to verify it's DRAFT
  const project = await ctx.db.project.findUnique({
    where: { id: projectId },
  });

  if (!project || project.status !== "DRAFT") {
    return 0; // Only sync DRAFT projects
  }

  // Get all RAB items with pekerjaan_id
  const rabItems = await ctx.db.rABItem.findMany({
    where: {
      project_id: projectId,
      pekerjaan_id: { not: null },
    },
  });

  let syncedCount = 0;

  // Sync each item with its master data
  for (const item of rabItems) {
    if (!item.pekerjaan_id) continue;

    const masterPekerjaan = await ctx.db.masterPekerjaan.findUnique({
      where: { id: item.pekerjaan_id },
      include: {
        satuan: true,
      },
    });

    if (!masterPekerjaan) continue;

    // Update snapshot data with current master data
    await ctx.db.rABItem.update({
      where: { id: item.id },
      data: {
        uraian_pekerjaan: masterPekerjaan.name,
        harga_satuan: masterPekerjaan.unit_price,
        satuan: masterPekerjaan.satuan?.symbol || item.satuan,
      },
    });

    // Recalculate jumlah_biaya
    const updatedItem = await ctx.db.rABItem.findUnique({
      where: { id: item.id },
      include: {
        volume_details: true,
      },
    });

    if (updatedItem) {
      const volume_total = calculateTotalVolume(updatedItem.volume_details);
      const jumlah_biaya = calculateJumlahBiaya(
        updatedItem.harga_satuan,
        volume_total
      );

      await ctx.db.rABItem.update({
        where: { id: item.id },
        data: {
          volume_total,
          jumlah_biaya,
        },
      });
    }

    syncedCount++;
  }

  // Recalculate project total
  if (syncedCount > 0) {
    await recalculateProjectTotal(ctx, projectId);
  }

  return syncedCount;
}
