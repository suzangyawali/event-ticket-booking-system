const jwt = require("jsonwebtoken");

class JwtTokenService {
  constructor(secret, expiresIn = "1h") {
    if (!secret) {
      throw new Error("JWT_SECRET must be configured");
    }
    this.secret = secret;
    this.expiresIn = expiresIn;
  }

  sign(payload) {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  verify(token) {
    const payload = jwt.verify(token, this.secret);
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      !["USER", "ADMIN"].includes(payload.role)
    ) {
      throw new jwt.JsonWebTokenError("Invalid token payload");
    }
    return { sub: payload.sub, role: payload.role };
  }
}

module.exports = { JwtTokenService };
