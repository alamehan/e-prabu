import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
} from "~/server/api/trpc";
import {
  createProjectSchema,
  updateProjectSchema,
  rejectProjectSchema,
} from "~/lib/validations";
import { freezeRABItems, syncProjectRABItemsWithMaster } from "./rab";

export const projectRouter = createTRPCRouter({
  // ==========================================
  // 1. GET ALL PROJECTS
  // ==========================================
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const isAtasan = ctx.session.user.role.name === "Atasan";

    if (isAtasan) {
      // Atasan: Return all projects
      return await ctx.db.project.findMany({
        include: {
          owner: {
            select: {
              id: true,
              full_name: true,
              email: true,
            },
          },
          approved_by: {
            select: {
              id: true,
              full_name: true,
              email: true,
            },
          },
          _count: {
            select: {
              rab_items: true,
            },
          },
        },
        orderBy: {
          created_at: "desc",
        },
      });
    } else {
      // Staf: Return only own projects
      return await ctx.db.project.findMany({
        where: {
          owner_id: ctx.session.user.id,
        },
        include: {
          owner: {
            select: {
              id: true,
              full_name: true,
              email: true,
            },
          },
          approved_by: {
            select: {
              id: true,
              full_name: true,
              email: true,
            },
          },
          _count: {
            select: {
              rab_items: true,
            },
          },
        },
        orderBy: {
          created_at: "desc",
        },
      });
    }
  }),

  // ==========================================
  // 2. GET PROJECT BY ID
  // ==========================================
  getById: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const isAtasan = ctx.session.user.role.name === "Atasan";

      const project = await ctx.db.project.findUnique({
        where: { id: input.id },
        include: {
          owner: {
            select: {
              id: true,
              full_name: true,
              email: true,
            },
          },
          approved_by: {
            select: {
              id: true,
              full_name: true,
              email: true,
            },
          },
          rab_items: {
            include: {
              volume_details: {
                orderBy: {
                  sort_order: "asc",
                },
              },
              pekerjaan: {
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
                    orderBy: {
                      sort_order: "asc",
                    },
                  },
                },
              },
            },
            orderBy: {
              sort_order: "asc",
            },
          },
          checklist_items: {
            orderBy: {
              created_at: "asc",
            },
          },
        },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Check permissions: Atasan can access all, Staf can only access own
      if (!isAtasan && project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses ke proyek ini",
        });
      }

      return project;
    }),

  // ==========================================
  // 3. CREATE PROJECT
  // ==========================================
  create: protectedProcedure
    .input(createProjectSchema)
    .mutation(async ({ ctx, input }) => {
      const isStaf = ctx.session.user.role.name === "Staf";

      if (!isStaf) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Hanya Staf yang dapat membuat proyek",
        });
      }

      const project = await ctx.db.project.create({
        data: {
          ...input,
          status: "DRAFT",
          owner_id: ctx.session.user.id,
          total_rab_value: 0,
        },
      });

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_PROJECT",
          description: `Membuat proyek ${project.name}`,
          details_after: project,
        },
      });

      return project;
    }),

  // ==========================================
  // 4. UPDATE PROJECT
  // ==========================================
  update: protectedProcedure
    .input(
      updateProjectSchema.extend({
        id: z.string().cuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      const isStaf = ctx.session.user.role.name === "Staf";
      const isAtasan = ctx.session.user.role.name === "Atasan";

      // Atasan cannot update projects
      if (isAtasan) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Atasan tidak dapat mengubah proyek",
        });
      }

      const existingProject = await ctx.db.project.findUnique({
        where: { id },
      });

      if (!existingProject) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Staf can only update own projects
      if (isStaf && existingProject.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk mengubah proyek ini",
        });
      }

      // Can only update if status is DRAFT
      if (existingProject.status !== "DRAFT") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Proyek hanya dapat diubah saat status DRAFT",
        });
      }

      const updatedProject = await ctx.db.project.update({
        where: { id },
        data,
      });

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_PROJECT",
          description: `Mengubah proyek ${updatedProject.name}`,
          details_before: existingProject,
          details_after: updatedProject,
        },
      });

      return updatedProject;
    }),

  // ==========================================
  // 5. DELETE PROJECT
  // ==========================================
  delete: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const isStaf = ctx.session.user.role.name === "Staf";
      const isAtasan = ctx.session.user.role.name === "Atasan";

      const project = await ctx.db.project.findUnique({
        where: { id: input.id },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Staf can only delete own DRAFT projects
      if (isStaf) {
        if (project.owner_id !== ctx.session.user.id) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Anda tidak memiliki akses untuk menghapus proyek ini",
          });
        }

        if (project.status !== "DRAFT") {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Hanya proyek dengan status DRAFT yang dapat dihapus",
          });
        }
      }

      // Atasan can delete any project (no restrictions)

      await ctx.db.project.delete({
        where: { id: input.id },
      });

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "DELETE_PROJECT",
          description: `Menghapus proyek ${project.name}`,
          details_before: project,
        },
      });

      return { message: "Proyek berhasil dihapus" };
    }),

  // ==========================================
  // 6. SUBMIT PROJECT FOR APPROVAL
  // ==========================================
  submit: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const isStaf = ctx.session.user.role.name === "Staf";

      if (!isStaf) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Hanya Staf yang dapat mengirim proyek untuk approval",
        });
      }

      const project = await ctx.db.project.findUnique({
        where: { id: input.id },
        include: {
          rab_items: {
            include: {
              volume_details: true,
            },
          },
        },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Check ownership
      if (project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk mengirim proyek ini",
        });
      }

      // Must be status DRAFT
      if (project.status !== "DRAFT") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Proyek hanya dapat dikirim saat status DRAFT",
        });
      }

      // Must have rab_items with volume > 0
      const hasValidRABItems = project.rab_items.some(
        (item) => Number(item.volume_total) > 0
      );

      if (!hasValidRABItems) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Proyek harus memiliki minimal 1 item RAB dengan volume > 0",
        });
      }

      // FREEZE RAB ITEMS (DRAFT → MENUNGGU_APPROVAL)
      // Convert relational data to snapshot for data integrity
      await freezeRABItems(ctx, input.id);

      // FREEZE TAX SETTINGS (PPN & Jasa Kontraktor)
      // Snapshot current settings values to ensure document integrity
      const ppnSetting = await ctx.db.systemSettings.findUnique({
        where: { key: "ppn_percentage" },
      });
      const jasaSetting = await ctx.db.systemSettings.findUnique({
        where: { key: "jasa_kontraktor_percentage" },
      });

      const updatedProject = await ctx.db.project.update({
        where: { id: input.id },
        data: {
          status: "MENUNGGU_APPROVAL",
          submitted_at: new Date(),
          ppn_percentage: ppnSetting ? parseFloat(ppnSetting.value) : 11,
          jasa_kontraktor_percentage: jasaSetting ? parseFloat(jasaSetting.value) : 10,
          rejection_reason: null, // Clear previous rejection reason on re-submit
        },
      });

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "SUBMIT_PROJECT",
          description: `Mengirim proyek ${project.name} untuk approval. RAB items & tax settings di-freeze (PPN: ${updatedProject.ppn_percentage}%, Jasa: ${updatedProject.jasa_kontraktor_percentage}%).`,
          details_before: project,
          details_after: updatedProject,
        },
      });

      return updatedProject;
    }),

  // ==========================================
  // 7. APPROVE PROJECT
  // ==========================================
  approve: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const isAtasan = ctx.session.user.role.name === "Atasan";

      if (!isAtasan) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Hanya Atasan yang dapat menyetujui proyek",
        });
      }

      const project = await ctx.db.project.findUnique({
        where: { id: input.id },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Must be status MENUNGGU_APPROVAL
      if (project.status !== "MENUNGGU_APPROVAL") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Hanya proyek dengan status MENUNGGU_APPROVAL yang dapat disetujui",
        });
      }

      const updatedProject = await ctx.db.project.update({
        where: { id: input.id },
        data: {
          status: "PROYEK_AKTIF",
          approved_by_id: ctx.session.user.id,
          approved_at: new Date(),
        },
      });

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "APPROVE_PROJECT",
          description: `Menyetujui proyek ${project.name}`,
          details_before: project,
          details_after: updatedProject,
        },
      });

      return updatedProject;
    }),

  // ==========================================
  // 8. REJECT PROJECT
  // ==========================================
  reject: protectedProcedure
    .input(rejectProjectSchema)
    .mutation(async ({ ctx, input }) => {
      const isAtasan = ctx.session.user.role.name === "Atasan";

      if (!isAtasan) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Hanya Atasan yang dapat menolak proyek",
        });
      }

      const project = await ctx.db.project.findUnique({
        where: { id: input.id },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Must be status MENUNGGU_APPROVAL
      if (project.status !== "MENUNGGU_APPROVAL") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Hanya proyek dengan status MENUNGGU_APPROVAL yang dapat ditolak",
        });
      }

      const updatedProject = await ctx.db.project.update({
        where: { id: input.id },
        data: {
          status: "DRAFT",
          rejection_reason: input.rejection_reason,
          submitted_at: null,
        },
      });

      // SYNC RAB ITEMS WITH MASTER DATA (Unfreeze & Catch-up)
      // This syncs all RAB items with master data to catch up with changes during freeze
      const syncedCount = await syncProjectRABItemsWithMaster(ctx, input.id);

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "REJECT_PROJECT",
          description: `Menolak proyek ${project.name} dengan alasan: ${input.rejection_reason}. ${syncedCount} RAB items di-sync dengan master data.`,
          details_before: project,
          details_after: updatedProject,
        },
      });

      return updatedProject;
    }),

  // ==========================================
  // 9. COMPLETE PROJECT (with Checklist)
  // ==========================================
  complete: protectedProcedure
    .input(
      z.object({
        project_id: z.string().cuid(),
        items: z.array(
          z.object({
            item_description: z.string(),
            bobot: z.number(),
            satuan: z.string(),
            status: z.enum(["SESUAI", "TIDAK_SESUAI", "NA"]),
            keterangan: z.string().nullable(),
            sort_order: z.number(),
          })
        ),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const isStaf = ctx.session.user.role.name === "Staf";

      if (!isStaf) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Hanya Staf yang dapat menyelesaikan proyek",
        });
      }

      const project = await ctx.db.project.findUnique({
        where: { id: input.project_id },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Check ownership
      if (project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk menyelesaikan proyek ini",
        });
      }

      // Must be status PROYEK_AKTIF
      if (project.status !== "PROYEK_AKTIF") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Hanya proyek dengan status PROYEK_AKTIF yang dapat diselesaikan",
        });
      }

      // Validate: at least one item must be SESUAI or TIDAK_SESUAI
      const hasValidStatus = input.items.some(
        (item) => item.status === "SESUAI" || item.status === "TIDAK_SESUAI"
      );

      if (!hasValidStatus) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Minimal satu item harus ditandai Sesuai atau Tidak Sesuai",
        });
      }

      // Update project status and create checklist items
      const updatedProject = await ctx.db.project.update({
        where: { id: input.project_id },
        data: {
          status: "PROYEK_SELESAI",
          completed_at: new Date(),
          checklist_items: {
            deleteMany: {}, // Clear old items if any
            create: input.items.map((item) => ({
              item_description: item.item_description,
              bobot: item.bobot,
              satuan: item.satuan,
              status: item.status,
              keterangan: item.keterangan,
              sort_order: item.sort_order,
            })),
          },
        },
      });

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "COMPLETE_PROJECT",
          description: `Menyelesaikan proyek ${project.name}`,
          details_before: project,
          details_after: updatedProject,
        },
      });

      return updatedProject;
    }),

  // ==========================================
  // 10. UPDATE CHECKLIST
  // ==========================================
  updateChecklist: protectedProcedure
    .input(
      z.object({
        project_id: z.string().cuid(),
        items: z.array(
          z.object({
            item_description: z.string(),
            bobot: z.number(),
            satuan: z.string(),
            status: z.enum(["SESUAI", "TIDAK_SESUAI", "NA"]),
            keterangan: z.string().nullable(),
            sort_order: z.number(),
          })
        ),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const isStaf = ctx.session.user.role.name === "Staf";

      if (!isStaf) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Hanya Staf yang dapat memperbarui checklist",
        });
      }

      const project = await ctx.db.project.findUnique({
        where: { id: input.project_id },
      });

      if (!project) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Proyek tidak ditemukan",
        });
      }

      // Check ownership
      if (project.owner_id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk memperbarui checklist proyek ini",
        });
      }

      // Must be completed
      if (project.status !== "PROYEK_SELESAI") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Hanya proyek yang sudah selesai yang dapat diupdate checklistnya",
        });
      }

      // Validate: at least one item must be SESUAI or TIDAK_SESUAI
      const hasValidStatus = input.items.some(
        (item) => item.status === "SESUAI" || item.status === "TIDAK_SESUAI"
      );

      if (!hasValidStatus) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Minimal satu item harus ditandai Sesuai atau Tidak Sesuai",
        });
      }

      // Update checklist items
      await ctx.db.project.update({
        where: { id: input.project_id },
        data: {
          checklist_items: {
            deleteMany: {},
            create: input.items.map((item) => ({
              item_description: item.item_description,
              bobot: item.bobot,
              satuan: item.satuan,
              status: item.status,
              keterangan: item.keterangan,
              sort_order: item.sort_order,
            })),
          },
        },
      });

      // Create activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_CHECKLIST",
          description: `Memperbarui checklist proyek ${project.name}`,
        },
      });

      return { success: true };
    }),

  // ==========================================
  // 11. RECALCULATE ALL DRAFT PROJECTS
  // ==========================================
  // Called when PPN or Jasa Kontraktor settings change
  // Updates total_rab_value for all DRAFT projects to reflect new tax rates
  recalculateAllDraftProjects: protectedProcedure
    .mutation(async ({ ctx }) => {
      const isAtasan = ctx.session.user.role.name === "Atasan";

      if (!isAtasan) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Hanya Atasan yang dapat merecalculate draft projects",
        });
      }

      // Get all DRAFT projects
      const draftProjects = await ctx.db.project.findMany({
        where: { status: "DRAFT" },
        include: {
          rab_items: {
            select: { jumlah_biaya: true },
          },
        },
      });

      // Get current PPN setting
      const ppnSetting = await ctx.db.systemSettings.findUnique({
        where: { key: "ppn_percentage" },
      });
      const ppn_percentage = ppnSetting ? parseFloat(ppnSetting.value) : 11;

      let updatedCount = 0;

      // Recalculate each DRAFT project
      for (const project of draftProjects) {
        const subtotal = project.rab_items.reduce((sum, item) => {
          const value = typeof item.jumlah_biaya === "object" 
            ? parseFloat(item.jumlah_biaya.toString()) 
            : Number(item.jumlah_biaya);
          return sum + value;
        }, 0);

        const ppn = subtotal * (ppn_percentage / 100);
        const grand_total = subtotal + ppn;

        await ctx.db.project.update({
          where: { id: project.id },
          data: { total_rab_value: grand_total },
        });

        updatedCount++;
      }

      return { 
        success: true, 
        updated_count: updatedCount,
        ppn_percentage 
      };
    }),
});
