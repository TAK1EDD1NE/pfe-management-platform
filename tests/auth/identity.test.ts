import { describe, expect, it } from "vitest";
import { roleFor } from "@/lib/auth/guards";
import { checkEstinEmail } from "@/lib/estin/identity";
import type { AuthenticatedUser } from "@/lib/estin/identity";

function userWithRoles(roles: AuthenticatedUser["roles"]): AuthenticatedUser {
  return {
    personId: "ens-0010",
    roles,
    departmentId: "dep-0002",
    username: "ens-0010",
    name: "Meriem Lounis",
    email: "ens-0010@estin.dz",
  };
}

describe("socle identity mapping", () => {
  it("maps socle roles to PFE application roles", () => {
    expect(roleFor(userWithRoles(["administration"]))).toBe("ADMIN");
    expect(roleFor(userWithRoles(["teacher"]))).toBe("TEACHER");
    expect(roleFor(userWithRoles(["teacher", "department-head"]))).toBe("TEACHER");
    expect(roleFor(userWithRoles(["student"]))).toBe("STUDENT");
  });

  it("keeps accounts without a socle role locked out (closed by default)", () => {
    expect(roleFor(userWithRoles([]))).toBeNull();
  });

  it("accepts only @estin.dz addresses for login (socle P1 rule)", () => {
    expect(checkEstinEmail(" ens-0010@estin.dz ")).toEqual({ ok: true, email: "ens-0010@estin.dz" });
    expect(checkEstinEmail("someone@gmail.com").ok).toBe(false);
    expect(checkEstinEmail("").ok).toBe(false);
  });
});
