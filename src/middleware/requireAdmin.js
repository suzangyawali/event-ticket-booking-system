import {
    ForbiddenError,
    UnauthorizedError,
} from "../errors/AppError.js";

function requireAdmin() {
  return (req, res, next) => {
    if (!req.auth) {
      return next(
        new UnauthorizedError("Authentication required")
      );
    }

    if (req.auth.role !== "ADMIN") {
      return next(
        new ForbiddenError("Admin access required")
      );
    }

    return next();
  };
}

export { requireAdmin };
