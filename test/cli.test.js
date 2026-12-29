import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const bin = fileURLToPath(new URL("../bin/orchestrator.js", import.meta.url));

function setup() {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "orchestrator-"));
  const write = (file, content) => {
    fs.mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
    fs.writeFileSync(path.join(cwd, file), content);
  };
  write("specs/a.spec.ts", 'it("a", { tags: "@smoke" }, () => {});');
  write("specs/b.spec.ts", 'it("b", { tags: "@smoke" }, () => {});');
  write("specs/c.spec.ts", 'it("c", { tags: "@other" }, () => {});');
  write("orchestrator.json", JSON.stringify({
    parallelizm: 2,
    browsers: ["chrome"],
    timeout: "5m",
    specsHomePath: "specs/",
    specsDockerPath: "specs/",
    mochawesomeJSONPath: "mocha/*.json",
    reportPath: "reports",
  }));
  const suite = {
    uuid: "suite", title: "chrome", fullFile: "", file: "",
    beforeHooks: [], afterHooks: [], suites: [],
    tests: [{
      uuid: "test", parentUUID: "suite", title: "works", fullTitle: "chrome works",
      timedOut: null, duration: 1000, state: "passed", speed: "fast",
      pass: true, fail: false, pending: false, skipped: false, isHook: false,
      context: null, code: "", err: {},
    }],
    passes: ["test"], failures: [], pending: [], skipped: [],
    duration: 1000, root: false, rootEmpty: false, _timeout: 2000,
  };
  write("mocha/a.json", JSON.stringify({
    stats: {
      suites: 1, tests: 1, passes: 1, pending: 0, failures: 0,
      start: "2026-01-01T00:00:00.000Z", end: "2026-01-01T00:00:01.000Z",
      duration: 1000, testsRegistered: 1, passPercent: 100, pendingPercent: 0,
      other: 0, hasOther: false, skipped: 0, hasSkipped: false,
    },
    results: [{
      ...suite, uuid: "root", title: "", fullFile: "specs/a.spec.ts", file: "specs/a.spec.ts",
      tests: [], passes: [], suites: [suite], duration: 0, root: true, rootEmpty: true,
    }],
    meta: {},
  }));
  return cwd;
}

function run(args) {
  const cwd = setup();
  process.on("exit", () => fs.rmSync(cwd, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [bin, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, SILENT: "true", CYPRESS_grepTags: "@smoke" },
  });
  assert.equal(result.status, 0, result.stderr);
  return { cwd, stdout: result.stdout };
}

function assertDivided(stdout) {
  assert.match(stdout, /^commands=/);
  const commands = JSON.parse(stdout.trim().slice("commands=".length)).join("\n");
  assert.match(commands, /specs\/a\.spec\.ts/);
  assert.match(commands, /specs\/b\.spec\.ts/);
  assert.doesNotMatch(commands, /c\.spec\.ts/);
}

test("divide prints only the command matrix, filtered by tag", () => {
  assertDivided(run(["--config", "orchestrator.json", "--gh", "divide"]).stdout);
});

test("divide falls back to the bundled orchestrator.json", () => {
  assertDivided(run([
    "--gh", "divide", "--specsHomePath", "specs/", "--specsDockerPath", "specs/",
  ]).stdout);
});

test("merge writes the report and the execution times", () => {
  const { cwd } = run([
    "--config", "orchestrator.json", "--gh", "merge", "--analyseReport", "true",
  ]);
  const read = (file) => JSON.parse(fs.readFileSync(path.join(cwd, file), "utf8"));
  assert.equal(read("reports/mochawesome.json").stats.passes, 1);
  assert.ok(fs.existsSync(path.join(cwd, "reports/mochawesome.html")));
  assert.deepEqual(read("executionTimeReport/specsExecutionTime-chrome.json"), [
    { specName: "a.spec.ts", duration: "0:01" },
  ]);
});
