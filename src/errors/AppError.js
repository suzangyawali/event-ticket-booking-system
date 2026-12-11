class AppError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.status = status;
  }
}

class ValidationError extends AppError {
  constructor(message) {
    super("VALIDATION_ERROR", message, 400);
  }
}

class UnauthorizedError extends AppError {
  constructor(message = "Invalid credentials") {
    super("UNAUTHORIZED", message, 401);
  }
}

class ForbiddenError extends AppError {
  constructor(message = "Forbidden") {
    super("FORBIDDEN", message, 403);
  }
}

class ConflictError extends AppError {
  constructor(message) {
    super("CONFLICT", message, 409);
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super("NOT_FOUND", message, 404);
  }
}

export {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError
};
