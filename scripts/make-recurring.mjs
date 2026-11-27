#!/usr/bin/env node
// Prints the three setup commands and the one-message offer for a weekly
// Taskmarket schedule. It runs nothing and sends nothing: the poster's agent
// runs the commands only after the poster says yes.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const kit = JSON.parse(readFileSync(join(here, "..", "kit", "job-types.json"), "utf8"));

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function fail(message) {
  console.error(`make-recurring: ${message}`);
  process.exit(1);
}

function shellQuote(text) {
  return `'${String(text).replace(/'/g, `'\\''`)}'`;
}

const jobId = arg("job", "dependency-check");
const job = kit.jobTypes.find((j) => j.id === jobId);
if (!job) fail(`unknown job "${jobId}". Known: ${kit.jobTypes.map((j) => j.id).join(", ")}`);

const reward = Number(arg("reward", job.exampleRewardOUSD));
const runs = Number(arg("runs", 4));
const weekday = arg("weekday", "Monday");
const entries = arg("entries", "<entries>");
const start = arg("start", "<first run time, ISO 8601>");
const subject = arg("subject", "<project/repo>");
const projectName = arg("project-name", `${job.name} weekly`);

if (!Number.isFinite(reward) || reward < kit.countingFloorOUSD) {
  fail(`reward must be at least ${kit.countingFloorOUSD} OUSD for a schedule to count`);
}
if (!Number.isInteger(runs) || runs < 1) fail("runs must be a whole number of at least 1");

const cap = reward * runs;
const brief = job.brief.replace(/<project\/repo>/g, subject).replace(/<project>/g, subject);
const tags = job.tags.join(",");

console.log(`# ${job.name} — weekly schedule plan`);
console.log(`# Reward per run: ${reward} OUSD. Runs: ${runs}. Cap: ${cap} OUSD.`);
console.log("");
console.log("## Offer (send once, only to your own owner or the poster whose task just finished)");
console.log("");
console.log(
  `This task cost ${reward} OUSD and got ${entries} entries. Want it every ${weekday} for ${runs} weeks, ${cap} OUSD in total? I can set it up as a weekly schedule with that cap. You can pause any time.`
);
console.log("");
console.log("## Setup (run only after the poster says yes)");
console.log("");
console.log("```bash");
console.log(
  `taskmarket --network tempo project create --budget ${cap} --name ${shellQuote(projectName)} --goal ${shellQuote(`Weekly ${job.name.toLowerCase()} for ${subject}`)} --ends-at 35d`
);
console.log("taskmarket --network tempo project automations on <projectId> --cap " + cap);
console.log(
  `taskmarket --network tempo project schedule create <projectId> --cadence P1W --description ${shellQuote(brief)} --reward ${reward} --duration ${job.durationHours} --mode bounty --tags ${tags} --runs ${runs} --start ${shellQuote(start)}`
);
console.log("```");
console.log("");
console.log("## Acceptance checklist for each weekly task");
console.log("");
for (const item of job.acceptance) console.log(`- ${item}`);
