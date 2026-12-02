const express = require("express");
const authController = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const asyncHandler = require("../utils/asyncHandler");
const {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
} = require("../validations/auth.validation");

const router = express.Router();

router.post("/register", validate(registerSchema), asyncHandler(authController.register));
router.post("/login", validate(loginSchema), asyncHandler(authController.login));
router.post("/password/forgot", validate(passwordResetRequestSchema), asyncHandler(authController.requestPasswordReset));
router.post("/password/reset", validate(passwordResetSchema), asyncHandler(authController.resetPassword));
router.post("/email-verification/request", protect, asyncHandler(authController.requestEmailVerification));
router.post("/email-verification/verify", validate(verifyEmailSchema), asyncHandler(authController.verifyEmail));
router.post("/logout", protect, asyncHandler(authController.logout));
router.get("/me", protect, asyncHandler(authController.getMe));

module.exports = router;
