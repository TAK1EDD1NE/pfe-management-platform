import { describe, expect, it } from "vitest";
import {
  MAX_OPEN_SUBJECTS,
  DomainError,
  assertReviewComment,
  assertTeacherQuota,
  assertTransition,
  canEditSubject,
  isOpenStatus,
  nextStatuses,
} from "@/lib/domain/subjects";

describe("subject lifecycle", () => {
  it("lets a teacher submit their own draft", () => {
    expect(() => assertTransition("DRAFT", "SUBMITTED", "TEACHER")).not.toThrow();
  });

  it("does not let an admin submit a teacher's draft", () => {
    expect(() => assertTransition("DRAFT", "SUBMITTED", "ADMIN")).toThrow(
      DomainError,
    );
  });

  it("lets an admin approve a topic under review", () => {
    expect(() =>
      assertTransition("UNDER_REVIEW", "APPROVED", "ADMIN"),
    ).not.toThrow();
  });

  it("does not let a teacher approve their own topic", () => {
    expect(() =>
      assertTransition("UNDER_REVIEW", "APPROVED", "TEACHER"),
    ).toThrow(/ne peut pas/);
  });

  it("rejects transitions that are not in the workflow", () => {
    expect(() => assertTransition("DRAFT", "APPROVED", "ADMIN")).toThrow(
      /Transition impossible/,
    );
  });

  it("requires a comment when refusing or requesting changes", () => {
    expect(() => assertReviewComment("REFUSED", "")).toThrow(/motif/);
    expect(() => assertReviewComment("CHANGES_REQUESTED", "   ")).toThrow(
      /motif/,
    );
    expect(() =>
      assertReviewComment("CHANGES_REQUESTED", "Préciser les objectifs"),
    ).not.toThrow();
    expect(() => assertReviewComment("APPROVED", "")).not.toThrow();
  });

  it("caps a teacher at three open topics", () => {
    expect(() => assertTeacherQuota(MAX_OPEN_SUBJECTS - 1)).not.toThrow();
    expect(() => assertTeacherQuota(MAX_OPEN_SUBJECTS)).toThrow(/3 sujets/);
  });

  it("only allows the owner to edit drafts and requested changes", () => {
    expect(
      canEditSubject({ status: "DRAFT", role: "TEACHER", isOwner: true }),
    ).toBe(true);
    expect(
      canEditSubject({
        status: "CHANGES_REQUESTED",
        role: "TEACHER",
        isOwner: true,
      }),
    ).toBe(true);
    expect(
      canEditSubject({ status: "SUBMITTED", role: "TEACHER", isOwner: true }),
    ).toBe(false);
    expect(
      canEditSubject({ status: "DRAFT", role: "TEACHER", isOwner: false }),
    ).toBe(false);
    expect(
      canEditSubject({ status: "DRAFT", role: "ADMIN", isOwner: true }),
    ).toBe(false);
  });

  it("counts only open statuses against the quota", () => {
    expect(isOpenStatus("APPROVED")).toBe(true);
    expect(isOpenStatus("DRAFT")).toBe(false);
    expect(isOpenStatus("CLOSED")).toBe(false);
    expect(nextStatuses("UNDER_REVIEW")).toEqual([
      "APPROVED",
      "REFUSED",
      "CHANGES_REQUESTED",
    ]);
  });
});
