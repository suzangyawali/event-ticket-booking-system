const express = require("express");
const { authenticate } = require("../middleware/authenticate");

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

module.exports = { createEventRouter };
