# Superflow CLI Unified Evaluation Framework

This framework answers whether a change is genuinely better, why it improved
or regressed, and which layer should change next. It covers document workflows,
skills, hooks, CLI, MCP, managed orchestration, installation, and upgrades.

## Evaluation Dimensions

| Dimension                 | Primary evidence                             | Typical metrics                                                                                                                 |
| ------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Document contract quality | traceability, frozen design, gates           | clarification gaps, coding-ready rate, unresolved choices                                                                       |
| Delivery correctness      | Host findings, test reports, real evidence   | first-review pass, blockers, closure ratio, residual defects                                                                    |
| Execution efficiency      | events, invocations, milestones, supervision | effective calls, review rounds, milestones/call, fragmented returns, Host wakeups, effective/idle checkpoints, idle escalations |
| Time and cost             | usage, active/wall time, state intervals     | tokens/milestone, active duration, Host/connectivity/user/unattributed waiting, cost when reliable                              |
| Autonomy                  | user-input and approval events               | guidance, control, budget/permission approvals, autonomous closure, unnecessary clarification                                   |
| Recoverability            | state, fingerprints, retries, evidence       | sleep/restart recovery, duplicate work, evidence loss, transient recovery                                                       |
| Compatibility/portability | platform matrix, clean environment           | Codex/Claude, languages, OS, no personal absolute path                                                                          |
| Install/upgrade closure   | doctor, fingerprint, manifest                | CLI/MCP/skill/hook/script parity, stale-process notice                                                                          |

No single metric proves success. Faster delivery with a lower first-review pass
rate, or fewer tokens with more human intervention, is not automatically better.

Budget extensions, provider changes, data-disclosure approvals, and permission
approvals are auditable human interventions, but must be reported separately
from human coding, business clarification, and pause/resume control. Otherwise
“zero human intervention” hides real operating cost.
Both `human.message_received` and the resumed-execution event
`human.guidance_resumed` count as human guidance; counting only one is invalid.
Automatic Host review rounds are reported separately and must not be presented as
either human guidance or zero-cost work.

**Slow is not idle.** While an Executor has continuous model output or tool activity,
the Host remains in local wait: long duration must not trigger repeated status polling,
a nested supervisor Agent, or an efficiency penalty. Record an idle escalation only when
two consecutive supervision checkpoints have neither a stage advance nor an authoritative
command completion; model output alone is not a useful milestone. Report Host wakeups,
effective/idle checkpoints, and idle escalations separately. When MCP does not persist Host
polling events, report them as unobservable rather than falsely reporting zero polling.

## Minimum Evaluation Record for Every Optimization

1. **Problem evidence** from events, findings, logs, or user feedback.
2. **Owner-layer decision**: documents, gates, Host, Executor, Runner, adapter,
   or installer.
3. **Baseline** with version, task type, calls, reviews, time, tokens,
   interventions, and terminal state.
4. **Change hypothesis** naming the target metric and protected metrics.
5. **Representative scenario** per independent change. Complex certification
   covers both complete-document and verbal-minimal contracts, without rerunning
   framework certification for every business task.
6. **Result** with comparable data, failures, findings, and evidence paths.
7. **Verdict**: effective, partially effective, ineffective, or regression.
8. **Next action and rollback condition**, assigned to the correct layer.

## Evaluation Levels

- **Change-scoped verification**: unit, protocol/schema, bilingual parity, and
  matching smoke scenario; mandatory for every change.
- **Task-level real acceptance**: frozen coding, startup, API/UI/database
  evidence, and cleanup for one delivery. It does not prove universal quality.
- **Framework certification**: benchmark across task types, Hosts, languages,
  sleep/recovery, and faults before major orchestration releases. It must not
  rerun for every business task.

## Automated Evaluation versus Human Review

`superflow eval` derives per-run facts from persisted state, events, usage, review
findings, and Runner-confirmed project acceptance reports, then explains verdict,
reasons, and next actions. A project report is eligible only when authoritative
`workspace.changedFiles` in `review-facts-*.json` references an in-root
`*report.md`; it never scans source, escapes the project root, or infers facts from
invalid Agent delivery metadata. It can diagnose fragmentation, waiting, missing
milestones, first-round blockers, and failed convergence. It attributes waits only
from persisted state intervals (Host review, connectivity, or user control);
remaining time is explicitly unattributed and is never guessed to be Agent idle or
system sleep. Host usage may be unavailable and must not be reported as zero total
cost. It cannot prove code, architecture, or business semantics correct.

The Host independently reviews source, design conformance, and test evidence.
Classify recurring problems by owner layer: implementation/test omissions go to
document skills; deterministic format/state/evidence failures to hooks or gates;
semantic correctness to Host findings; scheduling/wait/recovery/communication to
managed state/protocol; platform differences to adapters; missing assets to the
installation closure.

## Trend Evaluation Rules

Multi-task comparisons fix version, complexity, Host/Executor, environment, and
the effective-invocation definition. Report sample size, success rate,
first-review pass rate, mean and P50/P95 calls/reviews/active and wall duration,
tokens per milestone, intervention rate, recovery rate, and major finding
categories. Provider temporary congestion and transport failures, sleep, and each
waiting category are labeled separately and excluded from effective development
time and budget. Provider dollar estimates are only reference values when the
provider cost is trustworthy; use tokens, effective calls, and milestones for
cross-model trends.

`superflow eval <taskPath...> --summary` read-only aggregates persisted Runs from
the supplied tasks. It reports sample size, delivery-ready and first-review-pass
rates, mean/P50/P95 effective calls and tokens per milestone, plus intervention
and supervision counts. It does not decide whether samples are comparable: the
operator must first fix version, task complexity, Host/Executor, and environment.
Do not mix models, task profiles, or versions and call the result a cost trend.

With insufficient samples, label the result an observation, not a general claim.

## Fixed delivery and change-scoped maintenance verification

**Before delivering every Superflow improvement, run the single full owner:**
`npm run --silent verify:changed -- --full --json --report /tmp/superflow-verification/summary.json`.
Record problem evidence, responsibility, baseline and hypothesis first; implement and observe positive/
negative cases, then record actual results and rollback conditions. Do not add a parallel Skill,
Hook, menu or persistent verification state.

