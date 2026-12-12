import express from "express";
import { AUTH_COOKIE_NAME, authenticate } from "../middleware/authenticate.js";

const AUTH_COOKIE_MAX_AGE = 60 * 60 * 1000;
const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
};

function createAuthRouter(authService, tokenService) {
  const router = express.Router();

  router.post("/register", async (req, res, next) => {
    try {
      const user = await authService.register(req.body || {});
      return res.status(201).json({ user });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/login", async (req, res, next) => {
    try {
      const { email, password } = req.body || {};
      const result = await authService.login(email, password);
      res.cookie(AUTH_COOKIE_NAME, result.token, {
        ...AUTH_COOKIE_OPTIONS,
        maxAge: AUTH_COOKIE_MAX_AGE,
      });
      return res.status(200).json({ user: result.user });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/logout", (req, res) => {
    res.clearCookie(AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS);
    return res.status(204).end();
  });

  router.get(
    "/me",
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      next();
    },
    authenticate(tokenService),
    async (req, res, next) => {
      try {
        const user = await authService.getCurrentUser(req.auth.sub);
        return res.status(200).json({ user });
      } catch (error) {
        return next(error);
      }
    },
  );

  return router;
}

export { createAuthRouter };
