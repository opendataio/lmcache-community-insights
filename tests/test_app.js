"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const DayWindow = require("../site/assets/day-window.js");

// Load the application functions without starting browser I/O.
const source = fs.readFileSync(require.resolve("../site/assets/app.js"), "utf8");
const initOffset = source.lastIndexOf("\ninit().catch(");
assert.ok(initOffset > 0);
const elements = new Map();
const context = vm.createContext({
  DayWindow,
  console,
  localStorage: { getItem: () => null },
  document: {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, {});
      return elements.get(id);
    },
  },
});
vm.runInContext(source.slice(0, initOffset), context);
vm.runInContext(`
  metrics = {
    generated_at: "2026-11-28T23:43:41Z",
    timezone: "Asia/Shanghai",
    summary: { current_open_prs: 1, current_contributors: 461 },
    daily: [{ date: "2026-11-29", github_contributors_total: 461 }],
    events: { prs: [{ created_at: "2026-11-27T02:00:00Z", closed_at: null, merged_at: null }] },
  };
  Date.now = () => Date.parse("2026-12-01T08:00:00Z");
  refreshRows();
  renderSummary();
`, context);
assert.equal(vm.runInContext("rows.at(-1).date", context), "2026-11-28",
  "PR rows must stop at the collected snapshot's 08:00 day boundary");
assert.match(elements.get("updatedAt").textContent, /^Data is stale/);
assert.equal(elements.get("mergedPrLabel").textContent, "Merged (2026-11-28)");
assert.equal(elements.get("closedPrLabel").textContent, "Closed (2026-11-28)");
assert.equal(elements.get("currentContributors").textContent, "461");
vm.runInContext(`
  metrics.generated_at = "2026-12-01T07:00:00Z";
  refreshRows();
  renderSummary();
`, context);
assert.equal(vm.runInContext("rows.at(-1).date", context), "2026-12-01");
assert.doesNotMatch(elements.get("updatedAt").textContent, /stale/);
console.log("test_app.js: all assertions passed");