Daily work can still preview `npm run --silent verify:changed -- --base <ref> --plan --json`, then
omit `--plan` for narrow execution. Unknown/shared source, installation, package metadata and Agent
rules conservatively select full verification. Only proven isolated leaves have narrow mappings;
similar filenames do not establish ownership. `--language zh|en` / SUPERFLOW_LANG selects output.
A preview executes nothing and does not prove success.

Full verification runs global/managed design gates, type checking, Lint, strict skill audit,
**one complete npm test**, build, and a real package-install smoke check, in that order.
The sole normal-workflow catalogue lives in `scripts/verify-changed.mjs`. It consumes that same
Vitest JSON report; a missing/empty suite, failure or any skipped assertion in a required suite fails.
It reuses dual-host/bilingual/project/global isolated installation, complete contracts and real
OpenSpec strict validation, docs-to-design-to-implement state transitions, all seven real subgates
producing Coding Ready, incomplete-contract rejection, valid implementation continuation,
contract-drift invalidation, recovery and upgrade tests. Handwritten success receipts cannot replace
the complete positive chain.

CI covers Node 20/24 and Python 3.12. Validate OpenSpec through the commands, schemas and checks actually used, without an exact third-party version requirement. Record observed versions; missing required commands fail explicitly, never skip.
Install OpenSpec into a temporary isolated prefix and add its `node_modules/.bin` to PATH if needed;
a global install is not required. CI uses the same `--full --json` entry across Linux/macOS and
Node 20/24, retaining reports and detailed logs even on failure. Setup failures retain the same
owner's NOT_RUN preview (success:null) and setup log; checkout failure only has GitHub's native logs.
Configuration alone is not evidence
that a matrix ran; it proves neither Windows compatibility nor real-model behavior.

Each run gets an exclusive temporary evidence directory; `--report` only chooses its final summary.
Checks report PASS / FAIL / NOT_RUN. Stop at the first failure with its actual exit code; later checks
remain unexecuted, and preview success is null. Full verification compares source, tests, canonical
assets, scripts and configuration before/after execution; drift fails the run without automatic retry.
Package only when the same-run temporary build input/output fingerprint still matches, avoiding
stale dist and duplicate prepack builds. Install the real tarball in an external clean consumer with
isolated user directories and Git/npm configuration; reuse existing CLI/deployment owners, never
link the source checkout, touch real Hosts or treat dry-run as installation. Report success only after
consumer cleanup. CLI update checks run after normal successful commands; help/version exits do not
start background npm work. Automation sets `NO_UPDATE_NOTIFIER=1`; `CI=1/true` also suppresses
optional update checks so no network children are left behind.

Child detail logs use stderr; JSON stdout stays parseable. This proves deterministic workflow and
installation facts, not business sufficiency, real task acceptance or publication. Roll back affected
changes if missing/skipped baselines pass, reports and outputs come from different inputs, unknown
assets are overwritten, or installation touches real global configuration; preserve external failure
evidence and rerun the same full owner after repair.

## Continuous Ordinary Delivery with Flow Owner

Evidence: a practical run ended after intermediate progress, requested repeated
continuation for repairable failures, and treated context pressure as delivery
termination. Source comparison found ordinary routing mixed with managed Host
read-only restrictions, mandatory teams, and stop-on-verification-failure rules.
Deterministic baseline: an existing implementation prompt still routed to handoff;
Owner mode could not enter the existing verification phase. Ownership belongs to
Agent execution contracts, existing SDD routing, and recovery, not a new scheduler.

Hypothesis: extend superflow/build/verify continuity and `build_mode: owner`,
retaining contracts, state, independent review, real acceptance, and authorization
to reduce human relay between stages. Representative cases cover both hosts,
languages, project/global installations, missing/present prompts, manual control,
legacy modes, verify-fail return, the complete Coding Ready chain, and Agent
scenarios for docs-only scope, environment blockers, and context recovery.
Independent review caught Quick approval invalidation from mutable spec progress;
progress now lives in the adjacent report. English risk terms retain their original
meaning. Declare the exact task report in Quick file scope while foreign dirty
files still block. Real CLI regression also repaired spec read/write resolution
under the selected project and continuation hints for valid in-progress/done specs.
A zero-match scale baseline first reproduced a nonzero exit, then became
a valid zero count; read errors still fail without weakening risk or required gates.

Before/after commands, scenario behavior, an actual synthetic delivery, full
verification, and package installation results live outside the repository. A
single sample proves that sample only, not population compliance, background
continuation, or Windows execution. Roll back if ordinary routing creates managed
Tasks, docs-only work edits source, modes change silently, missing required evidence
becomes full delivery, custom assets are damaged, or a parallel state owner appears.

## Multica mechanism adoption verification (2026-10-12)

Evidence: quota can be obscured by token-refresh/403 messages; failed calls lose usage; unknown cumulative values revive; duplicate retry events pollute sequences; HOME-only isolation misses Windows profiles; version numbers cannot identify startup builds. The preceding Comet baseline passed 855 tests across 104 files.

Hypothesis: extend existing failure classification, invocation evidence, process supervision, fixture environment, and build finalization without adding Skills, Hooks, or state machines. Independent review found adapter/Runner classification inconsistency; the fix shares the existing failure owner and tests permanent usage limits against temporary concurrency limits.

Representative cases: 403 usage limits receive no credit or automatic retry; failed physical calls contribute usage once; known→unknown→known and unknown→success remain unknown; duplicate attempts, foreign sessions, policy rejection, and late same-chunk success; clean/dirty/nested/non-Git provenance; outer environment restoration and preserved TMP/TEMP. New regression cases were observed failing before passing. Fixture verification uses neither external models nor business databases.

Limits: these checks establish mechanism and installation behavior, not provider reliability, development success rates, or Windows machine compatibility. Codex app-server Guardian and excludeTurns are not copied. Revert affected changes if classification credits, usage duplication, unknown revival, environment leakage, false provenance, or changed stale gating appear; retain failure evidence and rerun representative cases and final full gates after repair.

Final result: all 908 tests across 106 files passed, together with full type checking, ESLint, design/managed gates, and strict Skill Registry audit (16/16, zero English mirror gaps). Independent five-axis review found and closed two classification issues. The 404-file npm package installed into a temporary consumer; a real MCP process verified unknown startup provenance, immutable startup identity across metadata replacement, and rejection after installed-code change. No Windows machine, external model, or business database validation was performed. No commit, release, or global npm CLI replacement was made. Log: `/tmp/superflow-multica-verification-final.log`.

