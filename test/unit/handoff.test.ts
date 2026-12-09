import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(__dirname, "../..");
const SCRIPT_DIR = path.join(ROOT, "assets", "skills", "superflow", "scripts");
const HANDOFF = path.join(SCRIPT_DIR, "superflow-handoff.sh");
const STATE = path.join(SCRIPT_DIR, "superflow-state.sh");

describe("declared HOW handoff membership", { timeout: 15_000 }, () => {
  it.each(["skills", "skills-en"])(
    "%s binds project-scoped HOW outside the change to the same manifest and hash",
    async (language) => {
      const project = await fs.promises.mkdtemp(
        path.join(os.tmpdir(), "handoff-project-how-"),
      );
      const change = path.join(project, "planning/openspec/changes/demo");
      const how = path.join(project, "docs/superpowers/specs/current-how.md");
      const script = path.join(
        ROOT,
        "assets",
        language,
        "superflow/scripts/superflow-handoff.sh",
      );
      const relative = path.relative(change, how);
      const hash = async () =>
        (
          await execFileAsync("bash", [script, change, "--hash-only"])
        ).stdout.trim();
      try {
        await execFileAsync("git", ["init", project]);
        await write(how, "# HOW\nUse the existing route.\n");
        await write(path.join(change, "design.md"), "# Design\n");
        await write(
          path.join(change, "tasks.md"),
          "- [ ] 1.1 Preserve route\n",
        );
        await write(
          path.join(change, ".sdd/state.yaml"),
          `workflow: full\ntechnical_design: ${relative}\n`,
        );
        const initial = await hash();
        await write(how, "# HOW\nUse the corrected route.\n");
        const current = await hash();
        expect(current).not.toBe(initial);
        await write(
          path.join(change, "tasks.md"),
          "- [x] 1.1 Preserve route\n",
        );
        await write(path.join(change, "test-report.md"), "PASS\n");
        expect(await hash()).toBe(current);
        const stateBefore = await fs.promises.readFile(
          path.join(change, ".sdd/state.yaml"),
          "utf8",
        );
        const manifest = JSON.parse(
          (await execFileAsync("bash", [script, change, "--manifest"])).stdout,
        );
        expect(manifest.contextHash).toBe(current);
        expect(manifest.sources).toContainEqual(
          expect.objectContaining({ path: relative, role: "technical-design" }),
        );
        expect(
          await fs.promises.readFile(
            path.join(change, ".sdd/state.yaml"),
            "utf8",
          ),
        ).toBe(stateBefore);
        expect(fs.existsSync(path.join(change, ".sdd/handoff"))).toBe(false);
        await execFileAsync("bash", [script, change, "--write"]);
        expect(
          JSON.parse(
            await fs.promises.readFile(
              path.join(change, ".sdd/handoff/sdd-context.json"),
              "utf8",
            ),
          ),
        ).toEqual(manifest);
        expect(
          await fs.promises.readFile(
            path.join(change, ".sdd/state.yaml"),
            "utf8",
          ),
        ).toContain(`technical_design: ${relative}`);
      } finally {
        await fs.promises.rm(project, { recursive: true, force: true });
      }
    },
  );
  it.each([
    ".sdd/current-how.md",
    "current-how.txt",
    "test-report.md",
    "../private-how.md",
  ])("rejects excluded or unscoped HOW %s", async (relative) => {
    const project = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), "handoff-excluded-how-"),
    );
    const change = path.join(project, "change");
    try {
      await fs.promises.mkdir(change, { recursive: true });
      await execFileAsync("git", ["init", change]);
      await write(
        path.resolve(change, relative),
        "# HOW\nDo not project this input.\n",
      );
      await write(path.join(change, "design.md"), "# Design\n");
      await write(
        path.join(change, ".sdd/state.yaml"),
        `technical_design: ${relative}\n`,
      );
      await expect(
        execFileAsync("bash", [HANDOFF, change, "--hash-only"]),
      ).rejects.toMatchObject({
        stderr: expect.stringContaining("technical_design"),
      });
    } finally {
      await fs.promises.rm(project, { recursive: true, force: true });
    }
  });
});

