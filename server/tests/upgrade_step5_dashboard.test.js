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
import { Setting } from "../src/models/Setting.js";
import { RateLimitSnapshot } from "../src/models/RateLimitSnapshot.js";

describe("Upgrade Step 5: Admin Dashboard Merge & Export Suite", () => {
  let ctx;
  let adminToken;
  let testStudent;
  let testRepo;

  before(async () => {
    ctx = await createTestContext();

    // 1. Create admin staff
    const admin = await Staff.create({
      username: `admin_${Date.now()}`,
      name: "Admin Coordinator",
      email: `admin_${Date.now()}@campus.edu`,
      password: "Password123!",
      role: "admin",
      department: "CSE",
    });
    adminToken = admin.generateAuthToken();

    // 2. Seed active scoring weights setting
    await Setting.findOneAndUpdate(
      { key: "scoring_weights" },
      {
        key: "scoring_weights",
        value: {
          commits: 30,
          pullRequests: 20,
          issues: 10,
          codeReviews: 15,
          repositories: 15,
          activeDays: 10,
        },
        category: "scoring",
        description: "Scoring formula weight percentages",
      },
      { upsert: true, new: true }
    );

    // 3. Seed RateLimitSnapshot
    await RateLimitSnapshot.create({
      source: "rest",
      limit: 5000,
      remaining: 4950,
      used: 50,
      resetAt: new Date(Date.now() + 45 * 60000),
      resource: "core",
      isAuthenticated: true,
    });

    // 4. Seed test student with activity
    testStudent = await Student.create({
      fullName: "Ananya Sharma",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `ananya_${Date.now()}`,
      universityEmail: `ananya_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 88,
      syncStatus: "synced",
      lastSyncedAt: new Date(),
    });

    // 5. Seed test repository
    testRepo = await Repository.create({
      studentId: testStudent._id,
      student: testStudent._id,
      githubRepoId: `repo_${Date.now()}`,
      name: "campus-connect-ai",
      fullName: `${testStudent.githubUsername}/campus-connect-ai`,
      owner: { login: testStudent.githubUsername, id: "12345" },
      htmlUrl: `https://github.com/${testStudent.githubUsername}/campus-connect-ai`,
      primaryLanguage: "TypeScript",
      stars: 12,
      forks: 3,
      commitCount: 25,
      prCount: 5,
      openIssues: 2,
      contributorCount: 3,
      isTracking: true,
      isTracked: true,
    });

    // 6. Seed Commit
    await Commit.create({
      studentId: testStudent._id,
      repositoryId: testRepo._id,
      repositoryName: testRepo.fullName,
      sha: `c0ffee${Date.now()}`,
      message: "feat: implement neural ranker module",
      authorLogin: testStudent.githubUsername,
      branch: "main",
      additions: 150,
      deletions: 20,
      committedDate: new Date(),
      url: `https://github.com/${testStudent.githubUsername}/campus-connect-ai/commit/c0ffee`,
    });

    // 7. Seed PullRequest
    await PullRequest.create({
      student: testStudent._id,
      repository: testRepo._id,
      number: 1,
      title: "Add transformer model inference pipeline",
      authorLogin: testStudent.githubUsername,
      state: "closed",
      status: "merged",
      isMerged: true,
      mergedAt: new Date(),
      createdAt: new Date(),
      githubId: `pr_${Date.now()}`,
      url: `https://github.com/${testStudent.githubUsername}/campus-connect-ai/pull/1`,
      htmlUrl: `https://github.com/${testStudent.githubUsername}/campus-connect-ai/pull/1`,
    });

    // 8. Seed Issue
    await Issue.create({
      student: testStudent._id,
      repository: testRepo._id,
      number: 10,
      title: "Fix tensor dimension mismatch on batch evaluation",
      authorLogin: testStudent.githubUsername,
      state: "closed",
      commentsCount: 3,
      createdAt: new Date(),
      githubId: `issue_${Date.now()}`,
      url: `https://github.com/${testStudent.githubUsername}/campus-connect-ai/issues/10`,
      htmlUrl: `https://github.com/${testStudent.githubUsername}/campus-connect-ai/issues/10`,
    });

    // 9. Seed ActivityEvent
    await ActivityEvent.create({
      student: testStudent._id,
      repository: testRepo._id,
      type: "commit",
      action: "pushed 1 commit",
      actorLogin: testStudent.githubUsername,
      title: "Pushed 1 commit to main",
      description: "feat: implement neural ranker module",
      occurredAt: new Date(),
      githubEventId: `evt_${Date.now()}`,
    });
  });

  after(async () => {
    if (ctx && ctx.teardown) await ctx.teardown();
  });

  it("1. GET /api/admin/dashboard returns 200 with 6 KPIs, rate limit, and telemetry", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/admin/dashboard?department=all`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    const data = body.data;

    // Check 6 KPIs
    assert.ok(data.kpis, "kpis object should be present");
    assert.ok(typeof data.kpis.students === "number" && data.kpis.students >= 1);
    assert.ok(typeof data.kpis.repositories === "number" && data.kpis.repositories >= 1);
    assert.ok(typeof data.kpis.commits === "number" && data.kpis.commits >= 1);
    assert.ok(typeof data.kpis.pullRequests === "number" && data.kpis.pullRequests >= 1);
    assert.ok(typeof data.kpis.issues === "number" && data.kpis.issues >= 1);
    assert.ok(typeof data.kpis.contributors === "number" && data.kpis.contributors >= 1);

    // Check Rate Limit Telemetry constraint: remaining + used === limit
    assert.ok(data.rateLimit, "rateLimit telemetry must be present");
    assert.equal(
      data.rateLimit.remaining + data.rateLimit.used,
      data.rateLimit.limit,
      "remaining + used must equal limit"
    );

    // Check Data Synchronization Telemetry
    assert.ok(data.syncTelemetry, "syncTelemetry must be present");
    assert.ok(data.syncTelemetry.liveStatus);
    assert.ok(typeof data.syncTelemetry.trackedStudents === "number");

    // Check Scoring Formula & Live Worked Example
    assert.ok(data.scoring, "scoring object must be present");
    assert.ok(data.scoring.formula.includes("Score ="));
    assert.ok(data.scoring.weights.commits === 30);
    assert.ok(data.scoring.workedExample, "workedExample from top student must be present");
    assert.ok(data.scoring.workedExample.student.fullName);

    // Check Rankings
    assert.ok(Array.isArray(data.rankings) && data.rankings.length >= 1);
    const topRanked = data.rankings[0];
    assert.equal(topRanked.rank, 1);
    assert.ok(topRanked.activityScore >= 0);

    // Check Tracked Repositories
    assert.ok(Array.isArray(data.trackedRepositories));
    assert.ok(data.trackedRepositories.some((r) => r.name === "campus-connect-ai"));

    // Check Recent Activity feed
    assert.ok(Array.isArray(data.recentActivity) && data.recentActivity.length >= 1);
  });

  it("2. GET /api/export with format=csv returns RFC 4180 CSV spreadsheet", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/export?type=rankings&format=csv`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /text\/csv/);
    assert.match(res.headers.get("content-disposition"), /attachment; filename="student_rankings_/);

    const csvText = await res.text();
    assert.ok(csvText.includes("Rank,Student Name,Roll Number,GitHub Handle"));
    assert.ok(csvText.includes("Ananya Sharma"));
  });

  it("3. GET /api/export with format=xlsx returns Excel binary workbook buffer", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/export?type=rankings&format=xlsx`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.equal(res.status, 200);
    assert.match(
      res.headers.get("content-type"),
      /application\/vnd.openxmlformats-officedocument.spreadsheetml.sheet/
    );
    const buffer = await res.arrayBuffer();
    assert.ok(buffer.byteLength > 1000, "Excel buffer should be non-empty");
  });

  it("4. GET /api/export with format=json returns structured JSON data dump", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/export?type=rankings&format=json`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /application\/json/);
    const json = await res.json();
    assert.equal(json.title, "Student Cohort Rankings");
    assert.ok(json.totalRows >= 1);
    assert.ok(Array.isArray(json.data));
    assert.ok(json.data.some((s) => s.fullName === "Ananya Sharma"));
  });

  it("5. GET /api/export with format=pdf returns printable PDF document buffer", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/export?type=rankings&format=pdf`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /application\/pdf/);
    const buffer = await res.arrayBuffer();
    assert.ok(buffer.byteLength > 500, "PDF buffer should be non-empty");
  });
});
