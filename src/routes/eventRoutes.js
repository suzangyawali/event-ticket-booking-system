import express from "express";
import { authenticate } from "../middleware/authenticate.js";

function createEventRouter(eventService, tokenService) {
  const router = express.Router();

  router.get("/", authenticate(tokenService), async (req, res, next) => {
    try {
      const events = await eventService.listUpcoming();
      return res.json({ events });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

export { createEventRouter };