## 0.5.22 global chain review

Baseline: 908 tests across 106 files after Multica adoption. Isolated reproduction found delivery falsely rejecting fenced TODO/CASE_PASS, archive accepting example PASS over body FAIL, pure OpenSpec entry bypassing SDD closeout, selected-agent refresh expanding to another host, asset-only updates escaping MCP staleness, and reused service PIDs exposing unrelated processes to termination. Owners are canonical lint/archive gates, Skill Registry routing, update-target resolution, and runtime service management.

Hypothesis: share body facts, clarify SDD routing, filter selected platforms, and complete fingerprint closure and OS-identity/startup checks without parallel Skills, Hooks, or Task/Run state machines. Positive/negative cases include real body TODO/FAIL, fenced examples, BLOCKED document freezes, moved archive recovery, single/both-agent updates, asset replacement, valid service reuse, legacy unknown identity, reused PIDs, and failed startup identity observation. New regressions were observed RED before GREEN; fixtures prove neither external-model compliance nor Windows machine behavior.

Revert affected owner changes if body FAIL is admitted, valid closeout is rejected, platform writes expand, stale detection is lost, an unverified process is stopped, failed startup claims tasks, or extra calls are introduced. Retain raw evidence, repair, and rerun representative positive/negative cases and full release gates.

Final stable-source result: all 968 tests across 107 files passed, with type checking, ESLint, global/managed design gates, and strict Skill audit. Independent five-axis review reproduced and closed bidirectional readiness, Chinese closeout compatibility, and historical Blocked exemption issues. Owned real Node fixtures cover valid readiness, abnormal exit, and live-lock conflict. Full log: `/tmp/superflow-0.5.22-verification-final.log`. Build, package, and release-artifact evidence is recorded in the 0.5.22 annotated tag release.

## Skill entry and naming consolidation (2026-10-13)

Evidence: users could not identify the router or its product from the menu. Sixteen registered skills mixed Superflow/OpenSpec names; docs/design/implement were hard to distinguish; two archive entries required state-file knowledge. API annotations used a separate optional copy installer outside the Registry. Owners are skill contracts, host presentation, and installation; Task/Run state, the three JSON protocols, and business acceptance strategy do not change.

Baseline: the existing 0.5.22 record reports 107 files and 968 tests; 16 registered skills plus one auxiliary skill and seven Codex phase prompts. Hypothesis: one default superflow entry, consistent internal superflow-* names, explicit contracts/handoff/build duties, and unified archive/installation owners reduce user choices while preserving contracts. The user requested no old-name aliases. Modified or unknown assets remain with diagnostics; fingerprinted original assets move to recoverable backups outside discovery directories.

Cases: repeated bilingual Codex/Claude deployment; Claude-only internal menu hiding while Codex retains explicit access; discovering old project installations without state; original, custom, symlink, and already-backed-up asset retirement; native pure OpenSpec archive and fail-closed missing SDD state. Independent review found and closed four issues: old-project discovery, historical fingerprints, pure OpenSpec Hook conflict, and repeated backup convergence. Fingerprints cover all 24 release tags; retired names serve migration discovery only, never routing.

Results: all 107 test files and 973 tests pass, together with lint, build, global/managed design gates, strict skill audit (16/16, no English gaps), and 32 skill-file validations. Real v0.5.20/v0.5.21 Git assets pass all 16 migration cases across two tags, languages, hosts, and scopes. There remain 16 core skills after merging archive and registering API annotations; exactly one default public entry; Codex prompts decrease from seven to one. A temporary pure OpenSpec change also passed the real Hook and native CLI archive, including delta merge and directory movement. Pack preview verifies new paths and removal of old entries. Log: `/tmp/superflow-skill-cleanup-tests-final.log`.

Limits: this verifies naming, deployment, gates, and migration, not real third-party task success, model routing compliance, or Windows hardware. No current-host installation or npm release was performed. Roll back the affected owner if unknown assets are retired, original old skills remain as defaults, pure OpenSpec is blocked, or missing SDD state is allowed. Preserve original assets and retirement backups; fix and rerun representative cases.

## Evaluation material isolation

### Branch observations, runtime binding, and report formatting repairs

Observed failures: method-level success was copied into complete branch success and an
old runtime copy received a new build label. Ordinary prose near review tables was parsed
as malformed rows and unclear path bases caused repeated full-report rewrites. Owners are
the project adapter, existing fact validator, and report parser/template, respectively;
unobserved supplier congestion is not a supported explanation.

The baseline is the current CLI before repair. The hypothesis is that checking required
branches, actual runtime bytes and process declarations in existing coverage/receipts,
accepting normal canonical Markdown prose, and exposing the single root base reduces false
PASS and format rework. Real child processes and temporary artifacts first demonstrate RED
for missing, duplicate, failed, or unexecuted branches, wrong copies/hashes, and duplicate
PIDs; complete observations pass. Report cases cover ordinary prose, escaped pipes, nested
analysis, unanchored findings, malformed tables, and a bilingual nested-cwd prepare/return
chain. Receipt replay and commit-index checks must still verify the actual copy, not just
validate on first write. Project adapters reuse this capture's canonical validator.

Keep runtime evidence outside this repository. These results establish deterministic tool
behavior, not real-model speed, business-test sufficiency, or arbitrary PID-to-loaded-byte
attestation. Project observations and independent review establish actual launch and immutable
copy identity. Roll back for old copies or missing branches passing, valid prose rejection,
overwritten originals, rebound historical hashes, or unrelated business reruns after formatting.
Repair the existing owner without weakening required checks or adding business strategy to prompts.

Keep external-project raw cases and detailed run evidence in a task-owned external
directory. Retain only de-identified mechanism evaluations and minimal synthetic
regressions here, following “External-project verification isolation” in the global
design principles. Verify existing implementation by default; maintaining an
evaluation does not authorize reimplementation or business dependencies. Evidence
authenticity and eligibility for CLI distribution are separate checks.

## Document delivery exit and workspace convergence (2026-10-15)

Evidence and baseline: targeted review of the latest two commits ran 222 tests;
three failed after the source path base changed. Synthetic cases also reproduced
writes to an unselected workspace, a dropped CLI path option, keyword false
positives, and template guidance accepted as owner confirmation. The proposal
skill explicitly announced implementation readiness after OpenSpec applyRequires
completed, before full Superflow delivery. Owners are document contracts, existing
gates, and workspace resolution.

