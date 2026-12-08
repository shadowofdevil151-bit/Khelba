import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dataDirectory = fileURLToPath(new URL("../data/", import.meta.url));
const levels = ["SSC", "HSC"];
const banglaResourceExpectations = {
  SSC: {
    1: ["mcq", "cq", "notes"],
    2: ["mcq", "notes"]
  },
  HSC: {
    1: ["mcq", "cq", "notes"],
    2: ["notes"]
  }
};

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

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

console.log("Academic catalogs are valid.");
