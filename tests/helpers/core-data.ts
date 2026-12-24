import { vi } from "vitest";

// Maquette de l'API du référentiel ESTIN (P2) pour les tests : même contrat que
// `platform/core-data/mock/server.mjs`, jeu de données réduit aux besoins des tests.

export const departments = [
  { id: "dep-0001", code: "CP", name: "Département du cycle préparatoire", headTeacherId: "ens-0001" },
  { id: "dep-0002", code: "IA", name: "Département intelligence artificielle et science des données", headTeacherId: "ens-0009" },
  { id: "dep-0003", code: "CYB", name: "Département cybersécurité", headTeacherId: "ens-0017" },
];

export const teachers = [
  { id: "ens-0001", staffNumber: "ENS-0001", title: "Pr", lastName: "Ferhat", firstName: "Amina", sex: "F", institutionalEmail: "amina.ferhat@estin.test", departmentId: "dep-0001", grade: "PR", employmentStatus: "permanent", domains: ["Analyse"], active: true },
  { id: "ens-0002", staffNumber: "ENS-0002", title: "Dr", lastName: "Yahiaoui", firstName: "Rayan", sex: "M", institutionalEmail: "rayan.yahiaoui@estin.test", departmentId: "dep-0001", grade: "MCA", employmentStatus: "permanent", domains: ["Algèbre"], active: true },
  { id: "ens-0003", staffNumber: "ENS-0003", title: "Dr", lastName: "Hamidi", firstName: "Anis", sex: "M", institutionalEmail: "anis.hamidi@estin.test", departmentId: "dep-0001", grade: "MCB", employmentStatus: "permanent", domains: ["Algorithmique"], active: true },
  { id: "ens-0009", staffNumber: "ENS-0009", title: "Pr", lastName: "Saidi", firstName: "Idir", sex: "M", institutionalEmail: "idir.saidi@estin.test", departmentId: "dep-0002", grade: "PR", employmentStatus: "permanent", domains: ["Apprentissage automatique"], active: true },
  { id: "ens-0010", staffNumber: "ENS-0010", title: "Dr", lastName: "Lounis", firstName: "Meriem", sex: "F", institutionalEmail: "meriem.lounis@estin.test", departmentId: "dep-0002", grade: "MCA", employmentStatus: "permanent", domains: ["Apprentissage profond"], active: true },
  { id: "ens-0015", staffNumber: "ENS-0015", title: "Dr", lastName: "Brahimi", firstName: "Yacine", sex: "M", institutionalEmail: "yacine.brahimi@estin.test", departmentId: "dep-0002", grade: "MCB", employmentStatus: "permanent", domains: ["Génie logiciel"], active: true },
  { id: "ens-0017", staffNumber: "ENS-0017", title: "Pr", lastName: "Cherif", firstName: "Yasmine", sex: "F", institutionalEmail: "yasmine.cherif@estin.test", departmentId: "dep-0003", grade: "PR", employmentStatus: "permanent", domains: ["Cryptographie"], active: true },
  { id: "ens-0018", staffNumber: "ENS-0018", title: "Dr", lastName: "Boukhalfa", firstName: "Lina", sex: "F", institutionalEmail: "lina.boukhalfa@estin.test", departmentId: "dep-0003", grade: "MCA", employmentStatus: "permanent", domains: ["Sécurité des réseaux"], active: true },
];

export const cohorts = [
  {
    id: "pro-2026-3cs-ia",
    code: "3CS-IA",
    label: "3e année cybersécurité/IA — intelligence artificielle (2026-2027)",
    level: "3CS",
    cycle: "ingénieur",
    departmentId: "dep-0002",
    academicYearId: "au-2026-2027",
    groups: [
      { id: "grp-2026-3cs-ia-g1", code: "G1", label: "Groupe 1" },
      { id: "grp-2026-3cs-ia-g2", code: "G2", label: "Groupe 2" },
    ],
    studentCount: 6,
  },
  {
    id: "pro-2026-3cs-cyb",
    code: "3CS-CYB",
    label: "3e année cybersécurité (2026-2027)",
    level: "3CS",
    cycle: "ingénieur",
    departmentId: "dep-0003",
    academicYearId: "au-2026-2027",
    groups: [{ id: "grp-2026-3cs-cyb-g1", code: "G1", label: "Groupe 1" }],
    studentCount: 4,
  },
];

