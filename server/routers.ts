import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { portalsRouter } from "./routers/portals";
import { newsRouter } from "./routers/news";
import { alertsRouter } from "./routers/alerts";
import { aiNewsRouter } from "./routers/aiNews";
import { usersRouter } from "./routers/users";
import { uptimeRouter } from "./routers/uptime";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  portals: portalsRouter,
  news: newsRouter,
  alerts: alertsRouter,
  aiNews: aiNewsRouter,
  users: usersRouter,
  uptime: uptimeRouter,
});

export type AppRouter = typeof appRouter;
