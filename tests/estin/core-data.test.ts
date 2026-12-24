import { describe, expect, it, vi } from "vitest";
import { coreData, CoreDataError } from "@/lib/estin/core-data/client";
import {
  getReferenceData,
  getStudent,
  listTeachers,
  loadDirectory,
  studentsByIds,
  studentView,
} from "@/lib/services/reference";

describe("client du référentiel ESTIN (P2)", () => {
  it("paginates and filters students through the contract operations", async () => {
    const students = await coreData.listStudents(
      { departmentId: "dep-0002" },
      "test-token",
    );
    expect(students).toHaveLength(6);
    expect(students.every((student) => student.departmentId === "dep-0002")).toBe(true);
  });

  it("reads a single student and reports 404 as null", async () => {
    const student = await getStudent("etu-0083");
    expect(student?.firstName).toBe("Karim");
    await expect(getStudent("etu-9999")).resolves.toBeNull();
  });

  it("resolves students by ids in one call", async () => {
    const map = await studentsByIds(["etu-0083", "etu-0089", "etu-0083"]);
    expect(map.size).toBe(2);
    expect(map.get("etu-0089")?.cohortId).toBe("pro-2026-3cs-cyb");
  });

  it("maps error bodies { code, message, detail } to CoreDataError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({ code: "AUTH_FORBIDDEN", message: "Accès refusé.", detail: {} }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    try {
      await coreData.listStudents({}, "token");
      expect.unreachable("should throw");
    } catch (error) {
      expect(error).toBeInstanceOf(CoreDataError);
      expect((error as CoreDataError).status).toBe(403);
      expect((error as CoreDataError).code).toBe("AUTH_FORBIDDEN");
    } finally {
      const { installCoreDataMock } = await import("../helpers/core-data");
      installCoreDataMock();
    }
  });

  it("exposes departments, cohorts, groups, teachers and rooms for the admin screens", async () => {
    const reference = await getReferenceData();
    expect(reference.departments).toHaveLength(3);
    expect(reference.cohorts.map((cohort) => cohort.code)).toContain("3CS-IA");
    expect(reference.groups).toHaveLength(3);
    expect(reference.teachers.length).toBeGreaterThanOrEqual(8);
    expect(reference.rooms.map((room) => room.id)).not.toContain("sal-x900");
  });

  it("labels a student from the socle directory (department, cohort, group names)", async () => {
    const [directory, teachers] = await Promise.all([loadDirectory(), listTeachers()]);
    expect(teachers.length).toBeGreaterThanOrEqual(8);
    const map = await studentsByIds(["etu-0083"]);
    const view = studentView(directory, map.get("etu-0083"), "etu-0083");
    expect(view).toEqual({
      studentFirstName: "Karim",
      studentLastName: "Ouali",
      studentNumber: "2022-0001",
      departmentName: "Département intelligence artificielle et science des données",
      cohortCode: "3CS-IA",
      groupName: "Groupe 1",
    });
  });
});
