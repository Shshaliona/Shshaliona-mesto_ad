import ghpages from "gh-pages";
import { existsSync, readFileSync } from "node:fs";

const loadEnvFile = (envFilePath) => {
  if (!existsSync(envFilePath)) {
    return;
  }

  readFileSync(envFilePath, "utf8")
    .split("\n")
    .forEach((line) => {
      const trimmedLine = line.trim();

      if (!trimmedLine || trimmedLine.startsWith("#")) {
        return;
      }

      const separatorIndex = trimmedLine.indexOf("=");

      if (separatorIndex === -1) {
        return;
      }

      const key = trimmedLine.slice(0, separatorIndex).trim();
      const value = trimmedLine.slice(separatorIndex + 1).trim();

      if (!process.env[key]) {
        process.env[key] = value;
      }
    });
};

loadEnvFile(".env");
loadEnvFile(".env.local");

const { PUBLIC_PAGES_TOKEN, PUBLIC_PAGES_REPO, PUBLIC_PAGES_BRANCH = "main" } =
  process.env;

if (!PUBLIC_PAGES_TOKEN || !PUBLIC_PAGES_REPO) {
  throw new Error(
    "Set PUBLIC_PAGES_TOKEN and PUBLIC_PAGES_REPO before running deploy."
  );
}

const authHeader = Buffer.from(
  `x-access-token:${PUBLIC_PAGES_TOKEN}`,
  "utf8"
).toString("base64");
const repo = `https://github.com/${PUBLIC_PAGES_REPO}.git`;

process.env.GIT_CONFIG_COUNT = "1";
process.env.GIT_CONFIG_KEY_0 = "http.https://github.com/.extraheader";
process.env.GIT_CONFIG_VALUE_0 = `AUTHORIZATION: basic ${authHeader}`;

const publishDist = () =>
  new Promise((resolve, reject) => {
    ghpages.publish(
      "dist",
      {
        branch: PUBLIC_PAGES_BRANCH,
        repo,
        message: "deploy: update build",
        nojekyll: true,
        user: {
          name: "github-actions[bot]",
          email: "github-actions[bot]@users.noreply.github.com",
        },
      },
      (err) => {
        if (err) {
          reject(err);
          return;
        }

        resolve();
      }
    );
  });

try {
  await publishDist();
  console.log(`Published dist to ${PUBLIC_PAGES_REPO}:${PUBLIC_PAGES_BRANCH}`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