Hypothesis and ECC scope: one change-relative source base, no fallback from a
selected workspace, and existing templates/language configuration restore factual
consistency. Semantic contradictions remain advisory for Agent review. Proposal
owns base artifacts; existing contracts, design, and handoff owners continue the
same document task. Only the existing coding-ready gate establishes development
readiness. No new Skill, Hook, protocol field, state machine, or legacy-format
compatibility branch is introduced under this request.

Representative cases: Chinese and English assets installed for Codex and Claude
must not route a proposal directly to coding. Proposal-only requests retain their
narrow scope; document-only authorization never starts implementation. The real
gate rejects an OpenSpec-only package. Initial implementation requires strict
readiness; resumed implementation with a valid receipt permits intended code
changes while frozen-contract drift still blocks. Other positive/negative cases
cover nested source paths, duplicate change names, real CLI --path, template/guard
integration, and completed owner records.

Limits and rollback: synthetic checks prove routing, contracts, and installation
facts, not real Claude compliance rates or comparative framework efficiency.
Revert the responsible change if cross-workspace writes, premature readiness,
example-based confirmation, false rejection of valid implementation resumes, or
language installation drift recurs. Keep the failure evidence and rerun the
representative cases. Final counts, build, and installation results come from
this iteration's actual command outputs.

Final result: all 1080 tests across 113 files passed, along with build, ESLint,
global/managed design checks, and strict Skill audit (16/16, zero English gaps).
Chinese/English and Codex/Claude installation regressions and real CLI/guard
integration passed. The npm dry-run listed 424 files without temporary review
reports or editor files. Independent review found and closed an English behavior
keyword gap; the final full suite covers that fix. Installed local skills and
running Claude sessions were not updated; real-model compliance remains unproven.

## Native execution capabilities and recovery evidence (2026-10-19)

Observed execution exposed a skill/tool set different from the interactive host;
guidance recovery replaced canonical review references, and new invocations could
report previous runtime identities. Owners are host startup adaptation, existing
message handoff and runtime observations, not business contract rewriting. The
focused baseline passed 66 tests across two files without covering these breaks.

Hypothesis: normal native executor capabilities with a read-only supervisor, an
independent guidance ledger, preserved evidence and separate acknowledgement vs
processing semantics prevent lost entry behavior, stale review replay and repeated
engineering. Cases cover old pass/blocked/needs-fix results, acknowledged failure
and retry, explicit Host escalation, absent telemetry and reported empty sets.
New regressions were observed failing before their fixes.

The final full verification report owns the result. Synthetic tests do not prove
provider model identity, model compliance or all real plugin/delegation behavior.
Roll back affected changes if supervisors gain write access, stale results are
promoted, guidance/evidence is lost, budgets are bypassed, or Host escalation
starts repeated engineering. Keep raw evidence outside this repository.

Reverse-host review also found forced memory disabling on fresh/resumed Codex
Executors. They now inherit user features while retaining session, model/effort
and role sandbox boundaries. Three failing assertions were observed before the
fix; regressions also reject forced skill/delegation toggles, ignored user
configuration and writable supervision.

## Native managed convergence (2026-10-19)

Evidence covered rewritten entries, permission overrides, extra engineering
contracts, the two-hour cutoff, global-asset admission and serialized tasks.
Default native management reuses profiles and Task/Run without another state
machine. Agents own requested engineering, Host judges that scope and Runner
records deterministic facts. Frozen legacy gates remain explicitly covered.

The baseline was 116 files and 1132 passing tests. Cases cover actual CLI inputs
and permissions, non-completing natural replies, guidance/findings together,
zero/positive/cancelled budgets, independent concurrency and overlapping roots,
stopped stale locators, Git initialization identity promotion, internal state
protection and normal native business operations. Observed regressions precede
fixes; synthetic tests do not prove provider identity or real model compliance.

Roll back affected changes if requests are lost, responses are promoted without
approval, positive limits are bypassed, native permissions are overridden,
workspace exclusion fails, state becomes writable or legacy contracts migrate
silently. The final same-input report owns full tests, builds and isolated
installation results; incomplete gates must remain explicit.

## Document-first continuity and captured evidence (2026-10-20)

Two runs with identical business source baselines exposed decision/HOW/prompt drift,
redundant projections, idempotency substituted for state changes, synthesized receipts
and missing independent review. Raw evaluation stays outside this repository. Owners
are existing document contracts, handoff, report linter and Flow Owner review, not new
skills/hooks or business instructions in generic management.

Baseline: 1233 tests across 120 files passed; isolated npm installation was blocked by
official-registry connection resets. The hypothesis is to first converge canonical
decisions/per-entry HOW/real acceptance, then capture actual commands and record
independent review while preserving native capability, frozen legacy semantics and gates.

Cases observed eight missing document structures RED, independently found conflicting
short-transaction defaults, reference projection under half legacy size with unchanged
identity and explicit off retained, synthesized PASS rejected for new capture contracts,
actual build/case measurements GREEN and failures/drift/missing measurements retained.
Clean-source execution, isolated host/language installation and npm shim layouts are
covered separately. Existing Owner prohibitions on self-review are not claimed as new;
new review provenance and repair/retest/re-review slots make the obligation auditable.

Pressure reasoning and structural tests do not prove population compliance, Windows
execution or a rerun of real business acceptance. The external full report owns final
results; unknown usage is not zero. Roll back affected owners if projections replace
canonical decisions, legacy contracts migrate, synthesized PASS advances, unredacted
output persists, absent reviewers are called independent, stale repair conclusions are
reused or installation damages unknown assets. Never weaken assertions to evade failure.

## Phase reading, fresh admission and rereview continuity (2026-10-21)

The following records historical evaluation; its valid-frozen-legacy-continuation
exemption is now removed. All current SDD admission and continuation require
observed-delivery.v1, runner-captured.v1 and executionContext for every executable case.
Every PASS receipt requires actual capture; complete delivery references actual current
source-bound independent reports. Retain old files only as history or PARTIAL. Missing
requirements return to their owner for repair and rereview, never earlier-policy promotion.

Comparative evidence showed explicit phase handoff and multi-view review in one run.
Another improved startup checks, real state change and one independent review, but
provided no readable diff or rereview, reissued READY for uncaptured legacy cases,
retained contradictory prose and synthesized post-repair evidence. Recovery controls
are not business guidance. Raw cases, paths and scores remain outside this repository.

