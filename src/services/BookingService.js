class BookingService {
  constructor({ repository } = {}) {
    this.repository = repository;
  }

  async listForUser(userId) {
    if (!this.repository || typeof this.repository.listForUser !== "function") {
      throw new Error("A booking repository with a listForUser method is required");
    }

    return this.repository.listForUser(userId);
  }
}

export { BookingService };
