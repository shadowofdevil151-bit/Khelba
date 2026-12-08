export const ACADEMIC_RESOURCE_TYPES = Object.freeze({
  MCQ: "mcq",
  CQ: "cq",
  NOTES: "notes"
});

export function getAcademicResource(paper, type) {
  return paper?.resources?.find((resource) => resource?.type === type) || null;
}

export function hasAcademicResource(paper, type) {
  return Boolean(getAcademicResource(paper, type));
}