Owners are existing entry/phase Skills, coding-ready, canonical review audit and report
linter. Baseline: 1276 tests across 122 files and real package installation passed.
The hypothesis combines a short entry, complete phase reading, fresh capture admission
and current source-bound review without another workflow or capability restriction.

RED cases cover uncaptured new/expired READY, missing/stale reports and source identity,
alternative Markdown findings, empty bodies and None mixed with unresolved text. GREEN
cases exercise all real readiness subgates, valid frozen legacy continuation, observed
execution, current rereview and isolated host/language installation. Independent review
found and closed the alternate-list bug. Detailed entry rules migrate intact; tests
continue checking them at the canonical location instead of deleting assertions.

The external full report owns final results. Structure and synthetic pressure do not
prove reviewer independence, malicious-local tamper resistance, population compliance,
Windows execution or renewed business delivery. Roll back owners if missing provenance
advances, legacy continuation migrates, moved rules disappear, stale review is reused,
controls count as guidance or installation harms unknown assets; preserve failure data.

## One current policy without legacy receipt exemptions (2026-10-21)

The user explicitly rejected old-rule compatibility. Baseline: 1326 tests and actual
package installation passed. Remove legacy READY branching, source-less report passes
and missing capture/context exemptions. All SDD admission/recovery follows current
policy. Historical files remain but grant no approval; native non-SDD/Quick scope is
a task distinction, not a legacy exemption.

RED cases reject complete old READY, missing frozen fields despite real capture and
missing/old/BLOCKED readiness despite valid review. Fixtures use real capture instead
of handwritten successful events. Independent review found additional managed reuse,
resume, authorization and guidance entries that mutated state or started service first;
the same admission owner now guards execution, delivery and final preflight. Native
direct tasks gain no SDD requirement. Current implementation sources may evolve while
frozen contracts remain checked. Generated rereviews stay in existing .sdd/reviews so
execution evidence does not change requirement identity.

The external full report owns final test/install results, not business acceptance.
Roll back affected changes if missing requirements advance, legitimate current code
evolution fails, non-SDD tasks acquire state, recovery loses evidence, execution state
changes before admission or installation damages unknown assets. Preserve evidence;
do not reintroduce old-rule exemptions or weaken assertions to claim a repair.

## Automatic npm installation synchronization (2026-10-21)

Baseline: 1358 passing tests; global postinstall migrated Hooks and requested manual
init without deploying skills or MCP. The installation owner now reuses init/update
and the existing registry. First installation deploys globally to detected hosts;
existing installations retain scopes and language. Caller-owned updates skip duplicate
deployment and dependency recursion.

Cases cover single-host detection, recorded project scope, language retention, npx and
internal-update skips, missing hosts, and failed deployment. Verification uses an
isolated source copy, leaving the active local CLI and assets untouched. Final results
are recorded in this run's evidence. Roll back on expanded targets, duplicate deployment,
false success, or writes to the real user home.

## Automatic updates by default (2026-10-22)

Baseline: 1419 tests and real package installation passed, but the daily hook
still defaulted to check despite the requested automatic updates. Responsibility
belongs to the existing installation/update owner. Default to apply; retain
explicit check/off, locking, throttling and failure retries without adding a
skill, hook or updater. RED cases cover unset/empty modes and default failure;
positive and negative cases exercise command dispatch, both languages, explicit
opt-outs, session/global throttling and locking. Final verification and local
installation results live in the external run report. Synthetic CLI fixtures do
not establish provider-catalog availability. Roll back this default-policy change
if opt-outs install, concurrent updates duplicate work, failures claim success or
lose retry eligibility. Never substitute old caches for official plugin inventory.

## Handoff, traceability and independent review closure (2026-10-22)

Baseline d2c39bb passed 1426 tests and real isolated package installation. External
run evidence exposed repeated batch contracts, closed entry inventories, Owner
rewrites of reviewer conclusions, alternative-entry claims and ambiguous path
bases. Responsibility remains in existing handoff/guard, coverage/task indexes,
review auditor/report linter and Agent semantic judgment.

Reuse these owners for one main/batch ID graph, generated mode/source/body identity,
original four-state reports, separate Owner responses, actual per-finding re-review
with historical file identity, declared/base/resolved path diagnostics and PARTIAL
combinations. Known completion-time stream disconnections use existing transient
classification; authentication/quota failures receive neither retry nor credit.
Guidance covers actual callers/payloads, transaction counterexamples, current
verdicts, business-test/capture-wrapper/archive boundaries and authorization/recovery
evidence. No new Skill, Hook, task state or old-format exemption was introduced.

Representative RED cases retain original assertions: main contracts plus thin
batches, unknown/missing Task/Entry/Case IDs, stale mode/body packages, rewritten
Concerns, duplicate/ancestor Returns, original tampering/missing finding IDs,
historical source evolution, nested paths, PARTIAL/PASS combinations and disconnects
mixed with authentication errors. Independent review findings require repair and
actual re-review. Neutral old/new application probes do not establish population
model compliance or turn structural checks into semantic proof.

The user explicitly deferred local installation: verify/commit only in the isolated
worktree, never merge into the source-linked installed checkout. Package installation
uses isolated consumers only. Final verification, packaging, application comparison
and installed fingerprint checks are recorded externally. Roll back the affected
change if valid tasks/history are rejected, reports are washed clean, normal progress
becomes contract drift, permissions receive credits or metadata is treated as
authenticity proof. Preserve evidence without weakening goals or gates.

## Owner-led test-strategy clarification (2026-10-23)

Baseline b607ed1 passed 1508 tests and real isolated package installation. Existing
guidance already selects signals from source risks, but frozen-plan/inherit-only/
return-to-document-owner wording did not directly distinguish within-case input
strengthening from new Case IDs/contexts, risking static checklists or repeated
approval requests. Responsibility is existing test-guide, Owner/phase and Reviewer
semantic judgment, not another automatic business-test classifier.

Clarify pre-coding agreement, implementation discoveries and final counterexample
review. Same-goal additions proceed autonomously; changed contract identity follows
existing update paths. Business/acceptance baselines and permission decisions remain
protected. Quick retains its approved spec and records proof/decisions alongside it.
Label API/backend integration and browser E2E by actual scope, without a new format,
Hook, state or old-rule exemption.

