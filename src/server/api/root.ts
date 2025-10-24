import { postRouter } from "~/server/api/routers/post";
import { projectRouter } from "~/server/api/routers/project";
import { rabRouter } from "~/server/api/routers/rab";
import { masterDataRouter } from "~/server/api/routers/masterData";
import { userRouter } from "~/server/api/routers/user";
import { settingsRouter } from "~/server/api/routers/settings";
import { activityLogRouter } from "~/server/api/routers/activityLog";
import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  post: postRouter,
  project: projectRouter,
  rab: rabRouter,
  masterData: masterDataRouter,
  user: userRouter,
  settings: settingsRouter,
  activityLog: activityLogRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.post.all();
 *       ^? Post[]
 */
export const createCaller = createCallerFactory(appRouter);
