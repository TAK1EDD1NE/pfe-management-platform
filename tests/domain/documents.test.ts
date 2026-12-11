import { describe, expect, it } from "vitest";
import {
  MAX_DOCUMENT_BYTES,
  assertDocumentFile,
  assertDownloadAllowed,
  assertUploadAllowed,
  dossierState,
} from "@/lib/domain/documents";

describe("document rules", () => {
  it("marks a dossier complete only when the three documents are present", () => {
    expect(dossierState(["AUTHORIZATION", "THESIS"]).complete).toBe(false);
    expect(dossierState(["AUTHORIZATION", "THESIS"]).missing).toEqual([
      "PLAGIARISM",
    ]);
    expect(
      dossierState(["AUTHORIZATION", "THESIS", "PLAGIARISM"]).complete,
    ).toBe(true);
    expect(dossierState([]).missing).toHaveLength(3);
  });

  it("accepts only PDF files under the size limit", () => {
    expect(() => assertDocumentFile("application/pdf", 1024)).not.toThrow();
    expect(() => assertDocumentFile("image/png", 1024)).toThrow(/PDF/);
    expect(() => assertDocumentFile("application/pdf", 0)).toThrow(/vide/);
    expect(() =>
      assertDocumentFile("application/pdf", MAX_DOCUMENT_BYTES + 1),
    ).toThrow(/15 Mo/);
  });

  it("lets only the supervisor upload the authorization", () => {
    expect(() =>
      assertUploadAllowed({
        kind: "AUTHORIZATION",
        role: "TEACHER",
        isSupervisor: true,
        isOwnerStudent: false,
      }),
    ).not.toThrow();
    expect(() =>
      assertUploadAllowed({
        kind: "AUTHORIZATION",
        role: "TEACHER",
        isSupervisor: false,
        isOwnerStudent: false,
      }),
    ).toThrow(/encadrant/);
    expect(() =>
      assertUploadAllowed({
        kind: "AUTHORIZATION",
        role: "STUDENT",
        isSupervisor: false,
        isOwnerStudent: true,
      }),
    ).toThrow(/encadrant/);
  });

  it("lets only the owner student upload the thesis and plagiarism report", () => {
    expect(() =>
      assertUploadAllowed({
        kind: "THESIS",
        role: "STUDENT",
        isSupervisor: false,
        isOwnerStudent: true,
      }),
    ).not.toThrow();
    expect(() =>
      assertUploadAllowed({
        kind: "PLAGIARISM",
        role: "STUDENT",
        isSupervisor: false,
        isOwnerStudent: false,
      }),
    ).toThrow(/étudiant concerné/);
  });

  it("limits downloads to the administration, the supervisor and the owner", () => {
    expect(() =>
      assertDownloadAllowed({ role: "ADMIN", isSupervisor: false, isOwnerStudent: false }),
    ).not.toThrow();
    expect(() =>
      assertDownloadAllowed({ role: "TEACHER", isSupervisor: true, isOwnerStudent: false }),
    ).not.toThrow();
    expect(() =>
      assertDownloadAllowed({
        role: "STUDENT",
        isSupervisor: false,
        isOwnerStudent: false,
      }),
    ).toThrow(/accès/);
  });
});
