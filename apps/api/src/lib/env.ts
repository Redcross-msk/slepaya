import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  BOT_TOKEN: z.string().optional(),
  INTERNAL_API_KEY: z.string().min(1).optional(),
  PORT: z.coerce.number().int().positive().default(3000),
  WEBAPP_URL: z.string().url().default("http://localhost:5173"),
  ADMIN_URL: z.string().url().default("http://localhost:5174"),
  ADMIN_JWT_SECRET: z.string().min(32),
  MOCK_TELEGRAM: z.enum(["0", "1"]).default("0"),
  TELEGRAM_INIT_DATA_MAX_AGE_SECONDS: z.coerce.number().int().positive().default(86400)
}).superRefine((values, ctx) => {
  if (values.MOCK_TELEGRAM !== "1" && !values.BOT_TOKEN) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["BOT_TOKEN"], message: "BOT_TOKEN is required unless MOCK_TELEGRAM=1" });
  }
});
export const env = schema.parse(process.env);