export const rooms = [
  { id: "sal-b101", code: "B101", label: "Salle de TD B101", building: "Bloc B", floor: 1, type: "classroom", capacity: 40, examCapacity: 20, equipment: ["projector"], accessible: true, active: true },
  { id: "sal-b102", code: "B102", label: "Salle de TD B102", building: "Bloc B", floor: 1, type: "classroom", capacity: 40, examCapacity: 20, equipment: ["projector"], accessible: true, active: true },
  { id: "sal-d002", code: "D002", label: "Salle de soutenance", building: "Bloc D", floor: 0, type: "meeting_room", capacity: 60, examCapacity: 30, equipment: ["projector", "video_conference"], accessible: true, active: true },
  { id: "sal-x900", code: "X900", label: "Salle fermée", building: "Bloc X", floor: 0, type: "classroom", capacity: 30, examCapacity: 15, equipment: [], accessible: false, active: false },
];

export const students = [
  { id: "etu-0083", registrationNumber: "2022-0001", lastName: "Ouali", firstName: "Karim", sex: "M", institutionalEmail: "karim.ouali@etu.estin.test", cohortId: "pro-2026-3cs-ia", groupId: "grp-2026-3cs-ia-g1", level: "3CS", departmentId: "dep-0002", academicYearId: "au-2026-2027", entryYear: 2022, status: "enrolled" },
  { id: "etu-0084", registrationNumber: "2022-0002", lastName: "Taleb", firstName: "Sofiane", sex: "M", institutionalEmail: "sofiane.taleb@etu.estin.test", cohortId: "pro-2026-3cs-ia", groupId: "grp-2026-3cs-ia-g1", level: "3CS", departmentId: "dep-0002", academicYearId: "au-2026-2027", entryYear: 2022, status: "enrolled" },
  { id: "etu-0085", registrationNumber: "2022-0003", lastName: "Belkacem", firstName: "Mehdi", sex: "M", institutionalEmail: "mehdi.belkacem@etu.estin.test", cohortId: "pro-2026-3cs-ia", groupId: "grp-2026-3cs-ia-g1", level: "3CS", departmentId: "dep-0002", academicYearId: "au-2026-2027", entryYear: 2022, status: "enrolled" },
  { id: "etu-0086", registrationNumber: "2022-0004", lastName: "Djebbar", firstName: "Imane", sex: "F", institutionalEmail: "imane.djebbar@etu.estin.test", cohortId: "pro-2026-3cs-ia", groupId: "grp-2026-3cs-ia-g2", level: "3CS", departmentId: "dep-0002", academicYearId: "au-2026-2027", entryYear: 2022, status: "enrolled" },
  { id: "etu-0087", registrationNumber: "2022-0005", lastName: "Mansouri", firstName: "Chaima", sex: "F", institutionalEmail: "chaima.mansouri@etu.estin.test", cohortId: "pro-2026-3cs-ia", groupId: "grp-2026-3cs-ia-g2", level: "3CS", departmentId: "dep-0002", academicYearId: "au-2026-2027", entryYear: 2022, status: "enrolled" },
  { id: "etu-0088", registrationNumber: "2022-0006", lastName: "Meziane", firstName: "Nassim", sex: "M", institutionalEmail: "nassim.meziane@etu.estin.test", cohortId: "pro-2026-3cs-ia", groupId: "grp-2026-3cs-ia-g2", level: "3CS", departmentId: "dep-0002", academicYearId: "au-2026-2027", entryYear: 2022, status: "enrolled" },
  { id: "etu-0089", registrationNumber: "2022-0007", lastName: "Rahmani", firstName: "Lina", sex: "F", institutionalEmail: "lina.rahmani@etu.estin.test", cohortId: "pro-2026-3cs-cyb", groupId: "grp-2026-3cs-cyb-g1", level: "3CS", departmentId: "dep-0003", academicYearId: "au-2026-2027", entryYear: 2022, status: "enrolled" },
  { id: "etu-0090", registrationNumber: "2022-0008", lastName: "Cherif", firstName: "Rayan", sex: "M", institutionalEmail: "rayan.cherif@etu.estin.test", cohortId: "pro-2026-3cs-cyb", groupId: "grp-2026-3cs-cyb-g1", level: "3CS", departmentId: "dep-0003", academicYearId: "au-2026-2027", entryYear: 2022, status: "enrolled" },
];

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function notFound(): Response {
  return json(
    {
      code: "RESOURCE_NOT_FOUND",
      message: "La ressource demandée n'existe pas.",
      detail: {},
    },
    404,
  );
}