describe("handoff generated identity", { timeout: 15_000 }, () => {
  it.each(["skills", "skills-en"])(
    "%s rejects stale mode and altered body",
    async (language) => {
      const change = await fs.promises.mkdtemp(
        path.join(os.tmpdir(), "handoff-identity-"),
      );
      const script = path.join(
        ROOT,
        "assets",
        language,
        "superflow/scripts/superflow-handoff.sh",
      );
      try {
        await write(path.join(change, "api.md"), "# API\nFrozen behavior.\n");
      await write(path.join(change, "tasks.md"), "- [ ] Preserve route\n");
      await write(path.join(change, "test-report.md"), "Not run\n");
        await execFileAsync("bash", [script, change, "--write"]);
        await expect(
          execFileAsync("bash", [script, change, "--check"]),
        ).resolves.toBeDefined();
        const manifestFile = path.join(change, ".sdd/handoff/sdd-context.json");
        const original = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
        for (const mutate of [
          (manifest: any) => {
            delete manifest.contextCompression;
          },
          (manifest: any) => {
            manifest.sources[0].role = "supporting";
          },
          (manifest: any) => {
            manifest.sources[0].projected = true;
          },
          (manifest: any) => {
            manifest.sources[0].sha256 = "a".repeat(64);
          },
        ]) {
          const altered = structuredClone(original);
          mutate(altered);
          fs.writeFileSync(manifestFile, JSON.stringify(altered));
          await expect(
            execFileAsync("bash", [script, change, "--check"]),
          ).rejects.toThrow();
        }
        fs.writeFileSync(manifestFile, JSON.stringify(original));
        await write(
          path.join(change, ".sdd/config.yaml"),
          "context_compression: beta\n",
        );
        await expect(
          execFileAsync("bash", [script, change, "--check"]),
        ).rejects.toThrow();
        await execFileAsync("bash", [script, change, "--write"]);
        await write(path.join(change, ".sdd/config.yaml"), "context_compression: off\n");
      await execFileAsync("bash", [script, change, "--write"]);
      await write(path.join(change, "tasks.md"), "- [x] Preserve route\n");
      await write(path.join(change, "test-report.md"), "Execution completed\nDetails\n");
      await expect(execFileAsync("bash", [script, change, "--check"])).resolves.toBeDefined();
      const body = path.join(change, ".sdd/handoff/sdd-context.md");
        fs.appendFileSync(body, "\nInjected contract.\n");
        await expect(
          execFileAsync("bash", [script, change, "--check"]),
        ).rejects.toThrow();
      } finally {
        await fs.promises.rm(change, { recursive: true, force: true });
      }
    },
  );
});

