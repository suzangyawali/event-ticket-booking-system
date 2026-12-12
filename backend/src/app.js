import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { AppError } from "./errors/AppError.js";
import { logger } from "./middleware/logger.js";
import { createAuthRouter } from "./routes/authRoutes.js";
import { createBookingRouter } from "./routes/bookingRoutes.js";
import { createEventRouter } from "./routes/eventRoutes.js";



function createApp({ authService, tokenService, eventService, bookingService }) {
  if (!authService || !tokenService) {
    throw new Error("AuthService and TokenService are required");
  }

  const app = express();
  app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }));
  app.use(express.json({ limit: "10kb" }));
  app.use(cookieParser());
  app.use(logger);
  app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));
  app.use("/api/auth", createAuthRouter(authService, tokenService));
  if (eventService) {
    app.use("/api/events", createEventRouter(eventService, tokenService));
  }
  if (bookingService) {
    app.use("/api/bookings", createBookingRouter(bookingService, tokenService));
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }
    if (error instanceof AppError) {
      return res.status(error.status).json({
        error: { code: error.code, message: error.message },
      });
    }
    if (error instanceof SyntaxError && "body" in error) {
      return res.status(400).json({
        error: { code: "INVALID_JSON", message: "Request body must be valid JSON" },
      });
    }
    console.error("Unhandled API error:", error);
    return res.status(500).json({
      error: { code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred" },
    });
  });

  return app;
}

export { createApp };
