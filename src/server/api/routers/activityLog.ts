import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
} from "~/server/api/trpc";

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

export const activityLogRouter = createTRPCRouter({
  // ==========================================
  // 1. GET ALL ACTIVITY LOGS
  // ==========================================
  getAll: atasanOnlyProcedure
    .input(
      z.object({
        user_id: z.string().cuid().optional(),
        activity_type: z.string().optional(),
        date_from: z.date().optional(),
        date_to: z.date().optional(),
        limit: z.number().min(1).max(100).default(50),
        cursor: z.string().cuid().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const {
        user_id,
        activity_type,
        date_from,
        date_to,
        limit,
        cursor,
      } = input;

      // Build where clause
      const where: any = {};

      if (user_id) {
        where.user_id = user_id;
      }

      if (activity_type) {
        where.activity_type = activity_type;
      }

      if (date_from || date_to) {
        where.created_at = {};
        if (date_from) {
          where.created_at.gte = date_from;
        }
        if (date_to) {
          where.created_at.lte = date_to;
        }
      }

      // Add cursor for pagination
      if (cursor) {
        where.id = {
          lt: cursor,
        };
      }

      // Fetch logs
      const logs = await ctx.db.activityLog.findMany({
        where,
        include: {
          user: {
            include: {
              role: true,
            },
          },
        },
        orderBy: {
          created_at: "desc",
        },
        take: limit + 1, // Take one more to determine if there's a next page
      });

      // Determine next cursor
      let nextCursor: string | null = null;
      if (logs.length > limit) {
        const nextItem = logs.pop(); // Remove the extra item
        nextCursor = nextItem!.id;
      }

      return {
        logs,
        nextCursor,
      };
    }),

  // ==========================================
  // 2. GET LOGS BY USER
  // ==========================================
  getByUser: atasanOnlyProcedure
    .input(
      z.object({
        user_id: z.string().cuid(),
        limit: z.number().min(1).max(100).default(50),
        cursor: z.string().cuid().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { user_id, limit, cursor } = input;

      // Check if user exists
      const user = await ctx.db.user.findUnique({
        where: { id: user_id },
      });

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User tidak ditemukan",
        });
      }

      // Build where clause
      const where: any = {
        user_id,
      };

      // Add cursor for pagination
      if (cursor) {
        where.id = {
          lt: cursor,
        };
      }

      // Fetch logs
      const logs = await ctx.db.activityLog.findMany({
        where,
        include: {
          user: {
            include: {
              role: true,
            },
          },
        },
        orderBy: {
          created_at: "desc",
        },
        take: limit + 1,
      });

      // Determine next cursor
      let nextCursor: string | null = null;
      if (logs.length > limit) {
        const nextItem = logs.pop();
        nextCursor = nextItem!.id;
      }

      return {
        logs,
        nextCursor,
      };
    }),
});
