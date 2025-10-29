import { PrismaAdapter } from "@auth/prisma-adapter";
import { type GetServerSidePropsContext } from "next";
import {
  getServerSession,
  type DefaultSession,
  type NextAuthOptions,
} from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "~/server/db";

/**
 * Module augmentation for `next-auth` types.
 */
declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      role: {
        id: string;
        name: string;
        permissions: string[];
      };
    } & DefaultSession["user"];
  }
}

export const authOptions: NextAuthOptions = {
  callbacks: {
    session: async ({ session, token }) => {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.name = token.name as string;
        session.user.email = token.email as string;
        session.user.role = token.role as {
          id: string;
          name: string;
          permissions: string[];
        };
      }
      return session;
    },
    jwt: async ({ token, user, trigger }) => {
      // On sign in, fetch user data from database
      if (user) {
        const dbUser = await db.user.findUnique({
          where: { id: user.id },
          include: { role: true },
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.name = dbUser.full_name;
          token.email = dbUser.email;
          token.role = {
            id: dbUser.role.id,
            name: dbUser.role.name,
            permissions: dbUser.role.permissions as string[],
          };
        }
      }
      
      // On session update (when updateSession is called), refetch from database
      if (trigger === "update" && token.id) {
        const dbUser = await db.user.findUnique({
          where: { id: token.id as string },
          include: { role: true },
        });
        if (dbUser) {
          token.name = dbUser.full_name;
          token.email = dbUser.email;
          token.role = {
            id: dbUser.role.id,
            name: dbUser.role.name,
            permissions: dbUser.role.permissions as string[],
          };
        }
      }
      
      return token;
    },
  },
  adapter: PrismaAdapter(db),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await db.user.findUnique({
          where: { email: credentials.email },
          include: { role: true },
        });

        if (!user) {
          return null;
        }

        if (user.status !== "ACTIVE") {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isPasswordValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.full_name,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
};

/**
 * Wrapper for `getServerSession` that works with App Router
 * For Pages Router, pass { req, res }
 * For App Router, call without arguments
 */
export const getServerAuthSession = (ctx?: {
  req: GetServerSidePropsContext["req"];
  res: GetServerSidePropsContext["res"];
}) => {
  if (ctx) {
    // Pages Router
    return getServerSession(ctx.req, ctx.res, authOptions);
  }
  // App Router
  return getServerSession(authOptions);
};