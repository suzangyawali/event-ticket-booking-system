const { ConflictError } = require("../errors/AppError");
const { UserModel } = require("../models/UserModel");

function toUser(document) {
  if (!document) {
    return null;
  }
  return {
    id: document._id.toString(),
    name: document.name,
    email: document.email,
    passwordHash: document.passwordHash,
    role: document.role,
  };
}

class MongoUserRepository {
  async findByEmail(email) {
    const document = await UserModel.findOne({ email }).select("+passwordHash").lean();
    return toUser(document);
  }

  async create(data) {
    try {
      const document = await UserModel.create(data);
      return toUser(document.toObject());
    } catch (error) {
      if (error && error.code === 11000) {
        throw new ConflictError("An account with this email already exists");
      }
      throw error;
    }
  }
}

module.exports = { MongoUserRepository };
