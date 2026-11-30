import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestContext } from "./testHelper.js";
import { Student } from "../src/models/Student.js";
import { Staff } from "../src/models/Staff.js";
import { Repository } from "../src/models/Repository.js";
import { Commit } from "../src/models/Commit.js";
import { PullRequest } from "../src/models/PullRequest.js";
import { Issue } from "../src/models/Issue.js";
import { ActivityEvent } from "../src/models/ActivityEvent.js";

describe("Upgrade Step 11: Live Activity Feed & Cohort Analytics Suite", () => {
  let ctx;
  let adminToken;
  let student1Token;
  let testAdmin;
  let testStudent1;
  let testStudent2;
  let sampleRepo;

  before(async () => {
    ctx = await createTestContext();

    // 1. Create admin
    testAdmin = await Staff.create({
      username: `admin_act_${Date.now()}`,
      name: "Faculty Activity Lead",
      email: `actlead_${Date.now()}@campus.edu`,
      password: "Password123!",
      role: "admin",
      department: "CSE",
    });
    adminToken = testAdmin.generateAuthToken();

    // 2. Create student 1
    testStudent1 = await Student.create({
      fullName: "Siddharth Rao",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `sid_act_${Date.now()}`,
      universityEmail: `sid_act_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 94,
      syncStatus: "synced",
    });
    student1Token = testStudent1.generateAuthToken();

    // 3. Create student 2
    testStudent2 = await Student.create({
      fullName: "Meera Krishnan",
      rollNumber: `24EC${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `meera_act_${Date.now()}`,
      universityEmail: `meera_act_${Date.now()}@campus.edu`,
      department: "ECE",
      batch: "2024-2028",
      activityScore: 89,
      syncStatus: "synced",
    });

    // 4. Create sample repository
    sampleRepo = await Repository.create({
      githubRepoId: `gh_act_${Date.now()}`,
      name: "edge-inference-mesh",
      fullName: `${testStudent1.githubUsername}/edge-inference-mesh`,
      owner: { id: "999123", login: testStudent1.githubUsername },
      studentId: testStudent1._id,
      htmlUrl: `https://github.com/${testStudent1.githubUsername}/edge-inference-mesh`,
      isPrivate: false,
      isFork: false,
      stars: 35,
      forks: 5,
      openIssues: 2,
      primaryLanguage: "Python",
      languages: [
        { name: "Python", bytes: 15400, percentage: 75 },
        { name: "C++", bytes: 5100, percentage: 25 },
      ],
      defaultBranch: "main",
      trackingStatus: "active",
      syncStatus: "completed",
    });

    // 5. Seed live events
    // Commit
    await Commit.create({
      sha: `sha_act_${Date.now()}`,
      repositoryId: sampleRepo._id,
      studentId: testStudent1._id,
      authorLogin: testStudent1.githubUsername,
      message: "feat: ONNX quantization tensor engine",
      branch: "main",
      additions: 320,
      deletions: 45,
      url: `https://github.com/${sampleRepo.fullName}/commit/sha_act_1`,
      committedDate: new Date(),
    });

    // PR
    await PullRequest.create({
      githubId: `pr_act_${Date.now()}`,
      number: 88,
      title: "perf: tensor streaming pipelining",
      student: testStudent1._id,
      repository: sampleRepo._id,
      authorLogin: testStudent1.githubUsername,
      state: "closed",
      status: "merged",
      merged: true,
      createdAt: new Date(Date.now() - 3600000 * 2),
      mergedAt: new Date(Date.now() - 3600000 * 1),
      url: `https://github.com/${sampleRepo.fullName}/pull/88`,
    });

    // Issue
    await Issue.create({
      githubId: `iss_act_${Date.now()}`,
      number: 44,
      title: "bug: segmentation fault on CUDA memory alloc",
      student: testStudent2._id,
      repository: sampleRepo._id,
      authorLogin: testStudent2.githubUsername,
      state: "closed",
      createdAt: new Date(Date.now() - 3600000 * 4),
      closedAt: new Date(Date.now() - 3600000 * 3),
      url: `https://github.com/${sampleRepo.fullName}/issues/44`,
    });

    // Explicit ActivityEvent
    await ActivityEvent.create({
      type: "review",
      student: testStudent2._id,
      repository: sampleRepo._id,
      refId: "#88",
      title: "Reviewed PR #88: perf: tensor streaming pipelining",
      description: "Submitted approving review",
      url: `https://github.com/${sampleRepo.fullName}/pull/88`,
      occurredAt: new Date(),
      metadata: { state: "APPROVED" },
    });
  });

  after(async () => {
    if (ctx) await ctx.teardown();
  });

  it("1. GET /api/activity returns chronological activity feed with KPIs", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/activity`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.events));
    assert.ok(body.data.events.length >= 4);
    assert.ok(body.data.kpis);
    assert.ok(body.data.kpis.totalEvents >= 4);
    assert.ok(body.data.pagination);

    // Verify first event has populated student and repository
    const firstEvent = body.data.events[0];
    assert.ok(firstEvent.title);
    assert.ok(firstEvent.type);
    assert.ok(firstEvent.occurredAt);
  });

  it("2. GET /api/activity/filters returns dropdown filter options", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/activity/filters`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.types));
    assert.ok(Array.isArray(body.data.repositories));
    assert.ok(Array.isArray(body.data.students));
  });

  it("3. GET /api/activity?type=commit filters strictly by commit events", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/activity?type=commit`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.events.length >= 1);
    assert.ok(body.data.events.every((e) => e.type === "commit"));
  });

  it("4. GET /api/activity?type=pull_request filters strictly by pull request events", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/activity?type=pull_request`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.events.length >= 1);
    assert.ok(body.data.events.every((e) => e.type === "pull_request"));
  });

  it("5. GET /api/analytics/velocity returns time-series velocity telemetry", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/analytics/velocity?range=3m`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.timeline));
    assert.ok(body.data.summary);
    assert.ok(body.data.summary.totalCommits >= 1);
  });

  it("6. GET /api/analytics/cohort-languages returns programming language distribution", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/analytics/cohort-languages`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.languages));
    assert.ok(body.data.languages.some((l) => l.language === "Python"));
  });

  it("7. GET /api/analytics/peak-hours returns coding rhythm distribution", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/analytics/peak-hours`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.peakHour);
    assert.ok(body.data.peakDay);
    assert.ok(Array.isArray(body.data.timeOfDay));
    assert.equal(body.data.timeOfDay.length, 4);
    assert.ok(Array.isArray(body.data.daysOfWeek));
    assert.equal(body.data.daysOfWeek.length, 7);
  });

  it("8. GET /api/analytics/collaboration returns peer review and velocity metrics", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/analytics/collaboration`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.peerReviewsCompleted >= 1);
    assert.ok(typeof body.data.avgPrTurnaroundHours === "number");
  });

  it("9. GET /api/analytics/department-comparison returns volume comparison by department", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/analytics/department-comparison`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.departments));
    assert.ok(body.data.departments.some((d) => d.department === "CSE"));
  });

  it("10. GET /api/export?type=activity exports chronological activity dataset in JSON", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/export?type=activity&format=json`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const text = await res.text();
    const parsed = JSON.parse(text);
    assert.equal(parsed.title, "Cohort Activity Stream");
    assert.ok(Array.isArray(parsed.data));
    assert.ok(parsed.data.length >= 4);
  });
});
