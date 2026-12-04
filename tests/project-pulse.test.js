// Run with: node --test tests/project-pulse.test.js
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "app/index.html"), "utf8");
const data = JSON.parse(fs.readFileSync(path.join(root, "app/project-data.json"), "utf8"));
const inlineScript = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];

function createFilterHooks() {
  assert.ok(inlineScript, "Project Pulse must keep its application script in index.html");
  const start = inlineScript.indexOf("      const fieldText =");
  const end = inlineScript.indexOf("      const populateDialog =", start);
  assert.notEqual(start, -1, "could not find the Project Pulse filter helpers");
  assert.notEqual(end, -1, "could not find the end of the Project Pulse filter helpers");

  const context = {
    Intl,
    Date,
    Number,
    searchInput: { value: "" },
    statusFilter: { value: "all" },
    sortSelect: { value: "name" },
    projects: [],
  };
  vm.createContext(context);
  vm.runInContext(
    `${inlineScript.slice(start, end)}
      globalThis.filterHooks = {
        setProjects(value) { projects = value; },
        getVisibleProjects,
        searchInput,
        statusFilter,
        sortSelect
      };`,
    context
  );
  return context.filterHooks;
}

test("project data follows the rich Project Pulse JSON contract", () => {
  assert.ok(Array.isArray(data.projects));
  assert.ok(data.projects.length > 0);

  const requiredFields = [
    "name",
    "owner",
    "status",
    "priority",
    "recentActivity",
    "lastUpdated",
    "summary",
    "milestone",
    "nextStep",
  ];
  const isoTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

  for (const [index, project] of data.projects.entries()) {
    for (const field of requiredFields) {
      assert.equal(typeof project[field], "string", `project ${index} must have string ${field}`);
      assert.ok(project[field].trim(), `project ${index} must have non-empty ${field}`);
    }
    assert.match(project.lastUpdated, isoTimestamp, `project ${index} lastUpdated must be ISO UTC`);
    assert.ok(Number.isFinite(Date.parse(project.lastUpdated)), `project ${index} lastUpdated must be a real date`);
  }
});

test("HTML exposes labeled search/filter/sort controls and dialog hooks", () => {
  assert.match(html, /<form id="project-controls"[^>]*role="search"[^>]*hidden>/);
  assert.match(html, /<label for="project-search">/);
  assert.match(html, /<input id="project-search"[^>]*type="search"/);
  assert.match(html, /<label for="status-filter">/);
  assert.match(html, /<select id="status-filter"[\s\S]*?value="on-track"[\s\S]*?value="at-risk"[\s\S]*?value="blocked"/);
  assert.match(html, /<label for="project-sort">/);
  assert.match(html, /<select id="project-sort"[\s\S]*?value="name"[\s\S]*?value="status"[\s\S]*?value="lastUpdated"/);
  assert.match(html, /<button id="retry-load" type="button" hidden>/);
  assert.match(html, /<dialog id="project-dialog"[^>]*aria-labelledby="dialog-title"[^>]*aria-describedby="dialog-summary">/);
  for (const id of ["dialog-title", "dialog-summary", "dialog-owner", "dialog-status", "dialog-priority",
    "dialog-updated", "dialog-milestone", "dialog-next-step", "dialog-activity", "dialog-close"]) {
    assert.match(html, new RegExp(`id="${id}"`), `dialog must include ${id}`);
  }
  assert.match(html, /searchInput\.addEventListener\("input", renderProjects\)/);
  assert.match(html, /statusFilter\.addEventListener\("change", renderProjects\)/);
  assert.match(html, /sortSelect\.addEventListener\("change", renderProjects\)/);
  assert.match(html, /retryButton\.addEventListener\("click", loadProjects\)/);
  assert.match(html, /card\.querySelector\("\.details-button"\)\.addEventListener\("click", \(\) => populateDialog\(project\)\)/);
  assert.match(html, /document\.querySelector\("#dialog-close"\)\.addEventListener\("click", \(\) => projectDialog\.close\(\)\)/);
  assert.match(html, /if \(event\.target === projectDialog\) projectDialog\.close\(\)/);
  assert.match(html, /projectDialog\.showModal\(\)/);
  assert.match(html, /controls\.hidden = false/);
  assert.match(html, /projectList\.setAttribute\("aria-busy", "false"\)/);
});

test("actual filter helpers search names and filter status aliases", () => {
  const hooks = createFilterHooks();
  hooks.setProjects([
    { name: "Beta", status: "At risk" },
    { name: "Alpha", status: "On track" },
    { name: "Gamma", status: "Blocked" },
    { name: "Completed", status: "Completed" },
    { name: "Delayed", status: "Delayed" },
  ]);

  hooks.searchInput.value = "  ALP ";
  assert.deepEqual(Array.from(hooks.getVisibleProjects(), (project) => project.name), ["Alpha"]);

  hooks.searchInput.value = "";
  hooks.statusFilter.value = "on-track";
  assert.deepEqual(Array.from(hooks.getVisibleProjects(), (project) => project.name), ["Alpha", "Completed"]);
  hooks.statusFilter.value = "at-risk";
  assert.deepEqual(Array.from(hooks.getVisibleProjects(), (project) => project.name), ["Beta", "Delayed"]);
  hooks.statusFilter.value = "blocked";
  assert.deepEqual(Array.from(hooks.getVisibleProjects(), (project) => project.name), ["Gamma"]);
});

test("actual filter helpers sort by name, status, and most recent valid update", () => {
  const hooks = createFilterHooks();
  const projects = [
    { name: "charlie", status: "Blocked", lastUpdated: "not-a-date" },
    { name: "Alpha", status: "On track", lastUpdated: "2026-01-01T00:00:00Z" },
    { name: "bravo", status: "At risk", lastUpdated: "2026-02-01T00:00:00Z" },
    { name: "Delta", status: "At risk", lastUpdated: "2026-02-01T00:00:00Z" },
  ];
  hooks.setProjects(projects);

  assert.deepEqual(Array.from(hooks.getVisibleProjects(), (project) => project.name), [
    "Alpha", "bravo", "charlie", "Delta",
  ]);
  hooks.sortSelect.value = "status";
  assert.deepEqual(Array.from(hooks.getVisibleProjects(), (project) => project.name), [
    "bravo", "Delta", "charlie", "Alpha",
  ]);
  hooks.sortSelect.value = "lastUpdated";
  assert.deepEqual(Array.from(hooks.getVisibleProjects(), (project) => project.name), [
    "bravo", "Delta", "Alpha", "charlie",
  ]);
  assert.deepEqual(projects.map((project) => project.name), ["charlie", "Alpha", "bravo", "Delta"]);
});
