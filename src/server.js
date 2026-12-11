import "dotenv/config";
import mongoose from "mongoose";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { BcryptHasher } from "./adapters/BcryptHasher.js";
import { JwtTokenService } from "./adapters/JwtTokenService.js";
import { createApp } from "./app.js";
import { MongoBookingRepository } from "./repositories/MongoBookingRepository.js";
import { MongoEventRepository } from "./repositories/MongoEventRepository.js";
import { MongoUserRepository } from "./repositories/MongoUserRepository.js";
import { AuthService } from "./services/AuthService.js";
import { BookingService } from "./services/BookingService.js";
import { EventService } from "./services/EventService.js";

async function startServer() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI must be configured");
  }
  const tokenService = new JwtTokenService(process.env.JWT_SECRET);
  await mongoose.connect(mongoUri);

  const authService = new AuthService(
    new MongoUserRepository(),
    new BcryptHasher(),
    tokenService,
  );
  const eventService = new EventService({ repository: new MongoEventRepository() });
  const bookingService = new BookingService({ repository: new MongoBookingRepository() });
  const app = createApp({ authService, tokenService, eventService, bookingService });
  const port = Number(process.env.PORT) || 5000;

  return app.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  startServer().catch((error) => {
    console.error("Failed to start API:", error);
    process.exitCode = 1;
  });
}

export { startServer };
