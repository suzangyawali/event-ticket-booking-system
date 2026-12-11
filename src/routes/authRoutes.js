const express = require("express");
const { authenticate } = require("../middleware/authenticate");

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
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  });

  router.get("/me", authenticate(tokenService), (req, res) => {
    return res.status(200).json({
      user: { id: req.auth.sub, role: req.auth.role },
    });
  });

  return router;
}

module.exports = { createAuthRouter };