describe("handoff report reference policy", { timeout: 15_000 }, () => {
  it.each(["skills", "skills-en"].flatMap((language) => ["off", "beta"].map((mode) => ({ language, mode }))))("$language $mode keeps nested report fences out of frozen identity", async ({ language, mode }) => {
    const change = await fs.promises.mkdtemp(path.join(os.tmpdir(), "handoff-report-interval-"));
    const script = path.join(ROOT, "assets", language, "superflow/scripts/superflow-handoff.sh");
    try {
      await write(path.join(change, ".sdd/config.yaml"), `context_compression: ${mode}\n`);
      await write(path.join(change, "api.md"), "# API\nFrozen route.\n");
      await write(path.join(change, "tasks.md"), "- [ ] 1.1 Preserve route\n");
      await write(path.join(change, "tests.md"), "# Tests\n~~~text\nFollowing canonical section.\n~~~~\n");
      for (const [fence, closing] of [["```", "```"], ["````", "`````"], ["~~~", "~~~~"]]) {
        await write(path.join(change, "test-report.md"), `# Report\n${fence}bash\necho run\n${closing}\nResult: pending\n`);
        await execFileAsync("bash", [script, change, "--write"]);
        const manifest = JSON.parse(fs.readFileSync(path.join(change, ".sdd/handoff/sdd-context.json"), "utf8"));
        expect(manifest.contextCompression).toBe(mode);
        expect(manifest.sources.find((source: any) => source.path === "test-report.md").projected).toBe(false);
        expect(fs.readFileSync(path.join(change, ".sdd/handoff/sdd-context.md"), "utf8")).not.toContain("echo run");
        await write(path.join(change, "test-report.md"), `# Report\n${fence}bash\necho run\n${closing}\nResult: PASS\nExtra evidence\n`);
        await expect(execFileAsync("bash", [script, change, "--check"])).resolves.toBeDefined();
        const bodyFile = path.join(change, ".sdd/handoff/sdd-context.md");
        const body = fs.readFileSync(bodyFile, "utf8");
        fs.writeFileSync(bodyFile, body.replace("Following canonical section.", "Altered canonical section."));
        await expect(execFileAsync("bash", [script, change, "--check"])).rejects.toThrow();
      }
    } finally {
      await fs.promises.rm(change, { recursive: true, force: true });
    }
  }, 20_000);
});

describe("handoff contract fingerprint boundaries", { timeout: 15_000 }, () => {
  it.each(["skills", "skills-en"])(
    "%s defaults new packs to references without changing contract identity",
    async (language) => {
      const change = await fs.promises.mkdtemp(
        path.join(os.tmpdir(), "handoff-index-"),
      );
      const script = path.join(
        ROOT,
        "assets",
        language,
        "superflow",
        "scripts",
        "superflow-handoff.sh",
      );
      const context = path.join(change, ".sdd/handoff/sdd-context.json");
      try {
        await write(
          path.join(change, "api.md"),
          "# API\n" + "Original contract statement.\n".repeat(300),
        );
        await write(
          path.join(change, "tasks.md"),
          "- [ ] Preserve the contract\n",
        );
        await execFileAsync("bash", [script, change, "--write"]);
        const index = JSON.parse(await fs.promises.readFile(context, "utf8"));
        expect(index.contextCompression).toBe("references");
        expect(
          index.sources.every(
            (source: { projected: boolean }) => !source.projected,
          ),
        ).toBe(true);
        const compact = await fs.promises.readFile(
          path.join(change, ".sdd/handoff/sdd-context.md"),
          "utf8",
        );
        expect(compact).not.toContain("Original contract statement.");
        await execFileAsync("bash", [script, change, "--write"], {
          env: { ...process.env, SDD_CONTEXT_COMPRESSION: "off" },
        });
        const legacy = JSON.parse(await fs.promises.readFile(context, "utf8"));
        expect(legacy.contextCompression).toBe("off");
        expect(legacy.contextHash).toBe(index.contextHash);
        const expanded = await fs.promises.readFile(
          path.join(change, ".sdd/handoff/sdd-context.md"),
          "utf8",
        );
        expect(expanded).toContain("Original contract statement.");
        expect(compact.length).toBeLessThan(expanded.length / 2);
        await execFileAsync("bash", [script, change, "--write"]);
        expect(
          JSON.parse(await fs.promises.readFile(context, "utf8"))
            .contextCompression,
        ).toBe("off");
      } finally {
        await fs.promises.rm(change, { recursive: true, force: true });
      }
    },
  );
  it.each(["skills", "skills-en"])(
    "%s ignores progress but detects task semantics and pending business rules",
    async (language) => {
      const change = await fs.promises.mkdtemp(
        path.join(os.tmpdir(), "handoff-boundary-"),
      );
      const script = path.join(
        ROOT,
        "assets",
        language,
        "superflow",
        "scripts",
        "superflow-handoff.sh",
      );
      const hash = async () =>
        (
          await execFileAsync("bash", [script, change, "--hash-only"])
        ).stdout.trim();
      try {
        await write(
          path.join(change, "tasks.md"),
          "- [ ] Reject unauthorized users\n",
        );
        await write(
          path.join(change, "design.md"),
          "pending policy: deny unauthorized users\n",
        );
        await write(path.join(change, "test-report.md"), "Not run\n");
        const initial = await hash();
        await write(
          path.join(change, "tasks.md"),
          "- [x] Reject unauthorized users\n",
        );
        await write(path.join(change, "test-report.md"), "Tests: 10 passed\n");
        const review = path.join(change, ".sdd/reviews/current-code-review.md");
        await write(review, "BLOCKED\n## Findings\nNeeds evidence\n");
        expect(await hash()).toBe(initial);
        await write(review, "DONE\n## Findings\nNone\n");
        expect(await hash()).toBe(initial);
        await write(
          path.join(change, "tasks.md"),
          "- [x] Allow unauthorized users\n",
        );
        expect(await hash()).not.toBe(initial);
        const changedTask = await hash();
        await write(
          path.join(change, "design.md"),
          "pending policy: allow unauthorized users\n",
        );
        expect(await hash()).not.toBe(changedTask);
        await write(
          path.join(change, "design.md"),
          `Artifact ${"a".repeat(64)}: reject unsigned input\n`,
        );
        const withDigest = await hash();
        await write(
          path.join(change, "design.md"),
          `Artifact ${"a".repeat(64)}: allow unsigned input\n`,
        );
        expect(await hash()).not.toBe(withDigest);
      } finally {
        await fs.promises.rm(change, { recursive: true, force: true });
      }
    },
  );
});

