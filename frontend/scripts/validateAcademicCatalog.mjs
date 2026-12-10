import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dataDirectory = fileURLToPath(new URL("../data/", import.meta.url));
const publicDirectory = fileURLToPath(new URL("../public/", import.meta.url));
const levels = ["SSC", "HSC"];
const noteFolderAliases = {
  HSC: {
    AGR: "AS",
    BIO: "BLG",
    CCG: "CGG",
    ECO: "ECN",
    FBI: "FIB",
    HIS: "HST",
    HMT: "MAT",
    LOG: "LGC",
    SWK: "SW"
  },
  SSC: {
    BUS: "ent",
    CIV: "cvc",
    HIN: "hnd",
    HMS: "hom",
    HMT: "him"
  }
};
const hscSectionFolders = {
  extra: "sohopath",
  poem: "poetry",
  prose: "prose"
};
const banglaResourceExpectations = {
  SSC: {
    1: ["mcq", "cq", "notes"],
    2: ["mcq", "notes"]
  },
  HSC: {
    1: ["mcq", "cq", "notes"],
    2: []
  }
};

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function exactFileExists(relativePath) {
  let currentPath = publicDirectory;

  for (const segment of relativePath.split("/")) {
    let entries;
    try {
      entries = readdirSync(currentPath);
    } catch {
      return false;
    }

    if (!entries.includes(segment)) return false;
    currentPath = join(currentPath, segment);
  }

  try {
    return statSync(currentPath).isFile();
  } catch {
    return false;
  }
}

function notesFileCandidates(level, subject, paper, chapter) {
  const resource = paper.resources.find((item) => item.type === "notes");
  if (!resource) return [];

  const folders = resource.folder.replace(/^\/+/, "").split("/");
  const alias = noteFolderAliases[level]?.[subject.shortCode];
  if (alias) {
    folders[folders.length - 1] = level === "HSC"
      ? `${alias}-${paper.paper === 1 ? "1st" : "2nd"}`
      : alias;
  }

  const folder = folders.join("/");
  const candidates = [`${folder}/${chapter.number}.md`];
  if (level !== "HSC") return candidates;

  const resolvedFolderName = folders[folders.length - 1];
  const subjectPrefix = resolvedFolderName.replace(/-(?:1st|2nd)$/i, "").toLowerCase();
  const filename = `${subjectPrefix}-${chapter.number}.md`;
  const sectionFolder = hscSectionFolders[chapter.section];

  if (sectionFolder) {
    const sectionNumber = paper.chapters
      .filter((item) => item.section === chapter.section)
      .findIndex((item) => item.number === chapter.number) + 1;
    candidates.push(
      `${folder}/${sectionFolder}/${subjectPrefix}-${sectionNumber}.md`,
      `${folder}/${sectionFolder}/${filename}`
    );
  }
  candidates.push(`${folder}/${filename}`);
  return [...new Set(candidates)];
}

let validatedNotesChapterCount = 0;

for (const level of levels) {
  const directory = join(dataDirectory, level);
  const subjectFiles = readdirSync(directory).filter((file) => file.endsWith(".json"));
  const subjectCodes = new Set();
  const paperCodes = new Set();

  for (const file of subjectFiles) {
    const subject = JSON.parse(readFileSync(join(directory, file), "utf8"));
    assert(typeof subject.name === "string" && subject.name.trim(), `${level}/${file}: missing name`);
    assert(typeof subject.shortCode === "string" && subject.shortCode.trim(), `${level}/${file}: missing shortCode`);
    assert(!subjectCodes.has(subject.shortCode), `${level}/${file}: duplicate subject shortCode`);
    subjectCodes.add(subject.shortCode);
    assert(Array.isArray(subject.papers) && subject.papers.length > 0, `${level}/${file}: missing papers`);

    for (const paper of subject.papers) {
      const location = `${level}/${file} paper ${paper.paper}`;
      assert(typeof paper.code === "string" && paper.code.trim(), `${location}: missing code`);
      assert(!paperCodes.has(paper.code), `${location}: duplicate paper code`);
      paperCodes.add(paper.code);
      assert(Array.isArray(paper.resources), `${location}: resources must be an array`);
      assert(Array.isArray(paper.chapters), `${location}: chapters must be an array`);
      assert(
        !("hasMCQ" in paper) && !("hasCQ" in paper) && !("notesFolder" in paper),
        `${location}: legacy resource fields remain`
      );

      const resourceTypes = paper.resources.map((resource) => resource?.type);
      assert(
        resourceTypes.every((type) => typeof type === "string" && /^[a-z][a-z0-9-]*$/.test(type)),
        `${location}: resource types must be lowercase slugs`
      );
      assert(new Set(resourceTypes).size === resourceTypes.length, `${location}: duplicate resource type`);
      assert(
        paper.resources.every((resource) =>
          resource.type !== "notes" || (typeof resource.folder === "string" && resource.folder.trim())
        ),
        `${location}: notes resource requires a folder`
      );
      assert(
        paper.chapters.every((chapter) =>
          Number.isFinite(Number(chapter.number)) && typeof chapter.title === "string" && chapter.title.trim()
        ),
        `${location}: chapters require a number and title`
      );

      const notesResource = paper.resources.find((resource) => resource.type === "notes");
      if (notesResource) {
        if (notesResource.chapterNumbers !== undefined) {
          assert(
            Array.isArray(notesResource.chapterNumbers) &&
              new Set(notesResource.chapterNumbers).size === notesResource.chapterNumbers.length &&
              notesResource.chapterNumbers.every((number) =>
                paper.chapters.some((chapter) => Number(chapter.number) === Number(number))
              ),
            `${location}: notes chapterNumbers must uniquely reference existing chapters`
          );
        }

        const availableChapters = paper.chapters.filter((chapter) =>
          !Array.isArray(notesResource.chapterNumbers) ||
          notesResource.chapterNumbers.some((number) => Number(number) === Number(chapter.number))
        );
        assert(availableChapters.length > 0, `${location}: notes resource has no available chapters`);

        for (const chapter of availableChapters) {
          const candidates = notesFileCandidates(level, subject, paper, chapter);
          assert(
            candidates.some(exactFileExists),
            `${location} chapter ${chapter.number}: no notes file found (${candidates.join(", ")})`
          );
          validatedNotesChapterCount++;
        }
      }
    }
  }

  const bangla = JSON.parse(readFileSync(join(directory, "bng.json"), "utf8"));
  for (const [paperNumber, expectedTypes] of Object.entries(banglaResourceExpectations[level])) {
    const paper = bangla.papers.find((item) => item.paper === Number(paperNumber));
    assert(paper, `${level}/bng.json: missing paper ${paperNumber}`);
    const actualTypes = paper.resources.map((resource) => resource.type).sort();
    assert(
      JSON.stringify(actualTypes) === JSON.stringify([...expectedTypes].sort()),
      `${level}/bng.json paper ${paperNumber}: expected resources ${expectedTypes.join(", ")}`
    );
  }
}

console.log(`Academic catalogs are valid; verified ${validatedNotesChapterCount} notes chapter paths.`);
