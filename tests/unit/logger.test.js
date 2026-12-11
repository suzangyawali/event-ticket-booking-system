
import { jest, describe, it, expect } from "@jest/globals";
import { logger } from "../../src/middleware/logger.js";

describe("logger middleware", () => {
  it("should call next()", () => {
    const req = {
      method: "GET",
      originalUrl: "/api/events",
    };

    const res = {
      on: jest.fn(),
    };

    const next = jest.fn();

    logger(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it("should log request details after response finishes", () => {
    const req = {
      method: "GET",
      originalUrl: "/api/events",
    };

    let finishCallback;

    const res = {
      statusCode: 200,
      on: jest.fn((event, callback) => {
        if (event === "finish") {
          finishCallback = callback;
        }
      }),
    };

    const next = jest.fn();
    const consoleSpy = jest.spyOn(console, "log").mockImplementation(() => {});

    logger(req, res, next);
    finishCallback();

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringMatching(/GET \/api\/events 200 \d+ms/)
    );

    consoleSpy.mockRestore();
  });
});