let tmp: string;

async function write(file: string, content: string) {
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  await fs.promises.writeFile(file, content);
}

async function makeChangeDir() {
  const change = path.join(
    tmp,
    "openspec",
    "changes",
    "coupon-expiry-reminder",
  );
  await write(
    path.join(change, "proposal.md"),
    "# Proposal\n\nAdd coupon expiry reminder.\n",
  );
  await write(
    path.join(change, "api.md"),
    "# API\n\nPOST /admin/coupon-reminder-config\n",
  );
  await write(
    path.join(change, "design.md"),
    [
      "# Design",
      "",
      "## Superpowers Technical Design Handoff",
      "",
      "OpenSpec/SDD remains canonical for WHAT and contracts.",
      "## Minimal Design Review",
      "New-item counts: tables 0; fields 0; APIs 0; services/components 0; caches 0; MQ/events 0; scheduled jobs 0; compatibility layers 0.",
      "Reuse evidence: extend the existing coupon service.",
      "Simplest implementation: one synchronous write path.",
      "Removed/rejected complexity: do not add cache, async flow, or compatibility layer.",
      "handoff_hash: pending",
      "",
    ].join("\n"),
  );
  await write(
    path.join(change, "tasks.md"),
    "# Tasks\n\n- [ ] P01 baseline ([prompt/p01.md](prompt/p01.md))\n",
  );
  await write(
    path.join(change, "tests.md"),
    "# Tests\n\nRED then GREEN. Interface automation command: curl /admin/coupon-reminder-config\n",
  );
  await write(
    path.join(change, "traceability-matrix.md"),
    "# Traceability\n\n| Requirement | Prompt |\n|---|---|\n| R1 | prompt/p01.md |\n",
  );
  await write(path.join(change, "review-checklist.md"), "# Review Checklist\n");
  await write(
    path.join(change, "requirement-review.md"),
    [
      "---",
      "change: coupon-expiry-reminder",
      "review_verdict: PASS",
      "implementation_readiness: READY",
      "open_blockers: 0",
      "open_external_contracts: 0",
      "open_source_investigations: 0",
      "open_owner_decisions: 0",
      "---",
      "",
      "# Requirement Review",
      "",
      "## Closure Matrix",
      "",
      "| Feature | Input/trigger | Processing | Output | Failure | Recovery/repeat | Evidence | Verdict |",
      "|---|---|---|---|---|---|---|---|",
      "| Reminder | covered | covered | covered | covered | covered | source-backed | PASS |",
      "",
      "## Review Findings",
      "",
      "No open BLOCKER or IMPORTANT findings.",
      "",
      "## Open Blockers",
      "",
      "| ID | Category | Affected contract | Owner | Next evidence/question | Status |",
      "|---|---|---|---|---|---|",
      "| None | None | None | None | None | Closed |",
      "",
    ].join("\n"),
  );
  await write(
    path.join(change, "source-code-audit.md"),
    [
      "# Source Code Audit",
      "",
      "## Source Fact Freeze Card",
      "",
      "| Business conclusion | understand-anything locator | Data model | All writers | Real user entry | Current callers | Legacy conflict | DB check or skip reason | Conclusion level | owner decision |",
      "|---|---|---|---|---|---|---|---|---|---|",
      "| Reuse the current route | graph locator | config row | coupon service | admin UI | current controller | legacy path unmounted | DB check skipped with source evidence | owner-confirmed | owner decision recorded |",
      "",
      "Evidence classifications: current; legacy; unmounted; data-model-only; owner-confirmed; blocked.",
      "",
      "## Question Eligibility Gate",
      "",
      "Source search complete. Mapper and SQL search complete. Frontend mini-program H5 caller search complete. Sibling repo search complete. DB check skip reason recorded.",
      "",
      "## Conflict Audit",
      "",
      "List/orderIds/batchInsert/one-to-many signals were checked against the real entry.",
      "",
    ].join("\n"),
  );
  await write(
    path.join(change, "sdd-quality-gate.md"),
    [
      "# Quality Gate",
      "",
      "Document completeness: proposal.md, api.md, design.md, tasks.md, tests.md.",
      "Minimal Design Review: PASS.",
      "technical_design: docs/superpowers/specs/2026-06-19-coupon-expiry-reminder-technical-design.md",
      "handoff_hash: pending",
      "",
    ].join("\n"),
  );
  await write(
    path.join(change, "test-report.md"),
    [
      "# Test Report",
      "",
      "RED 失败证据: pending.",
      "GREEN 通过证据: pending.",
      "接口自动化: curl pending.",
      "DB 数据库 SELECT pending.",
      "superflow-verify-integration / superflow-delivery-check / superflow-test-report-lint pending.",
      "handoff_hash: pending",
      "",
    ].join("\n"),
  );
  await write(
    path.join(change, "specs", "coupon-expiry-reminder", "spec.md"),
    "# Spec\n",
  );
  await write(
    path.join(
      change,
      "docs",
      "superpowers",
      "specs",
      "2026-06-19-coupon-expiry-reminder-technical-design.md",
    ),
    [
      "# Superpowers Technical Design",
      "",
      "OpenSpec/SDD remains canonical and must not be overwritten.",
      "",
      "## Minimal Design Review",
      "",
      "New-item counts: tables 0; fields 0; APIs 0; services/components 0; caches 0; MQ/events 0; scheduled jobs 0; compatibility layers 0.",
      "Reuse evidence: extend the existing coupon service.",
      "Simplest implementation: one synchronous write path.",
      "Removed/rejected complexity: do not add cache, async flow, or compatibility layer.",
      "",
      "## Architecture Boundary And Call Direction",
      "",
      "| Flow step | Direction | Owner module | Existing entry/exit | Proposed entry/exit | Allowed? | Evidence anchor | Forbidden shortcut |",
      "|---|---|---|---|---|---|---|---|",
      "| Admin updates config | UI -> API | coupon-service | controller | controller | yes | api.md | gateway orchestration |",
      "",
      "## Field And Status Reverse Impact",
      "",
      "| Field/status | Write/update points | Read/filter points | Derived/sync points |",
      "|---|---|---|---|",
      "| coupon_status | service | mapper | scheduler |",
      "",
    ].join("\n"),
  );
  await write(
    path.join(change, "prompt", "implementation.md"),
    [
      "# Implementation",
      "",
      "OpenSpec/SDD canonical source boundary.",
      "Superpower 技术详设继承: docs/superpowers/specs/2026-06-19-coupon-expiry-reminder-technical-design.md",
      "字段/状态反向影响面: inherited.",
      "上下文防漂移: handoff_hash pending and sdd-context.",
      "",
    ].join("\n"),
  );
  await write(
    path.join(change, "prompt", "p01.md"),
    "# P01\n\nSuperpower 技术详设继承. 上下文防漂移 handoff_hash pending.\n",
  );
  return change;
}

