const { z } = require("zod");
exports.updateProfileSchema = z.object({ name: z.string().trim().min(2).max(80) });
exports.deleteAccountSchema = z.object({ password: z.string().min(1) });
