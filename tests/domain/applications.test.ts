import { describe, expect, it } from "vitest";
import {
  assertApplicationPending,
  assertCanApply,
  assertSeatAvailable,
} from "@/lib/domain/applications";

describe("application rules", () => {
  const base = {
    subjectStatus: "APPROVED",
    capacity: 2,
    usedSeats: 0,
    hasLiveAssignment: false,
    existingApplicationStatus: null,
  };

  it("accepts a candidate on an approved subject with free seats", () => {
    expect(() => assertCanApply(base)).not.toThrow();
  });

  it("rejects a subject that is not approved", () => {
    expect(() => assertCanApply({ ...base, subjectStatus: "SUBMITTED" })).toThrow(
      /pas ouvert/,
    );
  });

  it("rejects a duplicate pending application", () => {
    expect(() =>
      assertCanApply({ ...base, existingApplicationStatus: "PENDING" }),
    ).toThrow(/déjà une candidature/);
  });

  it("rejects a student who already has a definitive assignment", () => {
    expect(() => assertCanApply({ ...base, hasLiveAssignment: true })).toThrow(
      /affectation définitive/,
    );
  });

  it("rejects a full subject", () => {
    expect(() =>
      assertCanApply({ ...base, capacity: 1, usedSeats: 1 }),
    ).toThrow(/complet/);
  });

  it("only lets a pending application be withdrawn", () => {
    expect(() => assertApplicationPending("PENDING")).not.toThrow();
    expect(() => assertApplicationPending("ACCEPTED")).toThrow(/déjà été traitée/);
  });

  it("checks seat availability at decision time", () => {
    expect(() => assertSeatAvailable(2, 1)).not.toThrow();
    expect(() => assertSeatAvailable(1, 1)).toThrow(/capacité/);
  });
});