Use six neutral old/new application scenarios: same-file pure logic, omitted batch
callers, within-case/new-case boundary, unavailable required DB, UI evidence and
undefined business semantics. Old guidance already made reasonable choices; do not
invent baseline failure or improved detection rates. Keep results externally.
Existing deployment consumers, fact gates, strict audit, full verification and
isolated package installation establish wiring, not Agent compliance from prose.

The user defers local installation. Retain commits in the isolated branch, never
merge into the source-linked installed checkout, and compare installed fingerprints.
Revert affected wording if it removes mandatory tests, uses filename heuristics,
bypasses contract/Quick identity, stalls for routine approval or adds a planner.
Do not weaken deterministic verification; final results are recorded externally.

## Delivery depth and canonical consumption (2026-10-23)

Baseline 9e2d7c1 passed 1508 full checks. External analysis found missed real-wiring/caller
counterexamples, measurements copied from expectations, repeated prompts/inapplicability lists
and history mixed with current results. Much of the guidance already existed; missing reads and
contradictory consumers also matter, so additional reminders alone cannot count as resolution.
Owners remain existing semantic guidance, navigation and report gates.

Preserve eight anonymous old-guidance applications, most already sound; evaluate the candidate
under the same conditions without fabricating a detection-rate gain. Deterministic RED cases
cover unmarked same-language conflicts, multiple current Case ledgers and history supplying
current evidence. Independent review exposed HTML code headings/comment-table scope errors,
which receive real repairs using the canonical body classifier without task-index syntax changes.
Thin Prompts require exact current HOW links and full canonical contract checks instead of copied
keywords. Content CAS and external-action claims describe their actual boundaries without a new
classifier. A real anonymous HTTP200 business-failure/database process fixture compares response,
state and persistence separately; equal observed/expected values may pass. This does not certify
production databases or model compliance.

Mirror assets and Registry, preserve original reviews and append dispositions/rechecks. Add no
Skill/Hook/protocol/long-lived state/legacy exemption or external business fix. Commit on the same
branch; use the existing isolated checkout for build/full verification without local installation
or publication. Current external evidence owns final results, costs, limits and rollback. Revert
on historical promotion, valid-evidence rejection, forced deployment for pure functions, admission
without canonical detail, overwritten original reviews or changes to the installed host; never
weaken goals or assertions.


## Existing-contract intake and review preparation (2026-10-26)

Evidence and ownership: external runs still reused stale prose, mechanically rebound review
identity, missed unchanged callers, retried report paths/enums/hashes and recaptured evidence after
style-only edits. Owners are contract consumption, Agent semantic review and existing review-coverage
preparation/diagnostics, not managed state or another supervisor.

Baseline: 3817cef. An anonymized pressure probe already found batch omissions, status writes,
snapshot/token lifecycle gaps and fake measurement with old guidance; do not claim improved model
detection from more prose. Deterministic RED cases show the missing preparation option, nested-cwd
report resolution and finding-set diagnostics without concrete missing/unexpected IDs.

Hypothesis: extend review-coverage to produce exact diff, both snapshots including untracked tests
and a NEEDS_CONTEXT template, avoiding early commits and hand-built omissions. Project-root paths
and complete set diagnostics reduce retries. Guidance changes consumption order, intake and original
preservation; nonfunctional cleanup moves before the first binding build without weakening identity.

Examples cover unstaged/staged additions, removed directories, explicit baseline plus working tree,
nested cwd, symlink escape, non-overwrite and executing the CLI from a real installed tarball.
Keep four states, original identity, actual independent review and capture gates. No new Skill/Hook,
long-lived state, semantic decision engine or old-policy exemption. Both languages/hosts reuse the
single installer. Final tests/review/full verification/local installation are recorded externally.

Synthetic cases do not prove overall model compliance or repaired external business behavior.
Roll back affected changes if packages omit/duplicate changes, expose outside sources, overwrite
returns, promote templates/rebound old hashes, reuse stale builds after source changes or force
unrelated runtime work after documentation-only repairs. Preserve evidence and gates.


## Delegation consumption, capture preflight and review preparation (2026-10-27)

Baseline 258452f passed 88 targeted tests in three files; the previous full run of 1,587 tests is historical baseline evidence. External observations exposed mostly sequential Owner work, plan/path errors discovered after expensive execution, review-format/hash rework, and byte-freezing mutable task progress/live reports. Responsibility belongs to existing Agent consumption, capture/review preparation and source identity, not a new managed scheduler.

Inspect reference source first: computing a dependency frontier differs from deciding how Agents execute it. Retain path rules, precise briefs, neutral orchestration and batched repairs; do not import fixed headcounts, model switching, per-ticket pauses or another checkpoint system. Old Owner guidance already supported reasonable decisions. Isolated old/new consumer probes observe application, not newly invented capabilities, discovery rates or runtime gains.

Deterministic RED/GREEN cases cover batch plan diagnostics without command/output effects, unbuilt dependencies without fabricated PASS, actual build/case capture, canonical initial/response/re-review templates that remain NEEDS_CONTEXT, immutable original/historical source identities and legitimate new-evidence resolved/dismissed results, task checkoff remaining valid while semantic changes invalidate identity, and live reports rejected as contracts. Ordinary files/code/original reviews retain byte checks. A proposed blanket DONE block based on Owner mitigation/deferral words was rejected and is not counted as a gain.

No new Skill, Hook or long-lived state; bilingual/dual-host deployment keeps its existing owner. Targeted tests, independent review, the single full verification entry and local installation are evidenced in the external run records, not inferred from templates or structural PASS. Installation is local-only under user authorization; no release.

Rollback on preflight command execution/input replacement/hidden failure, overwritten original reviews or prepared inputs counted as actual review, status-word rules overriding semantics, changed tasks passing or progress-only edits failing, delegation conflicts/context loss/self-review relabeling, or installation damaging unknown assets. Repair the existing owner or revert the change; never weaken gates or rewrite history to claim success.

## Source scope, measurement diagnostics and batch execution (2026-10-30)

Baseline 6d2d5ce passed 1720 tests through full verification. External observations exposed backend delivery expanded to uncontrolled frontend/rollout work, expensive re-execution caused by measurement/selector mismatch, overwritten attempts and replayed output confusing current facts, and Owners remaining mostly serial or stopping early despite existing guidance. Responsibility belongs to document contracts, Agent consumption and existing evidence tooling; unobserved provider throughput is not a cause established by this evaluation.

