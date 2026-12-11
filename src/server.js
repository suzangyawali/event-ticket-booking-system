require("dotenv").config();

const mongoose = require("mongoose");
const { createApp } = require("./app");
const { BcryptHasher } = require("./adapters/BcryptHasher");
const { JwtTokenService } = require("./adapters/JwtTokenService");
const { MongoUserRepository } = require("./repositories/MongoUserRepository");
const { AuthService } = require("./services/AuthService");
const { EventService } = require("./services/EventService");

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
  const eventService = new EventService();
  const app = createApp({ authService, tokenService, eventService });
  const port = Number(process.env.PORT) || 5000;

  return app.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Failed to start API:", error);
    process.exitCode = 1;
  });
}

module.exports = { startServer };
