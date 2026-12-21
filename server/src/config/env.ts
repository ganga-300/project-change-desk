import 'dotenv/config';
import { z } from 'zod';

/**
 * All configuration comes from environment variables and is validated once at startup.
 * Secrets (database URL, JWT secret, AI key) never leave the server.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  // Comma-separated list of allowed browser origins, e.g. http://localhost:5173,https://app.vercel.app
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  // OpenAI-compatible provider (OpenAI, Groq, Gemini). The key is optional so the app
  // still boots without it; comparisons then fail with a clear, retryable error.
  AI_BASE_URL: z.string().url().optional(),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default('openai/gpt-oss-120b'),
  // Only for reasoning models (e.g. gpt-oss): low keeps latency and token cost down. Leave unset for gpt-4o-mini.
  AI_REASONING_EFFORT: z.enum(['low', 'medium', 'high']).optional(),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(2 * 1024 * 1024),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export const env = parsed.data;
export const corsOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