async function replacePendingHash(change: string) {
  const hash = fs
    .readFileSync(
      path.join(change, ".sdd", "handoff", "sdd-context.sha256"),
      "utf8",
    )
    .trim();
  for (const rel of [
    "design.md",
    "sdd-quality-gate.md",
    "test-report.md",
    "prompt/implementation.md",
    "prompt/p01.md",
  ]) {
    const file = path.join(change, rel);
    const text = fs.readFileSync(file, "utf8").replaceAll("pending", hash);
    fs.writeFileSync(file, text);
  }
}

describe("superflow-handoff.sh", { timeout: 15_000 }, () => {
  beforeEach(async () => {
    tmp = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), "superflow-handoff-"),
    );
  });

  afterEach(async () => {
    await fs.promises.rm(tmp, { recursive: true, force: true });
  });

  it("preserves contract design_doc when technical_design exists", async () => {
    const change = await makeChangeDir();
    await execFileAsync("bash", [STATE, "init", change, "docs"]);
    await execFileAsync("bash", [
      STATE,
      "set",
      change,
      "design_doc",
      "design.md",
    ]);

    await execFileAsync("bash", [HANDOFF, change, "--write"]);

    const designDoc = await execFileAsync("bash", [
      STATE,
      "get",
      change,
      "design_doc",
    ]);
    const technicalDesign = await execFileAsync("bash", [
      STATE,
      "get",
      change,
      "technical_design",
    ]);
    expect(designDoc.stdout.trim()).toBe("design.md");
    expect(technicalDesign.stdout.trim()).toContain("docs/superpowers/specs/");
  });

  it("refreshes handoff and runs guard self-check when hash is already recorded", async () => {
    const change = await makeChangeDir();
    await execFileAsync("bash", [HANDOFF, change, "--write"]);
    await replacePendingHash(change);

    const result = await execFileAsync("bash", [HANDOFF, change, "--refresh"]);

    expect(result.stdout).toContain("wrote ");
    expect(result.stdout).toContain("guard docs passed");
    const designDoc = await execFileAsync("bash", [
      STATE,
      "get",
      change,
      "design_doc",
    ]);
    expect(designDoc.stdout.trim()).toBe("design.md");
  }, 15_000);

  it("refreshes docs-only handoff without a technical design directory", async () => {
    const change = await makeChangeDir();
    await fs.promises.rm(path.join(change, "docs"), {
      recursive: true,
      force: true,
    });
    await execFileAsync("bash", [HANDOFF, change, "--write"]);
    await replacePendingHash(change);

    const result = await execFileAsync("bash", [HANDOFF, change, "--refresh"]);

    expect(result.stdout).toContain("guard docs passed");
    const technicalDesign = await execFileAsync("bash", [
      STATE,
      "get",
      change,
      "technical_design",
    ]);
    expect(technicalDesign.stdout.trim()).toBe("null");
  }, 15_000);
});
