import jwt from "jsonwebtoken";
import { UnauthorizedError } from "../errors/AppError.js";

const AUTH_COOKIE_NAME = "token";

function authenticate(tokenService) {
  return (req, res, next) => {
    const token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token) {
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

export { AUTH_COOKIE_NAME, authenticate };
