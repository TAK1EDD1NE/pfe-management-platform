// Accès aux données de référence via l'API du noyau ESTIN (P2 — `/api/v1/core-data/…`).
// Aucune table locale d'étudiants, d'enseignants, de promotions, de groupes ou de salles :
// la plateforme PFE ne stocke que les identifiants (`etu-0083`, `ens-0010`, `sal-c101`…).
import {
  coreData,
  CoreDataError,
  type Cohort,
  type Department,
  type Group,
  type QueryParams,
  type Room,
  type Student,
  type Teacher,
} from "@/lib/estin/core-data/client";
import { coreDataToken } from "@/lib/estin/core-data/server";

export type { Cohort, Department, Group, Room, Student, Teacher };

export type ReferenceGroup = {
  id: string;
  code: string;
  label: string;
  cohortId: string;
};

export type ReferenceData = {
  departments: Array<{ id: string; code: string; name: string }>;
  cohorts: Array<{
    id: string;
    code: string;
    label: string;
    departmentId: string;
    groups: ReferenceGroup[];
  }>;
  groups: ReferenceGroup[];
  teachers: Array<{ id: string; firstName: string; lastName: string; departmentId: string }>;
  rooms: Array<{ id: string; label: string; capacity: number }>;
};

/** Listes déroulantes des écrans d'administration (départements, promotions, groupes, salles). */
export async function getReferenceData(): Promise<ReferenceData> {
  const [departments, cohorts, teachers, rooms] = await Promise.all([
    listDepartments(),
    listCohorts(),
    listTeachers(),
    listActiveRooms(),
  ]);
  const groups = cohorts.flatMap((cohort) =>
    cohort.groups.map((group) => ({
      id: group.id,
      code: group.code,
      label: group.label,
      cohortId: cohort.id,
    })),
  );
  return {
    departments: departments.map((department) => ({
      id: department.id,
      code: department.code,
      name: department.name,
    })),
    cohorts: cohorts.map((cohort) => ({
      id: cohort.id,
      code: cohort.code,
      label: cohort.label,
      departmentId: cohort.departmentId,
      groups: cohort.groups.map((group) => ({
        id: group.id,
        code: group.code,
        label: group.label,
        cohortId: cohort.id,
      })),
    })),
    groups,
    teachers: teachers.map((teacher) => ({
      id: teacher.id,
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      departmentId: teacher.departmentId,
    })),
    rooms: rooms.map((room) => ({
      id: room.id,
      label: room.label,
      capacity: room.capacity,
    })),
  };
}

export async function listTeachers(): Promise<Teacher[]> {
  return coreData.listTeachers({}, await coreDataToken());
}

export async function getTeacher(teacherId: string): Promise<Teacher | null> {
  try {
    return await coreData.getTeacher(teacherId, await coreDataToken());
  } catch (error) {
    if (error instanceof CoreDataError && error.status === 404) return null;
    throw error;
  }
}

export async function listDepartments(): Promise<Department[]> {
  return coreData.listDepartments(await coreDataToken());
}

export async function listCohorts(): Promise<Cohort[]> {
  return coreData.listCohorts({}, await coreDataToken());
}

export async function listActiveRooms(): Promise<Room[]> {
  return coreData.listRooms({ active: true }, await coreDataToken());
}

export async function listRooms(): Promise<Room[]> {
  return coreData.listRooms({}, await coreDataToken());
}

export async function getRoom(roomId: string): Promise<Room | null> {
  try {
    return await coreData.getRoom(roomId, await coreDataToken());
  } catch (error) {
    if (error instanceof CoreDataError && error.status === 404) return null;
    throw error;
  }
}

export async function listStudents(params: QueryParams = {}): Promise<Student[]> {
  return coreData.listStudents(params, await coreDataToken());
}

export async function getStudent(studentId: string): Promise<Student | null> {
  try {
    return await coreData.getStudent(studentId, await coreDataToken());
  } catch (error) {
    if (error instanceof CoreDataError && error.status === 404) return null;
    throw error;
  }
}

/**
 * Étudiants par identifiant. Un compte `student` n'a pas le droit de lister les étudiants :
 * le référentiel ne renvoie alors que sa propre fiche (403 sur les autres), d'où le repli
 * fiche par fiche.
 */
