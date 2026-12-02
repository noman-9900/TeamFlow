const { z } = require("zod");

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(100),
});

const verifyEmailSchema = z.object({ token: z.string().min(32).max(256) });
const passwordResetRequestSchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
});
const passwordResetSchema = z.object({
  token: z.string().min(32).max(256),
  password: z.string().min(8).max(100),
});
const loginSchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(1),
});

module.exports = {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
};
