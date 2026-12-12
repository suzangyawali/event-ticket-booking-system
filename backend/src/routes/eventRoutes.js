import express from "express";
import { authenticate } from "../middleware/authenticate.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

function createEventRouter(eventService, tokenService) {
  const router = express.Router();

  router.post("/", authenticate(tokenService), requireAdmin(), async (req, res, next) => {
    try {
      const event = await eventService.create(req.body || {});
      return res.status(201).json({ event });
    } catch (error) {
      return next(error);
    }
  });

  router.put("/:id", authenticate(tokenService), requireAdmin(), async (req, res, next) => {
    try {
      const event = await eventService.update(req.params.id, req.body || {});
      return res.status(200).json({ event });
    } catch (error) {
      return next(error);
    }
  });

  router.delete("/:id", authenticate(tokenService), requireAdmin(), async (req, res, next) => {
    try {
      await eventService.delete(req.params.id);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  router.post("/:id/add-seats", authenticate(tokenService), requireAdmin(), async (req, res, next) => {
    try {
      const event = await eventService.addSeats(req.params.id, req.body?.seats);
      return res.status(200).json({ event });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/:id/book", authenticate(tokenService), async (req, res, next) => {
    try {
      const booking = await eventService.book(
        req.params.id,
        req.auth.sub,
        req.body?.tickets,
      );
      return res.status(201).json({ booking });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/search", authenticate(tokenService), async (req, res, next) => {
    try {
      const events = await eventService.search(req.query);
      return res.json({ events });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/:id", authenticate(tokenService), async (req, res, next) => {
    try {
      const event = await eventService.getById(req.params.id);
      return res.status(200).json({ event });
    } catch (error) {
      return next(error);
    }
  });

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