export async function studentsByIds(
  ids: string[],
): Promise<Map<string, Student>> {
  const unique = Array.from(new Set(ids));
  if (unique.length === 0) return new Map();
  try {
    const students = await coreData.listStudents(
      { ids: unique.join(","), pageSize: 100 },
      await coreDataToken(),
    );
    return new Map(students.map((student) => [student.id, student]));
  } catch (error) {
    if (!(error instanceof CoreDataError) || error.status !== 403) throw error;
    const results = await Promise.all(
      unique.map((id) => getStudent(id).catch(() => null)),
    );
    return new Map(
      results
        .filter((student): student is Student => Boolean(student))
        .map((student) => [student.id, student]),
    );
  }
}

export type Directory = {
  teachers: Map<string, Teacher>;
  departments: Map<string, Department>;
  cohorts: Map<string, Cohort>;
  groups: Map<string, Group & { cohortId: string }>;
};

/** Enseignants, départements, promotions et groupes indexés par identifiant. */
export async function loadDirectory(): Promise<Directory> {
  const [teachers, departments, cohorts] = await Promise.all([
    listTeachers(),
    listDepartments(),
    listCohorts(),
  ]);
  const groups = new Map<string, Group & { cohortId: string }>();
  for (const cohort of cohorts) {
    for (const group of cohort.groups) {
      groups.set(group.id, { ...group, cohortId: cohort.id });
    }
  }
  return {
    teachers: new Map(teachers.map((teacher) => [teacher.id, teacher])),
    departments: new Map(departments.map((department) => [department.id, department])),
    cohorts: new Map(cohorts.map((cohort) => [cohort.id, cohort])),
    groups,
  };
}

export type StudentView = {
  studentFirstName: string;
  studentLastName: string;
  studentNumber: string;
  departmentName: string;
  cohortCode: string;
  groupName: string;
};

export function studentView(directory: Directory, student: Student | undefined, studentId: string): StudentView {
  return {
    studentFirstName: student?.firstName ?? "Étudiant",
    studentLastName: student?.lastName ?? studentId,
    studentNumber: student?.registrationNumber ?? "—",
    departmentName:
      (student ? directory.departments.get(student.departmentId)?.name : undefined) ??
      student?.departmentId ??
      "—",
    cohortCode:
      (student ? directory.cohorts.get(student.cohortId)?.code : undefined) ??
      student?.cohortId ??
      "—",
    groupName:
      (student ? directory.groups.get(student.groupId)?.label : undefined) ??
      student?.groupId ??
      "—",
  };
}

export function teacherNames(
  directory: Directory,
  teacherId: string,
): { teacherFirstName: string; teacherLastName: string } {
  const teacher = directory.teachers.get(teacherId);
  return {
    teacherFirstName: teacher?.firstName ?? "Enseignant",
    teacherLastName: teacher?.lastName ?? teacherId,
  };
}

export type ActorInfo = {
  firstName: string;
  lastName: string;
  /** Rôle applicatif déduit du préfixe de l'identifiant du socle. */
  role: "ADMIN" | "TEACHER" | "STUDENT" | null;
};

/** Noms des auteurs d'actions du journal d'audit, résolus via le référentiel (P2). */
export async function resolveActors(
  ids: Array<string | null>,
): Promise<Map<string, ActorInfo>> {
  const unique = Array.from(
    new Set(ids.filter((id): id is string => Boolean(id))),
  );
  const result = new Map<string, ActorInfo>();
  if (unique.length === 0) return result;

  const directory = await loadDirectory();
  const studentIds = unique.filter((id) => id.startsWith("etu-"));
  const students = studentIds.length > 0 ? await studentsByIds(studentIds) : new Map();

  for (const id of unique) {
    if (id === "administration") {
      result.set(id, { firstName: "Administration", lastName: "", role: "ADMIN" });
      continue;
    }
    if (id.startsWith("ens-")) {
      const teacher = directory.teachers.get(id);
      result.set(id, {
        firstName: teacher?.firstName ?? "Enseignant",
        lastName: teacher?.lastName ?? id,
        role: "TEACHER",
      });
      continue;
    }
    if (id.startsWith("etu-")) {
      const student = students.get(id);
      result.set(id, {
        firstName: student?.firstName ?? "Étudiant",
        lastName: student?.lastName ?? id,
        role: "STUDENT",
      });
      continue;
    }
    if (id.startsWith("adm-")) {
      result.set(id, { firstName: "Administration", lastName: "", role: "ADMIN" });
      continue;
    }
    result.set(id, { firstName: id, lastName: "", role: null });
  }
  return result;
}
