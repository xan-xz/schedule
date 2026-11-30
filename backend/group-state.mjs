/** Public lifecycle metadata only; this helper never grants identity or access. */
export function isGroupActive(group) {
  // Minimal legacy calendar payloads omit the catalog entirely.
  if (!group || typeof group !== "object") return true;
  if (
    group.deleted === true ||
    group.deletedAt ||
    group.deleted_at ||
    group.status === "deleted"
  )
    return false;
  // Explicit restoration overrides old archive markers, but never deletion.
  if (Object.hasOwn(group, "archivedAt") && group.archivedAt !== undefined)
    return group.archivedAt === null;
  return !(
    group.archived === true ||
    group.archived_at ||
    group.status === "archived"
  );
}

export const UNASSIGNED_FACULTY = "__unassigned__";
export const PUBLIC_DEFAULT_FACULTY_LABELS = {
  ru: "Факультет бизнеса и цифровых технологий",
  kk: "Бизнес және цифрлық технологиялар факультеті",
  en: "Faculty of Business and Digital Technologies",
};
export const groupFaculty = (group) => group?.facultyId || UNASSIGNED_FACULTY;

const courseNumber = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 4
    ? String(number)
    : "";
};

export const groupCourse = (group) => {
  const explicit = courseNumber(group?.course);
  if (explicit) return explicit;
  const cohort = String(group?.code || group?.name || "").match(
    /\b\d{2}-\d{3}-(\d{2})-\d{2}\b/,
  )?.[1];
  const inferred = cohort ? 27 - Number(cohort) : 2;
  return inferred >= 1 && inferred <= 4 ? String(inferred) : "";
};

export function courseChoices(data) {
  const courses = new Set(
    (data.groups || []).filter(isGroupActive).map(groupCourse).filter(Boolean),
  );
  return [...courses]
    .sort((a, b) => Number(a) - Number(b))
    .map((id) => ({ id, name: id + " курс" }));
}

export function facultyChoices(data, unassignedLabel, course = "") {
  const populated = new Set(
    (data.groups || [])
      .filter(
        (group) =>
          isGroupActive(group) && (!course || groupCourse(group) === course),
      )
      .map(groupFaculty),
  );
  return [
    ...(data.faculties || []).filter((faculty) => populated.has(faculty.id)),
    ...(populated.has(UNASSIGNED_FACULTY)
      ? [{ id: UNASSIGNED_FACULTY, name: unassignedLabel }]
      : []),
  ];
}

export function specialtyChoices(data, course = "", faculty = "") {
  return [
    ...new Set(
      (data.groups || [])
        .filter(
          (group) =>
            isGroupActive(group) &&
            (!course || groupCourse(group) === course) &&
            (!faculty || groupFaculty(group) === faculty) &&
            group.specialty?.trim(),
        )
        .map((group) => group.specialty.trim()),
    ),
  ].sort((a, b) => a.localeCompare(b, "ru"));
}
