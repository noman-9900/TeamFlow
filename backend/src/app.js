
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const workspaceRoutes = require("./routes/workspace.routes");
const projectRoutes = require("./routes/project.routes");
const membershipRoutes = require("./routes/membership.routes");
const invitationRoutes = require("./routes/invitation.routes");
const invitationAcceptRoutes = require("./routes/invitation.accept.routes");
const projectPermissionRoutes = require("./routes/projectPermission.routes");
const taskRoutes = require("./routes/task.routes");
const notificationRoutes = require("./routes/notification.routes");
const errorHandler = require("./middleware/error.middleware");

const app = express();

// Global middleware
app.use(helmet());
const allowedOrigins = new Set([
  process.env.CLIENT_URL || "http://localhost:5173",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
app.use(cors({
  origin(origin, callback) {
    // Allow server-to-server tools such as Postman (no Origin header).
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  },
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

// Health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "TeamFlow API is running",
  });
});

// API routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/invitations", invitationAcceptRoutes);

app.use("/api/v1/workspaces", workspaceRoutes);
app.use("/api/v1/workspaces/:workspaceId/members", membershipRoutes);
app.use("/api/v1/workspaces/:workspaceId/invitations", invitationRoutes);

app.use(
  "/api/v1/workspaces/:workspaceId/projects",
  projectRoutes
);
app.use(
  "/api/v1/workspaces/:workspaceId/projects/:projectId/permissions",
  projectPermissionRoutes
);
app.use(
  "/api/v1/workspaces/:workspaceId/projects/:projectId/tasks",
  taskRoutes
);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: "Route not found",
    },
  });
});

// Global error handler
app.use(errorHandler);

module.exports = app;
