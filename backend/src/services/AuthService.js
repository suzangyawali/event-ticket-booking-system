import {
  ConflictError,
  UnauthorizedError,
  ValidationError,
} from "../errors/AppError.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

class AuthService {
  constructor(users, hasher, tokens) {
    this.users = users;
    this.hasher = hasher;
    this.tokens = tokens;
  }

  async register(input) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    const password = input.password;
    this.validate(name, email, password);

    if (await this.users.findByEmail(email)) {
      throw new ConflictError("An account with this email already exists");
    }

    const user = await this.users.create({
      name,
      email,
      passwordHash: await this.hasher.hash(password),
      role: "USER",
    });
    return this.toPublic(user);
  }

  async login(email, password) {
    if (typeof email !== "string" || typeof password !== "string") {
      throw new ValidationError("Email and password are required");
    }

    const user = await this.users.findByEmail(email.trim().toLowerCase());
    if (!user || !(await this.hasher.compare(password, user.passwordHash))) {
      throw new UnauthorizedError();
    }

    return {
      token: this.tokens.sign({ sub: user.id, role: user.role }),
      user: this.toPublic(user),
    };
  }

  async getCurrentUser(userId) {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new UnauthorizedError("Invalid or expired token");
    }

    return this.toPublic(user);
  }

  validate(name, email, password) {
    if (!name) {
      throw new ValidationError("Name is required");
    }
    if (!EMAIL_PATTERN.test(email)) {
      throw new ValidationError("Email is invalid");
    }
    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
      throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
  }

  toPublic({ passwordHash: _omitted, ...user }) {
    return user;
  }
}

export { AuthService };
