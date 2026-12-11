import { describe, expect, it, jest } from "@jest/globals";
import { requireAdmin } from "../../src/middleware/requireAdmin.js";

// Runs the middleware and returns whatever it passed to next().
function run(auth) {
  const next = jest.fn();
  requireAdmin()({ auth }, {}, next);
  expect(next).toHaveBeenCalledTimes(1);
  return next.mock.calls[0][0];
}

describe("requireAdmin", () => {
  it("rejects a request that was never authenticated with 401", () => {
    const error = run(undefined);
    expect(error.status).toBe(401);
    expect(error.code).toBe("UNAUTHORIZED");
  });

  it("rejects a USER with 403", () => {
    const error = run({ sub: "1", role: "USER" });
    expect(error.status).toBe(403);
    expect(error.code).toBe("FORBIDDEN");
  });

  it("lets an ADMIN through without an error", () => {
    expect(run({ sub: "2", role: "ADMIN" })).toBeUndefined();
  });
});
