import { describe, expect, it } from "vitest";
import {
  assertJuryComposition,
  assertNoConflicts,
  assertReportAllowed,
  assertValidSlot,
  findConflicts,
  rangesOverlap,
} from "@/lib/domain/defenses";

const TODAY = "2026-11-14";

describe("defense scheduling rules", () => {
  it("accepts a slot inside the day and in the future", () => {
    expect(() =>
      assertValidSlot("2026-12-01", "09:00", "10:00", TODAY),
    ).not.toThrow();
  });

  it("rejects a past date, an inverted slot and out-of-hours slots", () => {
    expect(() => assertValidSlot("2026-11-01", "09:00", "10:00", TODAY)).toThrow(
      /passée/,
    );
    expect(() => assertValidSlot("2026-12-01", "10:00", "09:00", TODAY)).toThrow(
      /après/,
    );
    expect(() => assertValidSlot("2026-12-01", "07:00", "09:00", TODAY)).toThrow(
      /08:00/,
    );
    expect(() => assertValidSlot("2026-12-01", "17:00", "19:00", TODAY)).toThrow(
      /18:00/,
    );
  });

  it("requires exactly three distinct jury members with a president", () => {
    expect(() =>
      assertJuryComposition({
        memberIds: ["a", "b", "c"],
        presidentId: "a",
        supervisorId: "s",
      }),
    ).not.toThrow();
    expect(() =>
      assertJuryComposition({
        memberIds: ["a", "b"],
        presidentId: "a",
        supervisorId: "s",
      }),
    ).toThrow(/trois/);
    expect(() =>
      assertJuryComposition({
        memberIds: ["a", "a", "b"],
        presidentId: "a",
        supervisorId: "s",
      }),
    ).toThrow(/trois/);
    expect(() =>
      assertJuryComposition({
        memberIds: ["a", "b", "c"],
        presidentId: "d",
        supervisorId: "s",
      }),
    ).toThrow(/président/);
  });

  it("keeps the supervisor out of the jury", () => {
    expect(() =>
      assertJuryComposition({
        memberIds: ["a", "b", "s"],
        presidentId: "a",
        supervisorId: "s",
      }),
    ).toThrow(/encadrant/);
  });

  it("detects overlapping ranges only", () => {
    expect(rangesOverlap("09:00", "10:00", "09:30", "10:30")).toBe(true);
    expect(rangesOverlap("09:00", "10:00", "10:00", "11:00")).toBe(false);
    expect(rangesOverlap("09:00", "10:00", "11:00", "12:00")).toBe(false);
  });

  it("reports room, jury, student and supervisor conflicts", () => {
    const existing = [
      {
        id: "d1",
        roomId: "room-1",
        startTime: "09:00",
        endTime: "10:00",
        juryIds: ["j1", "j2", "j3"],
        studentId: "s1",
        supervisorId: "sup1",
      },
    ];
    const conflicts = findConflicts(
      {
        id: "new",
        roomId: "room-1",
        startTime: "09:30",
        endTime: "10:30",
        juryIds: ["j2", "j4", "j5"],
        studentId: "s1",
        supervisorId: "sup1",
      },
      existing,
    );
    expect(conflicts.join(" ")).toMatch(/salle/);
    expect(conflicts.join(" ")).toMatch(/jury/);
    expect(conflicts.join(" ")).toMatch(/étudiant/);
    expect(conflicts.join(" ")).toMatch(/encadrant/);
  });

  it("allows a non-overlapping defense in the same room", () => {
    expect(() =>
      assertNoConflicts(
        {
          id: "new",
          roomId: "room-1",
          startTime: "10:00",
          endTime: "11:00",
          juryIds: ["j1", "j2", "j3"],
          studentId: "s2",
          supervisorId: "sup2",
        },
        [
          {
            id: "d1",
            roomId: "room-1",
            startTime: "09:00",
            endTime: "10:00",
            juryIds: ["j1", "j2", "j3"],
            studentId: "s1",
            supervisorId: "sup1",
          },
        ],
      ),
    ).not.toThrow();
  });

  it("limits report uploads to the president or the administration", () => {
    expect(() =>
      assertReportAllowed({
        status: "SCHEDULED",
        role: "ADMIN",
        isPresident: false,
      }),
    ).not.toThrow();
    expect(() =>
      assertReportAllowed({
        status: "HELD",
        role: "TEACHER",
        isPresident: true,
      }),
    ).not.toThrow();
    expect(() =>
      assertReportAllowed({
        status: "SCHEDULED",
        role: "TEACHER",
        isPresident: false,
      }),
    ).toThrow(/président/);
    expect(() =>
      assertReportAllowed({
        status: "REPORT_SUBMITTED",
        role: "ADMIN",
        isPresident: false,
      }),
    ).toThrow(/programmée/);
  });
});
