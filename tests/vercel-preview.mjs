import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

// Only accept GitHub deployment records produced by vercel[bot] for this
// exact PR commit. Never authenticate against a URL from a PR comment.
const bot = 35613825;
const sha = process.env.PREVIEW_SHA;
const repo = process.env.GITHUB_REPOSITORY;
if (!/^[0-9a-f]{40}$/.test(sha) || !repo) throw new Error("Missing preview commit or repository");

function deployments(path) {
  return JSON.parse(execFileSync("gh", ["api", `repos/${repo}/deployments${path}`], {
    encoding: "utf8", timeout: 20000,
  }));
}

async function findPreview() {
  for (let i = 0; i < 40; i++) {
    const deployment = deployments(`?sha=${sha}&environment=Preview`).find(item =>
      item.creator?.id === bot && item.sha === sha && item.environment === "Preview");
    if (deployment) {
      const [status] = deployments(`/${deployment.id}/statuses`);
      if (status?.creator?.id === bot && status.state === "success") {
        const url = status.environment_url;
        if (!/^https:\/\/jangidankit-[a-z0-9]+-iamjangidankit-gmailcoms-projects\.vercel\.app\/?$/.test(url)) {
          throw new Error("Unexpected Vercel deployment domain");
        }
        return new URL(url).origin;
      }
      if (["error", "failure"].includes(status?.state)) throw new Error("Vercel preview failed");
    }
    await sleep(15000);
  }
  throw new Error("No successful Vercel preview found for this commit in ten minutes");
}

const origin = await findPreview();
console.log("Verified Vercel preview for", sha, origin);
appendFileSync(process.env.GITHUB_OUTPUT, `origin=${origin}\n`);
