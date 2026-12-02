const service = require("../services/user.service");
exports.getMe = async (req, res) => res.json({ success: true, data: { user: await service.getProfile(req.user.id) } });
exports.updateMe = async (req, res) => res.json({ success: true, message: "Profile updated successfully", data: { user: await service.updateProfile(req.user.id, req.body) } });
exports.deleteMe = async (req, res) => { await service.deleteAccount(req.user.id, req.body.password); res.json({ success: true, message: "Account deleted and historical records anonymized" }); };