function paginate<T>(url: URL, items: T[]) {
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") ?? 20) || 20));
  return {
    data: items.slice((page - 1) * pageSize, page * pageSize),
    pagination: {
      page,
      pageSize,
      totalItems: items.length,
      totalPages: Math.max(1, Math.ceil(items.length / pageSize)),
    },
  };
}

function matchesText(query: string, haystack: string[]): boolean {
  const norm = (s: string) =>
    s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const q = norm(query);
  return haystack.some((value) => norm(value).includes(q));
}

/** Répond comme la maquette « données » de P2 (port 4011) pour le jeu de données ci-dessus. */
export function coreDataFetch(input: string | URL | Request): Promise<Response> {
  const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  const path = url.pathname.replace(/^\/api\/v1\/core-data/, "");
  const params = url.searchParams;

  const filterStudents = () => {
    const ids = params.get("ids")?.split(",").filter(Boolean);
    const q = params.get("q");
    return students.filter((student) => {
      if (ids && !ids.includes(student.id)) return false;
      if (params.get("departmentId") && student.departmentId !== params.get("departmentId")) return false;
      if (params.get("cohortId") && student.cohortId !== params.get("cohortId")) return false;
      if (params.get("groupId") && student.groupId !== params.get("groupId")) return false;
      if (q && !matchesText(q, [student.lastName, student.firstName, student.registrationNumber, student.id])) return false;
      return true;
    });
  };

  if (path === "/departments") return Promise.resolve(json({ data: departments }));
  if (path === "/academic-years") return Promise.resolve(json({ data: [] }));
  if (path === "/teachers") {
    const ids = params.get("ids")?.split(",").filter(Boolean);
    const q = params.get("q");
    const list = teachers.filter((teacher) => {
      if (ids && !ids.includes(teacher.id)) return false;
      if (params.get("departmentId") && teacher.departmentId !== params.get("departmentId")) return false;
      if (q && !matchesText(q, [teacher.lastName, teacher.firstName, teacher.id])) return false;
      return true;
    });
    return Promise.resolve(json(paginate(url, list)));
  }
  if (path.startsWith("/teachers/")) {
    const teacher = teachers.find((entry) => entry.id === decodeURIComponent(path.slice("/teachers/".length)));
    return Promise.resolve(teacher ? json(teacher) : notFound());
  }
  if (path === "/cohorts") {
    const ids = params.get("ids")?.split(",").filter(Boolean);
    return Promise.resolve(json(paginate(url, ids ? cohorts.filter((cohort) => ids.includes(cohort.id)) : cohorts)));
  }
  if (path === "/rooms") {
    const active = params.get("active");
    const list = rooms.filter((room) => (active === null ? true : room.active === (active === "true")));
    return Promise.resolve(json(paginate(url, list)));
  }
  if (path.startsWith("/rooms/")) {
    const room = rooms.find((entry) => entry.id === decodeURIComponent(path.slice("/rooms/".length)));
    return Promise.resolve(room ? json(room) : notFound());
  }
  if (path === "/students") return Promise.resolve(json(paginate(url, filterStudents())));
  if (path.startsWith("/students/")) {
    const student = students.find((entry) => entry.id === decodeURIComponent(path.slice("/students/".length)));
    return Promise.resolve(student ? json(student) : notFound());
  }
  return Promise.resolve(notFound());
}

/** Active la maquette P2 pour les tests (jeton statique, `fetch` simulé). */
export function installCoreDataMock(): void {
  process.env.CORE_DATA_URL = "http://core-data.test";
  process.env.CORE_DATA_TOKEN = "test-token";
  vi.stubGlobal("fetch", vi.fn(coreDataFetch));
}
