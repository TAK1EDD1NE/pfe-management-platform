// Client de l'API du référentiel ESTIN (P2 — noyau de données).
// Contrat : contracts/referentiel.openapi.yaml (v1.0.0, copié de estin-plateforme) ;
// types générés par `npm run contracts:generate` (openapi-typescript).
import type { components } from "./referentiel";

export type Student = components["schemas"]["Student"];
export type Teacher = components["schemas"]["Teacher"];
export type Department = components["schemas"]["Department"];
export type Cohort = components["schemas"]["Cohort"];
export type Group = components["schemas"]["Group"];
export type Room = components["schemas"]["Room"];
export type AcademicYear = components["schemas"]["AcademicYear"];

export interface Pagination {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface Page<T> {
  data: T[];
  pagination: Pagination;
}

export class CoreDataError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly detail?: unknown,
  ) {
    super(message);
    this.name = "CoreDataError";
  }
}

function baseUrl(): string {
  return (process.env.CORE_DATA_URL ?? "http://localhost:4011").replace(/\/+$/, "");
}

/** Paramètres de requête du contrat (chaînes, nombres, booléens). */
export type QueryParams = Record<string, string | number | boolean | undefined>;

async function request<T>(
  path: string,
  params: QueryParams,
  token: string,
): Promise<T> {
  const url = new URL(`${baseUrl()}/api/v1/core-data${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    });
  } catch (error) {
    throw new CoreDataError(
      503,
      "CORE_DATA_UNAVAILABLE",
      `Le référentiel ESTIN est injoignable (${baseUrl()}) : ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (!response.ok) {
    let code = "CORE_DATA_ERROR";
    let message = `Le référentiel ESTIN a répondu ${response.status}.`;
    let detail: unknown;
    try {
      const body = (await response.json()) as {
        code?: string;
        message?: string;
        detail?: unknown;
      };
      code = body.code ?? code;
      message = body.message ?? message;
      detail = body.detail;
    } catch {
      // corps non JSON : message générique
    }
    throw new CoreDataError(response.status, code, message, detail);
  }
  return (await response.json()) as T;
}

async function listAll<T>(
  path: string,
  params: QueryParams,
  token: string,
): Promise<T[]> {
  const pageSize = 100;
  const first = await request<Page<T>>(path, { ...params, page: 1, pageSize }, token);
  const items = [...first.data];
  for (let page = 2; page <= first.pagination.totalPages; page += 1) {
    const next = await request<Page<T>>(
      path,
      { ...params, page, pageSize },
      token,
    );
    items.push(...next.data);
  }
  return items;
}

/** Opérations du contrat utilisées par le module PFE (lecture seule). */
export const coreData = {
  listStudents: (params: QueryParams, token: string) =>
    listAll<Student>("/students", params, token),
  getStudent: (studentId: string, token: string) =>
    request<Student>(`/students/${encodeURIComponent(studentId)}`, {}, token),

  listTeachers: (params: QueryParams, token: string) =>
    listAll<Teacher>("/teachers", params, token),
  getTeacher: (teacherId: string, token: string) =>
    request<Teacher>(`/teachers/${encodeURIComponent(teacherId)}`, {}, token),

  async listDepartments(token: string): Promise<Department[]> {
    const response = await request<{ data: Department[] }>("/departments", {}, token);
    return response.data;
  },

  async listAcademicYears(token: string): Promise<AcademicYear[]> {
    const response = await request<{ data: AcademicYear[] }>("/academic-years", {}, token);
    return response.data;
  },

  listCohorts: (params: QueryParams, token: string) =>
    listAll<Cohort>("/cohorts", params, token),
  getCohort: (cohortId: string, token: string) =>
    request<Cohort>(`/cohorts/${encodeURIComponent(cohortId)}`, {}, token),

  listRooms: (params: QueryParams, token: string) =>
    listAll<Room>("/rooms", params, token),
  getRoom: (roomId: string, token: string) =>
    request<Room>(`/rooms/${encodeURIComponent(roomId)}`, {}, token),
};
