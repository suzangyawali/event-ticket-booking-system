import express from "express";
import { authenticate } from "../middleware/authenticate.js";

function createBookingRouter(bookingService, tokenService) {
  const router = express.Router();

  router.get("/me", authenticate(tokenService), async (req, res, next) => {
    try {
      const bookings = await bookingService.listForUser(req.auth.sub);
      return res.status(200).json({ bookings });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

export { createBookingRouter };
