// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

const deployScript = readFileSync(resolve("scripts/deploy-release.sh"), "utf8");
const cleanupScript = readFileSync(
  resolve("scripts/cleanup-server.sh"),
  "utf8",
);
const fixtures: string[] = [];
afterEach(() => {
  for (const path of fixtures.splice(0)) {
    rmSync(path, { recursive: true, force: true });
  }
});

function fixture() {
  const root = mkdtempSync(resolve(".release-check-"));
  fixtures.push(root);
  return root;
}

describe("production release layout", () => {
  it("copies only the standalone runtime and the PostgreSQL backup entry point", () => {
    expect(deployScript).toContain(
      'cp -a "$runtime_dir" "$release_dir/.next/standalone"',
    );
    expect(deployScript).toContain('"$release_dir/ops/postgresql/backup.sh"');
    expect(deployScript).not.toContain(
      'cp -a "$staging_dir/." "$release_dir/"',
    );
    expect(deployScript).toContain("npm run db:migrate:deploy");
    expect(deployScript).toContain("npm run db:seed");
    expect(deployScript).not.toContain("db:migrate:dev");
    const backup = readFileSync(
      "ops/systemd/astrotools-backup.service",
      "utf8",
    );
    expect(backup).toContain("/current/ops/postgresql/backup.sh");
    expect(backup).toContain("/var/lib/astrotools-backup/gnupg");
  });

  it("links a release-specific writable cache into the immutable runtime", () => {
    expect(deployScript).toContain(
      'next_cache_dir="$SHARED_DIR/next-cache/$release_id"',
    );
    expect(deployScript).toContain(
      'ln -s "$next_cache_dir" "$release_dir/.next/standalone/.next/cache"',
    );
  });

  it("cleans reproducible checkout dependencies and retired release caches", () => {
    expect(cleanupScript).toContain('"$APP_ROOT/node_modules"');
    expect(cleanupScript).toContain(
      'show_candidate "$NEXT_CACHE_DIR/$release_name"',
    );
  });

  it("checks the prebuilt release and current commit before allowing an app-only update", () => {
    const root = fixture();
    const revision = execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
    const active = resolve(
      root,
      "releases",
      "workspace-" + revision.slice(0, 12),
    );
    mkdirSync(active, { recursive: true });
    mkdirSync(resolve(root, "standalone/.next/static"), { recursive: true });
    mkdirSync(resolve(root, "standalone/public"));
    writeFileSync(resolve(root, "standalone/server.js"), "test");
    writeFileSync(resolve(root, "standalone/.next/BUILD_ID"), "test");
    writeFileSync(resolve(root, "standalone/public/observatory.svg"), "<svg/>");
    const marker = resolve(root, "REVISION");
    const check = () =>
      spawnSync("bash", ["scripts/deploy-release.sh", "--check-prebuilt"], {
        env: {
          ...process.env,
          APP_ROOT: root,
          APP_ONLY: "1",
          PREBUILT_DIR: root,
          BACKUP_BEFORE_MIGRATION: "0",
        },
        encoding: "utf8",
      });
    writeFileSync(marker, "wrong");
    expect(check().stderr).toContain("does not match");
    writeFileSync(marker, revision);
    expect(check().stderr).toContain("active release required");
    symlinkSync(active, resolve(root, "current"));
    expect(check().status).toBe(0);
    writeFileSync(resolve(active, "REVISION"), "wrong");
    expect(check().stderr).toContain("active release metadata");
    writeFileSync(resolve(root, "standalone/.env"), "test");
    expect(check().stderr).toContain("environment files");
  });

  it("enforces the app-only dependency, migration and catalogue guard", () => {
    expect(deployScript).toContain(
      'merge-base --is-ancestor "$previous_sha" "$revision"',
    );
    expect(deployScript).toContain('diff --quiet "$previous_sha" "$revision"');
    expect(deployScript).toContain("package.json package-lock.json");
    expect(deployScript).toContain("prisma.config.ts prisma/ public/targets/");
    expect(deployScript).toContain('if [[ "$APP_ONLY" == 0 ]]; then\n  npm ci');
  });

  it("permits only the pinned client ephemeris addition in a prebuilt release", () => {
    const root = fixture();
    const manifest = JSON.parse(readFileSync("package.json", "utf8"));
    const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
    const old = resolve(root, "before.json");
    const oldLock = resolve(root, "before-lock.json");
    delete manifest.dependencies["astronomy-engine"];
    delete lock.packages[""].dependencies["astronomy-engine"];
    delete lock.packages["node_modules/astronomy-engine"];
    const check = () => {
      writeFileSync(old, JSON.stringify(manifest));
      writeFileSync(oldLock, JSON.stringify(lock));
      return spawnSync(process.execPath, [
        "scripts/check-client-dependency.mjs",
        old,
        "package.json",
        oldLock,
        "package-lock.json",
      ]).status;
    };
    expect(check()).toBe(0);
    const pg = lock.packages["node_modules/pg"].version;
    lock.packages["node_modules/pg"].version = "other";
    expect(check()).not.toBe(0);
    lock.packages["node_modules/pg"].version = pg;
    manifest.scripts.build = "other";
    expect(check()).not.toBe(0);
  });

  it("checks the nginx edge and service agree on the private upstream", () => {
    const site = readFileSync("ops/nginx/astrotools.conf", "utf8");
    const unit = readFileSync("ops/systemd/astrotools.service", "utf8");
    expect(site).toContain("listen 80;");
    expect(site).toContain("listen 443 ssl;");
    expect(site).toContain("proxy_pass http://127.0.0.1:3100;");
    expect(site).toContain("proxy_set_header X-Forwarded-For $remote_addr;");
    expect(site).toContain(
      "add_header Cache-Control $astrotools_cache_control always;",
    );
    expect(site).toContain("maintenance.enabled");
    expect(unit).toContain("Environment=HOSTNAME=127.0.0.1");
    expect(unit).toContain("Environment=PORT=3100");
    expect(unit).toContain("postgresql.service");
  });

  it("requires readiness and liveness to return their own status", () => {
    const root = fixture();
    writeFileSync(
      resolve(root, "curl"),
      `#!/usr/bin/env bash
case "$*" in
  *health/live) echo '{"data":{"status":"ok"}}' ;;
  *health/ready) echo "{\\"data\\":{\\"status\\":\\"$READY_STATUS\\"}}" ;;
  *) printf '%s\\n' 'strict-transport-security: test' 'x-content-type-options: nosniff' 'x-frame-options: SAMEORIGIN' 'content-security-policy: test' ;;
esac
`,
      { mode: 0o755 },
    );
    const check = (status: string) =>
      spawnSync("bash", ["scripts/smoke-test.sh"], {
        env: {
          ...process.env,
          PATH: root + ":" + process.env.PATH,
          READY_STATUS: status,
          LOCAL_BASE_URL: "http://localhost",
          PUBLIC_BASE_URL: "https://example.invalid",
        },
      });
    expect(check("ready").status).toBe(0);
    expect(check("ok").status).not.toBe(0);
  });
});
