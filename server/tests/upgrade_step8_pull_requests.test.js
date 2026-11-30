import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestContext } from "./testHelper.js";
import { Student } from "../src/models/Student.js";
import { Staff } from "../src/models/Staff.js";
import { Repository } from "../src/models/Repository.js";
import { PullRequest } from "../src/models/PullRequest.js";

describe("Upgrade Step 8: Pull Requests Analysis Suite", () => {
  let ctx;
  let adminToken;
  let student1Token;
  let student2Token;
  let testAdmin;
  let testStudent1;
  let testStudent2;
  let sampleRepo;
  let prOpen;
  let prMerged;
  let prClosed;

  before(async () => {
    ctx = await createTestContext();

    // 1. Create admin
    testAdmin = await Staff.create({
      username: `admin_pr_${Date.now()}`,
      name: "Faculty Review Lead",
      email: `prlead_${Date.now()}@campus.edu`,
      password: "Password123!",
      role: "admin",
      department: "CSE",
    });
    adminToken = testAdmin.generateAuthToken();

    // 2. Create student 1
    testStudent1 = await Student.create({
      fullName: "Ananya Sharma",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `ananya_pr_${Date.now()}`,
      universityEmail: `ananya_pr_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 91,
      syncStatus: "synced",
    });
    student1Token = testStudent1.generateAuthToken();

    // 3. Create student 2 (reviewer)
    testStudent2 = await Student.create({
      fullName: "Karan Patel",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `karan_pr_${Date.now()}`,
      universityEmail: `karan_pr_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 89,
      syncStatus: "synced",
    });
    student2Token = testStudent2.generateAuthToken();

    // 4. Create repository
    sampleRepo = await Repository.create({
      studentId: testStudent1._id,
      student: testStudent1._id,
      githubRepoId: `repo_pr_${Date.now()}`,
      name: "campus-pr-tracker",
      fullName: `${testStudent1.githubUsername}/campus-pr-tracker`,
      ownerLogin: testStudent1.githubUsername,
      owner: {
        id: "234567",
        login: testStudent1.githubUsername,
      },
      primaryLanguage: "JavaScript",
      isTracked: true,
      url: `https://github.com/${testStudent1.githubUsername}/campus-pr-tracker`,
      htmlUrl: `https://github.com/${testStudent1.githubUsername}/campus-pr-tracker`,
      starsCount: 22,
      forksCount: 6,
    });

    // 5. Create PR 1: Merged PR with Real Reviewer
    prMerged = await PullRequest.create({
      githubId: `pr_gh_${Date.now()}_1`,
      number: 101,
      repository: sampleRepo._id,
      student: testStudent1._id,
      authorLogin: testStudent1.githubUsername,
      title: "feat: implement AES-256-GCM token encryption security service",
      body: "Comprehensive encryption service with tests and key rotation.",
      state: "closed",
      merged: true,
      status: "merged",
      additions: 184,
      deletions: 12,
      changedFiles: 4,
      commentsCount: 3,
      headBranch: "feat/encryption",
      baseBranch: "main",
      reviewers: [
        {
          login: testStudent2.githubUsername,
          student: testStudent2._id,
          state: "APPROVED",
        },
      ],
      createdAt: new Date(Date.now() - 3600000 * 48),
      mergedAt: new Date(Date.now() - 3600000 * 24),
      url: `https://github.com/${sampleRepo.fullName}/pull/101`,
    });

    // 6. Create PR 2: Open PR
    prOpen = await PullRequest.create({
      githubId: `pr_gh_${Date.now()}_2`,
      number: 102,
      repository: sampleRepo._id,
      student: testStudent1._id,
      authorLogin: testStudent1.githubUsername,
      title: "fix: resolve deadlock in commit pagination stream",
      body: "Prevents race conditions in Mongoose cursor pagination.",
      state: "open",
      merged: false,
      status: "open",
      additions: 45,
      deletions: 6,
      changedFiles: 2,
      commentsCount: 1,
      headBranch: "fix/pagination-deadlock",
      baseBranch: "main",
      reviewers: [
        {
          login: testStudent2.githubUsername,
          student: testStudent2._id,
          state: "CHANGES_REQUESTED",
        },
      ],
      createdAt: new Date(Date.now() - 3600000 * 12),
      url: `https://github.com/${sampleRepo.fullName}/pull/102`,
    });

    // 7. Create PR 3: Closed without merging (belonging to student 2)
    prClosed = await PullRequest.create({
      githubId: `pr_gh_${Date.now()}_3`,
      number: 103,
      repository: sampleRepo._id,
      student: testStudent2._id,
      authorLogin: testStudent2.githubUsername,
      title: "refactor: experimental memory cache prototype",
      body: "Closed after architectural review.",
      state: "closed",
      merged: false,
      status: "closed",
      additions: 80,
      deletions: 120,
      changedFiles: 5,
      commentsCount: 4,
      headBranch: "exp/cache",
      baseBranch: "main",
      reviewers: [],
      createdAt: new Date(Date.now() - 3600000 * 72),
      closedAt: new Date(Date.now() - 3600000 * 60),
      url: `https://github.com/${sampleRepo.fullName}/pull/103`,
    });
  });

  after(async () => {
    if (prMerged) await PullRequest.deleteMany({ _id: { $in: [prMerged._id, prOpen._id, prClosed._id] } });
    if (sampleRepo) await Repository.deleteOne({ _id: sampleRepo._id });
    if (testStudent1) await Student.deleteMany({ _id: { $in: [testStudent1._id, testStudent2._id] } });
    if (testAdmin) await Staff.deleteOne({ _id: testAdmin._id });
    if (ctx && ctx.teardown) await ctx.teardown();
  });

  it("1. GET /api/pull-requests returns paginated PRs with populated author, repo, and reviewers", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/pull-requests?repositoryId=${sampleRepo._id}&limit=100`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.pullRequests));
    assert.ok(body.data.pullRequests.length >= 3);

    const found = body.data.pullRequests.find((p) => p._id.toString() === prMerged._id.toString());
    assert.ok(found, "Found seeded prMerged in results");
    assert.equal(found.title, "feat: implement AES-256-GCM token encryption security service");
    assert.equal(found.student.fullName, testStudent1.fullName);
    assert.equal(found.repository.name, sampleRepo.name);
    assert.ok(Array.isArray(found.reviewers));
    assert.equal(found.reviewers[0].login, testStudent2.githubUsername);
    assert.equal(found.reviewers[0].student.fullName, testStudent2.fullName);
    assert.equal(found.reviewers[0].state, "APPROVED");
  });

  it("2. GET /api/pull-requests returns KPI counts (total, open, merged, closed)", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/pull-requests?repositoryId=${sampleRepo._id}&limit=100`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.data.kpis, "Includes kpis object");
    assert.ok(body.data.kpis.total >= 3);
    assert.ok(body.data.kpis.open >= 1);
    assert.ok(body.data.kpis.merged >= 1);
    assert.ok(body.data.kpis.closed >= 1);
  });

  it("3. GET /api/pull-requests?status=... filters by status correctly", async () => {
    // Filter open PRs
    const resOpen = await fetch(`${ctx.baseUrl}/api/pull-requests?repositoryId=${sampleRepo._id}&status=open&limit=100`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resOpen.status, 200);
    const bodyOpen = await resOpen.json();
    assert.ok(bodyOpen.data.pullRequests.some((p) => p.number === 102));
    assert.ok(!bodyOpen.data.pullRequests.some((p) => p.number === 101));

    // Filter merged PRs
    const resMerged = await fetch(`${ctx.baseUrl}/api/pull-requests?repositoryId=${sampleRepo._id}&status=merged&limit=100`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resMerged.status, 200);
    const bodyMerged = await resMerged.json();
    assert.ok(bodyMerged.data.pullRequests.some((p) => p.number === 101));
    assert.ok(!bodyMerged.data.pullRequests.some((p) => p.number === 102));

    // Filter closed (unmerged) PRs
    const resClosed = await fetch(`${ctx.baseUrl}/api/pull-requests?repositoryId=${sampleRepo._id}&status=closed&limit=100`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resClosed.status, 200);
    const bodyClosed = await resClosed.json();
    assert.ok(bodyClosed.data.pullRequests.some((p) => p.number === 103));
    assert.ok(!bodyClosed.data.pullRequests.some((p) => p.number === 101));
  });

  it("4. GET /api/pull-requests?search=... searches by title, author, or PR number", async () => {
    // Search by title keyword
    const resKeyword = await fetch(`${ctx.baseUrl}/api/pull-requests?search=deadlock`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resKeyword.status, 200);
    const bodyKeyword = await resKeyword.json();
    assert.ok(bodyKeyword.data.pullRequests.some((p) => p.number === 102));

    // Search by number
    const resNum = await fetch(`${ctx.baseUrl}/api/pull-requests?search=101`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resNum.status, 200);
    const bodyNum = await resNum.json();
    assert.ok(bodyNum.data.pullRequests.some((p) => p.number === 101));
  });

  it("5. GET /api/pull-requests enforces student data isolation", async () => {
    // Student 1 should only see PR #101 and #102, NOT Student 2's PR #103
    const res = await fetch(`${ctx.baseUrl}/api/pull-requests`, {
      headers: {
        Authorization: `Bearer ${student1Token}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    const numbers = body.data.pullRequests.map((p) => p.number);
    assert.ok(numbers.includes(101), "Includes student 1's PR 101");
    assert.ok(numbers.includes(102), "Includes student 1's PR 102");
    assert.ok(!numbers.includes(103), "Does NOT include student 2's PR 103");
  });

  it("6. GET /api/pull-requests/filters returns distinct metadata for filter dropdowns", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/pull-requests/filters`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.data.students));
    assert.ok(Array.isArray(body.data.repositories));
    assert.ok(body.data.students.some((s) => s.githubUsername === testStudent1.githubUsername));
    assert.ok(body.data.repositories.some((r) => r.name === sampleRepo.name));
  });

  it("7. GET /api/pull-requests/:id returns single PR details", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/pull-requests/${prMerged._id}`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.number, 101);
    assert.equal(body.data.headBranch, "feat/encryption");
    assert.equal(body.data.baseBranch, "main");
  });

  it("8. GET /api/export?type=pullRequests exports PR data with reviewers", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/export?type=pullRequests&format=json&search=encryption`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const text = await res.text();
    const parsed = JSON.parse(text);
    assert.ok(Array.isArray(parsed.data));
    assert.ok(parsed.data.some((p) => p.number === "#101"));
    const prItem = parsed.data.find((p) => p.number === "#101");
    assert.ok(prItem.reviewers.includes(testStudent2.fullName) || prItem.reviewers.includes(testStudent2.githubUsername));
  });
});