The hypothesis is to clarify authority/delivery scope in the canonical source investigation, extend existing capture with same-process multi-Case observations, read-only diagnostics and immutable attempts, and preserve original review statuses. Deterministic counterexamples cover one actual process for identical contexts, missing/duplicate events, nonzero exits with old green output, zero execution, source/target drift, failed recapture preserving originals, diagnostics without execution/promotion and dynamic aliases. Document examples cover read-only repositories, uncontrolled frontend, required local verification, approved cross-stack work, small tasks, serial dependencies, shared resources and DONE_WITH_CONCERNS.

Existing rules already contained most authorization and continuity duties; added prose does not prove model compliance or speed. Actual before/after results, independent reviews, full verification and local installation remain external evidence. Roll back or repair the original owner if external unknowns are called complete, local requirements disappear, old output gains a new identity, failed/missing Cases PASS, originals are overwritten, secrets reach disk before redaction, permissions expand, default hard budgets appear or user assets are damaged. Do not weaken assertions to obtain green results.

An actual readiness counterexample also showed native OpenSpec strict validation rejecting Superflow extension fields. Applicability now has a single frozen owner in `.sdd/applicability.yaml`, while native configuration retains its schema. Regressions check that applicability changes invalidate handoff, derived readiness does not create a hash cycle, and the old location has no compatibility fallback; retain actual OpenSpec strict output separately.

## Final delivery package verification (2026-11-02)

Observed issues include omitted verify execution after build, retained evidence copies older than working results, and review of working outputs while the current report mixes old states. Owners are phase navigation, existing report lint and semantic rereview. Existing final checks already reject malformed reports; more prose cannot establish model compliance. Baseline is the preceding complete verification plus reproducible synthetic failures. Hypothesis: actionable navigation, digest checks on declared copy relationships and independent review binding delivered files reduce omissions and copying rework. Direct references remain lightweight; no mandatory archive directory.

Cases cover both hosts/languages/scopes, rejected CHECK preserving phase, changed originals, stale/missing/duplicate/self copies, missing independent coverage, valid copies, history/fenced examples and wording repairs without business execution. Before changes, stale copies were accepted; runtime tests verify rejection afterward. Results and full gates live in external verification reports, not claims of model compliance. Undeclared copies still need semantic review. Roll back false rejection of valid history/no-copy tasks, stale declared copies accepted, wrong phase advancement or unnecessary business reruns, retaining failure evidence and repairing the existing owner.


## First-verification dependencies and evidence sources (2026-11-03)

Baseline 62ed091 passed 1756 full-verification tests. An observed Owner had read the test guide yet followed batches that required early real tests while blocking the sole adapter behind all features; another batch allowed earlier work. Only final gating exposed method aggregates rather than business observations. This supports a document dependency conflict and consumption failure, not a claim that capture caused all elapsed time. Owners are tasks/tests/navigation, the original Agent and existing report diagnostics. A proposed preparation command did not address the observed main cause and was withdrawn before commit, not counted as a gain.

Hypothesis: repair prerequisites for first verification so raw observations at native assertions flow through the same adapter/capture into the report early; extend remaining Cases without expanding scheduling or evidence formats. Incrementally review the actual dependency repair through the existing three lenses. Synthetic counterexamples reject XML, JSONL, measurement and non-object inputs as receipts with existing check/record recovery navigation, retaining failure semantics. Preserve the withdrawn proposal's original review and actual re-review of the narrowed scope; full verification and dual-host installation results remain external. Guidance alone proves neither compliance nor speed. A later run checks whether the first valid receipt precedes full implementation and reduces observation rework/reruns without lowering coverage. Repair the original owner or revert on unrelated forced pipeline rebuilding, dependency cycles, aggregate laundering or valid-evidence rejection; never weaken gates.
## Execution feedback repair (2026-11-03)

Baseline 66966f4 passed the complete 1760-test verification. External execution showed that reading
skills did not ensure capture use; nested document roots did not activate the existing observer,
Shell edits were missed, and unrelated successful calls cleared another operation's failures.
Responsibility lies in existing verify/capture/report, state recovery projections and observer,
not another prompt checklist or scheduling state machine. The hypothesis is that timely observed
facts and execution-side projection into the single ledger reduce late evidence rework and
misleading feedback, while Owner retains strategy decisions.

Representative RED cases cover failing processes printing PASS, changed sources, ambiguous tables,
in-flight report/review changes, CRLF history, input/output aliases, cross-change plans, preflight
execution, nested markers, Shell edits and unrelated success resets. Positive cases cover valid
receipts, read-only queries, non-SDD work, explicit edits and bounded-snapshot fallback. Complete
Case evidence never promotes overall PASS; existing final gates remain intact. Both languages
and hosts reuse the same installation owner. Complete verification, review and installation stay external.

These examples establish fact consumption and overhead boundaries, not model test selection,
real task speedup or general compliance. Observe first valid receipt timing, evidence rework and
same-failure retries in future runs, without inferring business success from tool success counts.
The observer does not activate when the session cwd is outside SDD and only a tool workdir points
into a subproject. This is a declared limitation, not covered behavior, and adds no cross-project
state registry or scan.
False edit/failure reports, observer delays, queries executing tests, overwritten history/reviews,
false approval or damaged unknown assets require repair of the original owner or rollback,
retaining evidence without weakening assertions.

## Actual feedback delivery and source isolation (2026-11-04)

Baseline 8acf6ce passed the full 1817-test verification, but observed reminders only reached
exit-0 stderr rather than model context; old tests checked printing alone. Project executors
also ignored actual selectors, shared fingerprints expanded recapture, and method counts
substituted for Cases. Owners are native Hook output, existing capture input boundaries and
Agent review of project execution/measurement semantics.

Reuse native additionalContext and Host event manifests; explicit Case sources, receipt unions
and separate build fingerprints retain existing validation, independent-review and index consumers.
Missing inputs require completion, with no old-rule fallback. Synthetic comparisons change one
execution input without invalidating unrelated Cases; common production changes, nonzero/zero
execution and drift remain rejected. A real local CLI and localhost-only fake provider compare
whether old/new output enters actual subsequent requests, consuming no external model quota.
This proves delivery, not model compliance. Cost comparisons count actual build/Case processes
and preserved originals, not external business speed. Independent review found that wrong events
or narrowed matchers could still authorize project-guard removal; the audit now shares complete
canonical registration definitions, failing safely on unknown conditions or missing assets.
Original and follow-up reviews remain separate external evidence.

