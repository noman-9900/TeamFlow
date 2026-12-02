const bcrypt = require("bcryptjs");
const prisma = require("../config/prisma");
const ApiError = require("../utils/ApiError");
async function getProfile(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, emailVerifiedAt: true, createdAt: true, updatedAt: true } });
  if (!user) throw new ApiError(404, "User not found");
  return user;
}
async function updateProfile(userId, data) {
  return prisma.user.update({ where: { id: userId }, data: { name: data.name }, select: { id: true, name: true, email: true, emailVerifiedAt: true, createdAt: true, updatedAt: true } });
}
async function deleteAccount(userId, password) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new ApiError(401, "Password confirmation failed");
  const owned = await prisma.workspaceMembership.findMany({ where: { userId, role: "OWNER" }, include: { workspace: { include: { memberships: { where: { userId: { not: userId } }, orderBy: { joinedAt: "asc" } } } } } });
  for (const membership of owned) {
    if (membership.workspace.memberships.length === 0) throw new ApiError(409, `Transfer ownership or remove workspace "${membership.workspace.name}" before deleting your account`);
  }
  await prisma.$transaction(async (tx) => {
    for (const membership of owned) {
      const successor = membership.workspace.memberships[0];
      await tx.workspaceMembership.update({ where: { workspaceId_userId: { workspaceId: membership.workspaceId, userId: successor.userId } }, data: { role: "OWNER" } });
    }
    // Anonymize historical references before deleting the user and cascading credentials/sessions.
    await tx.comment.updateMany({ where: { authorId: userId }, data: { authorId: null } });
    await tx.activity.updateMany({ where: { userId }, data: { userId: null } });
    await tx.task.updateMany({ where: { createdById: userId }, data: { createdById: null } });
    await tx.task.updateMany({ where: { assignedToId: userId }, data: { assignedToId: null } });
    await tx.taskAttachment.updateMany({ where: { uploadedById: userId }, data: { uploadedById: null } });
    await tx.workspaceInvitation.updateMany({ where: { invitedById: userId }, data: { invitedById: null } });
    await tx.workspaceInvitation.updateMany({ where: { acceptedById: userId }, data: { acceptedById: null } });
    await tx.user.delete({ where: { id: userId } });
  });
  return { deleted: true };
}
module.exports = { getProfile, updateProfile, deleteAccount };
