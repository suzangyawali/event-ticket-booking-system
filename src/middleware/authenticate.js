const jwt = require("jsonwebtoken");
const { UnauthorizedError } = require("../errors/AppError");

function authenticate(tokenService) {
  return (req, res, next) => {
    const authorization = req.get("authorization") || "";
    const [scheme, token] = authorization.split(" ");

    if (scheme !== "Bearer" || !token) {
      return next(new UnauthorizedError("Authentication required"));
    }

    try {
      req.auth = tokenService.verify(token);
      return next();
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        return next(new UnauthorizedError("Invalid or expired token"));
      }
      return next(error);
    }
  };
}

module.exports = { authenticate };