Full verification, isolated dual-host package installs and final input identities use this run's
external results. Blocking feedback, unknown Host events, production sources moved into Case
inputs to bypass build checks, rebound historical identities or unsafe project-protection removal
require repair of the owner or rollback, retaining failures. Never weaken acceptance or add
supervisors, fixed agent counts or default hard budgets.

## Installation and update runtime consistency (2026-11-04)

Baseline 98ce433 passed the complete 1847-test verification. Multiple Node
installations exposed bare-npm selection of another prefix, version-only checks
accepting another package/build, and bootstrap code installing Node and changing
defaults/npm configuration. Ownership belongs to existing install, update and
deployment code; a native Host executable does not select Superflow's Node.

Reuse the verification entrypoint's npm resolver for bootstrap, updates and
dependency installation. Prefer the visible owned global installation and bind
its prefix. The existing deployer binds Hook Node/CLI paths, read-only queries
share the resolver, and the sole update owner performs upgrades. Existing doctor
reports read-only runtime identity; npm deployment and updates verify actual
package/build identity, excluding transient npm shims from user entrypoint checks.
No new registry, Hook or background service is introduced.

RED cases cover foreign npm, unconsented environment changes, identical versions
at different installations and Hook PATH drift. Follow-up cases cover existing
install reuse, unavailable runtimes, global/local scope, Windows npm entrypoints,
dual-host bindings and actual tarball consumption. Full verification and isolated
installation evidence stay outside the repository; the active task's local
installation is not replaced. Wrong-prefix writes, changed Node/npm defaults,
ignored identity conflicts, false hot-load claims or real-user writes require
owner repair or rollback with retained evidence, never multi-install workarounds
or earlier-policy fallbacks.

Fresh-machine review retained consented dependency provisioning: source entries
with no Node and npm bootstrap with an old Node share platform provisioners.
Only interactive acceptance or explicit yes permits a checksum-verified LTS in
the user runtime directory. Preserve Node defaults/npm configuration and display
any necessary CLI PATH append before consent. A sole launcher generator binds
absolute Node/CLI paths, backs up owned entries and preserves custom modifications.
Isolated cases cover no consent/decline, bad checksum, cache reuse, execution with
no PATH Node, literal arguments, owned-alias repair and npm handoff. POSIX terminal
cancellation ran natively; no Windows-machine execution is claimed.

## Verifiable capability delivery loop (2026-11-06)

The pre-change source is the baseline. External comparisons observed horizontal task progress,
failed guesses at native workspace instructions, evidence bookkeeping/recapture, and delegation
that did not shorten the critical path. Strictness alone is not delivery benefit. Owners are
the existing CLI task navigation, capture and phase skills; no Hook, managed-state or business
acceptance changes.

Plan: reuse status task graph and canonical Markdown classification for read-only implement
instructions; reuse capture preflight and original receipt validation for ordered original
plans and explicit valid reuse; consolidate bilingual build guidance around task outcomes,
verification references and phase-scoped reading, preserving full independent review. Observe
RED synthetic cases, then actual command counts: initial build/two Cases, unchanged zero business
processes, one changed Case reruns alone, changed production rebuilds and reruns affected Cases.
Bad later plans, unknown outputs and reversed dependencies fail before execution; first failure
stops subsequent work.

Final results belong to the external full verification summary and actual independent review.
Synthetic counts and shorter prompts do not prove model speed, token savings or semantic gains.
Rollback on stale/unexecuted reuse, unknown-output overwrite, cross-change execution, phase
violations, method counts masquerading as acceptance or omitted independent review. Fix the
existing owner without weakening gates.

Further source checks reproduced hard-coded contextFiles omitting actual specs/design, arbitrary
title ID matching disagreeing with coverage first-token identity, and process-local notification
caches causing three CLI processes to issue three queries through unbound npm. Navigation now
reuses the manifest and canonical task index; notifications reuse npm runtime/state ownership.
Cases cover multiple specs, declared project design outside change, source additions/removals and
failures, exact ID case/punctuation/dependencies, isolated offline process query counts, identity
changes, failure backoff, concurrency and disabled zero side effects. Unknown inventories never
silently degrade. Roll back caching if incorrect cross-install reuse or extra query/configuration
work outweighs benefit; do not add another updater.

## Review follow-up closure (2026-12-09)

Evidence: the independent review of the merged `codex/capability-delivery-loop` branch left three
medium findings. `superflow implement <change> --instructions` threw an unhandled ENOENT stack
when a change lacked `.sdd/state.yaml` or its directory did not exist. A version-check lock
directory left without its owner file by an interrupted process or a failed removal made every
later CLI skip the check silently. The task graph required an ID as the first token, but its
diagnostic named no location and the Tasks format did not state the rule. Owners are the
read-only navigation entry, the existing version-check throttle, the task-graph diagnostic,
and the bilingual Tasks format mirrors that carry the canonical text; no Skill routing,
Hook, managed state or installation surface changes.

Baseline: full verification passed at `aa660bf`. The assumption is that both read failures
and the lock leftover are deterministic facts handled inside the existing owners, with
unchanged normal paths and no added queries, files or state. Navigation now returns blocked
with a single issue for a change without state and skips the source inventory; a missing or
non-directory change raises a clear bilingual error. An ownerless lock directory keeps the
existing stale threshold: a fresh one belongs to a CLI still acquiring and is preserved; a
stale one receives the owner file in place, and only an owner that finds its own token alone
keeps the lock, while any other yields and cleans up, so the optional check never runs
twice. The diagnostic reports `file:line` with the actual first token, and both Tasks format
mirrors state the ID rule. Representative cases went RED first: missing state, missing or
non-directory change, fresh and stale ownerless locks, six-process concurrent recovery, a
stalled owner whose token was replaced, and tagged or bold legacy titles. Abandoned-lock
recovery, unknown-lock preservation and merge cases still pass. Conclusion: the targeted
cases pass and recovery never issued a second query; full verification results belong to
this round's single entrypoint summary.

Roll back if navigation reports a stateless change as ready, recovery removes a live owner's lock
or duplicates a query, or the diagnostic rejects a valid ID. Revert the owning change without
weakening gates.
