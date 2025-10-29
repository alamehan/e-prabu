import { z } from "zod";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import {
  createTRPCRouter,
  protectedProcedure,
} from "~/server/api/trpc";
import {
  createUserSchema,
  updateUserSchema,
  updateOwnProfileSchema,
  changePasswordSchema,
} from "~/lib/validations";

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

export const userRouter = createTRPCRouter({
  // ==========================================
  // USER MANAGEMENT
  // ==========================================
  
  // 1. GET ALL USERS
  getAll: atasanOnlyProcedure.query(async ({ ctx }) => {
    const users = await ctx.db.user.findMany({
      include: {
        role: true,
      },
      orderBy: {
        created_at: "desc",
      },
    });

    // Remove password from response
    return users.map(({ password, ...user }) => user);
  }),

  // 2. GET USER BY ID
  getById: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const isAtasan = ctx.session.user.role.name === "Atasan";
      const isOwnProfile = ctx.session.user.id === input.id;

      // Staf can only access own profile
      if (!isAtasan && !isOwnProfile) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk melihat user ini",
        });
      }

      const user = await ctx.db.user.findUnique({
        where: { id: input.id },
        include: {
          role: true,
        },
      });

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User tidak ditemukan",
        });
      }

      // Remove password from response
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    }),

  // 3. CREATE USER
  create: atasanOnlyProcedure
    .input(createUserSchema)
    .mutation(async ({ ctx, input }) => {
      const { password, ...userData } = input;

      // Check if email already exists
      const existingUser = await ctx.db.user.findUnique({
        where: { email: input.email },
      });

      if (existingUser) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Email sudah digunakan",
        });
      }

      // Hash password with bcrypt (10 rounds)
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = await ctx.db.user.create({
        data: {
          ...userData,
          password: hashedPassword,
        },
        include: {
          role: true,
        },
      });

      // Activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_USER",
          description: `Membuat user ${user.email}`,
          details_after: { ...user, password: undefined },
        },
      });

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      return userWithoutPassword;
    }),

  // 4. UPDATE USER
  update: atasanOnlyProcedure
    .input(updateUserSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, password, ...data } = input;

      // Get existing user
      const existing = await ctx.db.user.findUnique({
        where: { id },
        include: { role: true },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User tidak ditemukan",
        });
      }

      // Check email uniqueness if email is being updated
      if (data.email && data.email !== existing.email) {
        const emailExists = await ctx.db.user.findUnique({
          where: { email: data.email },
        });

        if (emailExists) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Email sudah digunakan",
          });
        }
      }

      // Update user (password field excluded as per requirement)
      const updated = await ctx.db.user.update({
        where: { id },
        data,
        include: { role: true },
      });

      // Activity log
      const { password: existingPwd, ...existingWithoutPwd } = existing;
      const { password: updatedPwd, ...updatedWithoutPwd } = updated;

      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_USER",
          description: `Mengubah user ${updated.email}`,
          details_before: existingWithoutPwd,
          details_after: updatedWithoutPwd,
        },
      });

      return updatedWithoutPwd;
    }),

  // 5. DELETE USER
  delete: atasanOnlyProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      // Cannot delete self
      if (ctx.session.user.id === input.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Tidak dapat menghapus akun sendiri",
        });
      }

      const user = await ctx.db.user.findUnique({
        where: { id: input.id },
        include: { role: true },
      });

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User tidak ditemukan",
        });
      }

      // Check if user has projects
      const projectCount = await ctx.db.project.count({
        where: { owner_id: input.id },
      });

      if (projectCount > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Tidak dapat menghapus. User memiliki ${projectCount} proyek.`,
        });
      }

      // Delete user
      await ctx.db.user.delete({
        where: { id: input.id },
      });

      // Activity log
      const { password, ...userWithoutPassword } = user;
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "DELETE_USER",
          description: `Menghapus user ${user.email}`,
          details_before: userWithoutPassword,
        },
      });

      return { message: "User berhasil dihapus" };
    }),

  // ==========================================
  // PROFILE MANAGEMENT (Own User)
  // ==========================================

  // 6. UPDATE OWN PROFILE
  updateOwnProfile: protectedProcedure
    .input(updateOwnProfileSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      // Get existing user
      const existing = await ctx.db.user.findUnique({
        where: { id: userId },
        include: { role: true },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User tidak ditemukan",
        });
      }

      // Check email uniqueness if email is being updated
      if (input.email && input.email !== existing.email) {
        const emailExists = await ctx.db.user.findUnique({
          where: { email: input.email },
        });

        if (emailExists) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Email sudah digunakan",
          });
        }
      }

      // Update profile
      const updated = await ctx.db.user.update({
        where: { id: userId },
        data: input,
        include: { role: true },
      });

      // Activity log
      const { password: existingPwd, ...existingWithoutPwd } = existing;
      const { password: updatedPwd, ...updatedWithoutPwd } = updated;

      await ctx.db.activityLog.create({
        data: {
          user_id: userId,
          activity_type: "UPDATE_OWN_PROFILE",
          description: "Mengubah profil sendiri",
          details_before: existingWithoutPwd,
          details_after: updatedWithoutPwd,
        },
      });

      return updatedWithoutPwd;
    }),

  // 7. CHANGE PASSWORD
  changePassword: protectedProcedure
    .input(changePasswordSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      // Get current user
      const user = await ctx.db.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User tidak ditemukan",
        });
      }

      // Verify old password
      const isValidPassword = await bcrypt.compare(
        input.old_password,
        user.password
      );

      if (!isValidPassword) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Password lama tidak sesuai",
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(input.new_password, 10);

      // Update password
      await ctx.db.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });

      // Activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: userId,
          activity_type: "CHANGE_PASSWORD",
          description: "Mengubah password",
        },
      });

      return { message: "Password berhasil diubah" };
    }),

  // ==========================================
  // ROLE MANAGEMENT
  // ==========================================

  // 8. GET ALL ROLES
  getAllRoles: protectedProcedure.query(async ({ ctx }) => {
    return await ctx.db.role.findMany({
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });
  }),

  // 9. GET ROLE BY ID
  getRoleById: atasanOnlyProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const role = await ctx.db.role.findUnique({
        where: { id: input.id },
        include: {
          _count: {
            select: {
              users: true,
            },
          },
        },
      });

      if (!role) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Role tidak ditemukan",
        });
      }

      return role;
    }),

  // 10. CREATE ROLE
  createRole: atasanOnlyProcedure
    .input(
      z.object({
        name: z.string().min(1, "Nama role wajib diisi"),
        description: z.string().optional().nullable(),
        permissions: z.array(z.string()),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check if name already exists
      const existing = await ctx.db.role.findUnique({
        where: { name: input.name },
      });

      if (existing) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Nama role sudah digunakan",
        });
      }

      // Create role
      const role = await ctx.db.role.create({
        data: input,
      });

      // Activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "CREATE_ROLE",
          description: `Membuat role ${role.name}`,
          details_after: role,
        },
      });

      return role;
    }),

  // 11. UPDATE ROLE
  updateRole: atasanOnlyProcedure
    .input(
      z.object({
        id: z.string().cuid(),
        name: z.string().min(1).optional(),
        description: z.string().optional().nullable(),
        permissions: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      // Get existing role
      const existing = await ctx.db.role.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Role tidak ditemukan",
        });
      }

      // Cannot edit built-in roles
      if (existing.name === "Atasan" || existing.name === "Staf") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Tidak dapat mengubah role bawaan (Atasan/Staf)",
        });
      }

      // Check name uniqueness if name is being updated
      if (data.name && data.name !== existing.name) {
        const nameExists = await ctx.db.role.findUnique({
          where: { name: data.name },
        });

        if (nameExists) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Nama role sudah digunakan",
          });
        }
      }

      // Update role
      const updated = await ctx.db.role.update({
        where: { id },
        data,
      });

      // Activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "UPDATE_ROLE",
          description: `Mengubah role ${updated.name}`,
          details_before: existing,
          details_after: updated,
        },
      });

      return updated;
    }),

  // 12. DELETE ROLE
  deleteRole: atasanOnlyProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const role = await ctx.db.role.findUnique({
        where: { id: input.id },
      });

      if (!role) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Role tidak ditemukan",
        });
      }

      // Cannot delete built-in roles
      if (role.name === "Atasan" || role.name === "Staf") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Tidak dapat menghapus role bawaan (Atasan/Staf)",
        });
      }

      // Check if users are assigned to this role
      const userCount = await ctx.db.user.count({
        where: { role_id: input.id },
      });

      if (userCount > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Tidak dapat menghapus. Terdapat ${userCount} user dengan role ini.`,
        });
      }

      // Delete role
      await ctx.db.role.delete({
        where: { id: input.id },
      });

      // Activity log
      await ctx.db.activityLog.create({
        data: {
          user_id: ctx.session.user.id,
          activity_type: "DELETE_ROLE",
          description: `Menghapus role ${role.name}`,
          details_before: role,
        },
      });

      return { message: "Role berhasil dihapus" };
    }),
});
