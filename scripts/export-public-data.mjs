import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadTypeScript(relativePath, dependencies = {}) {
  const filePath = path.join(root, relativePath);
  const source = fs.readFileSync(filePath, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  const loadDependency = (name) => {
    if (Object.hasOwn(dependencies, name)) return dependencies[name];
    throw new Error(`Unexpected dependency "${name}" in ${relativePath}`);
  };
  new Function("exports", "require", compiled)(exports, loadDependency);
  return exports;
}

const catalog = loadTypeScript("src/features/workouts/catalog.ts");
const mockData = loadTypeScript("src/features/workouts/mock-data.ts", {
  "./catalog": catalog,
});
const outputDirectory = path.join(root, "public", "data");
fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(
  path.join(outputDirectory, "exercises.json"),
  `${JSON.stringify(catalog.exerciseCatalog, null, 2)}\n`,
);
fs.writeFileSync(
  path.join(outputDirectory, "workout-plans.json"),
  `${JSON.stringify([mockData.demoWorkoutWorkspace.plan], null, 2)}\n`,
);
