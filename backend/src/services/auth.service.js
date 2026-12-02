 
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { randomUUID, randomBytes, createHash } = require("crypto");

const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
const sendEmail = require("../utils/sendEmail");

const getPublicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  emailVerifiedAt: user.emailVerifiedAt,
  createdAt: user.createdAt,
});

const createSession = async (tx, user) => {
  const tokenId = randomUUID();
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: user.id,
    jwtid: tokenId,
    expiresIn,
  });
  const decoded = jwt.decode(token);
  await tx.userSession.create({
    data: { userId: user.id, tokenId, expiresAt: new Date(decoded.exp * 1000) },
  });
  return token;
};

const register = async ({ name, email, password }) => {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { name, email, passwordHash } });
  let emailSent = false;
  try {
    const delivery = await sendEmail({
      to: user.email,
      subject: "Welcome to TeamFlow!",
      text: `Hello ${user.name},

Your TeamFlow account has been successfully registered.

You can now log in using your email and password:
${process.env.CLIENT_URL || "http://localhost:5173"}/login

Thank you for joining TeamFlow!`,
    });
    emailSent = Boolean(delivery?.delivered);
  } catch (error) {
    console.error("Registration confirmation email failed:", error);
  }
  return { user: getPublicUser(user), emailSent };
};

const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "Invalid email or password");
  }
  const token = await prisma.$transaction((tx) => createSession(tx, user));
  return { user: getPublicUser(user), token };
};

const logout = async (tokenId) => {
  await prisma.userSession.updateMany({
    where: { tokenId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
};

const getMe = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, emailVerifiedAt: true, createdAt: true },
  });
  if (!user) throw new ApiError(404, "User not found");
  return user;
};

const requestPasswordReset = async (email) => {
  const user = await prisma.user.findUnique({ where: { email } });
  // Always return the same result to avoid revealing whether an email is registered.
  if (!user) return { accepted: true };

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await tx.emailActionToken.updateMany({
      where: { userId: user.id, type: "PASSWORD_RESET", usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.emailActionToken.create({
      data: { userId: user.id, tokenHash, type: "PASSWORD_RESET", expiresAt },
    });
  });

  const resetUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${rawToken}`;
  try {
    await sendEmail({
      to: user.email,
      subject: "Reset your TeamFlow password",
      text: `Hello ${user.name},

We received a request to reset your TeamFlow password.
This link expires in one hour and can only be used once:
${resetUrl}

If you did not request this change, you can ignore this email.`,
      actionUrl: resetUrl,
    });
  } catch (error) {
    console.error("Password reset email delivery failed:", error);
  }
  return { accepted: true };
};

const resetPassword = async ({ token, password }) => {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.emailActionToken.findUnique({ where: { tokenHash } });
  if (!record || record.type !== "PASSWORD_RESET" || record.usedAt || record.expiresAt <= new Date()) {
    throw new ApiError(400, "This password reset link is invalid or has expired. Request a new link.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async (tx) => {
    const consumed = await tx.emailActionToken.updateMany({
      where: { id: record.id, type: "PASSWORD_RESET", usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (consumed.count !== 1) {
      throw new ApiError(400, "This password reset link is invalid or has expired. Request a new link.");
    }
    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
    await tx.userSession.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.emailActionToken.updateMany({
      where: { userId: record.userId, type: "PASSWORD_RESET", usedAt: null },
      data: { usedAt: new Date() },
    });
  });
  return { reset: true };
};

const requestEmailVerification = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(404, "User not found");
  if (user.emailVerifiedAt) throw new ApiError(400, "Email address is already verified");
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await prisma.emailActionToken.create({ data: { userId, tokenHash, type: "EMAIL_VERIFICATION", expiresAt } });
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const verificationUrl = `${clientUrl}/verify-email?token=${rawToken}`;
  const delivery = await sendEmail({ to: user.email, subject: "Verify your TeamFlow email", text: `Verify your email: ${verificationUrl}`, actionUrl: verificationUrl });
  return { email: user.email, expiresAt, ...(delivery.delivered ? {} : { verificationToken: rawToken, verificationUrl }) };
};

const verifyEmail = async (rawToken) => {
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const record = await prisma.emailActionToken.findUnique({ where: { tokenHash } });
  if (!record || record.type !== "EMAIL_VERIFICATION" || record.usedAt) throw new ApiError(400, "Verification token is invalid or already used");
  if (record.expiresAt <= new Date()) throw new ApiError(400, "Verification token has expired");
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() }, select: { id: true, name: true, email: true, emailVerifiedAt: true } });
    await tx.emailActionToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
    return user;
  });
};

module.exports = {
  register, login, logout, getMe,
  requestPasswordReset, resetPassword,
  requestEmailVerification, verifyEmail,
};
