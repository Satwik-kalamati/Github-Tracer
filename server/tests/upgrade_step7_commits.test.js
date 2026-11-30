import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestContext } from "./testHelper.js";
import { Student } from "../src/models/Student.js";
import { Staff } from "../src/models/Staff.js";
import { Repository } from "../src/models/Repository.js";
import { Commit } from "../src/models/Commit.js";

describe("Upgrade Step 7: Git Commits Log Merge Suite", () => {
  let ctx;
  let adminToken;
  let student1Token;
  let student2Token;
  let testAdmin;
  let testStudent1;
  let testStudent2;
  let sampleRepo1;
  let sampleRepo2;
  let commit1;
  let commit2;
  let commit3;

  before(async () => {
    ctx = await createTestContext();

    // 1. Create admin
    testAdmin = await Staff.create({
      username: `admin_commit_${Date.now()}`,
      name: "Faculty Commits Lead",
      email: `lead_${Date.now()}@campus.edu`,
      password: "Password123!",
      role: "admin",
      department: "CSE",
    });
    adminToken = testAdmin.generateAuthToken();

    // 2. Create student 1
    testStudent1 = await Student.create({
      fullName: "Aarav Sharma",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `aarav_${Date.now()}`,
      universityEmail: `aarav_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 88,
      syncStatus: "synced",
    });
    student1Token = testStudent1.generateAuthToken();

    // 3. Create student 2
    testStudent2 = await Student.create({
      fullName: "Neha Verma",
      rollNumber: `24EC${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `neha_${Date.now()}`,
      universityEmail: `neha_${Date.now()}@campus.edu`,
      department: "ECE",
      batch: "2024-2028",
      activityScore: 94,
      syncStatus: "synced",
    });
    student2Token = testStudent2.generateAuthToken();

    // 4. Create repositories
    sampleRepo1 = await Repository.create({
      studentId: testStudent1._id,
      student: testStudent1._id,
      githubRepoId: `repo_c1_${Date.now()}`,
      name: "commit-tracker-core",
      fullName: `${testStudent1.githubUsername}/commit-tracker-core`,
      ownerLogin: testStudent1.githubUsername,
      owner: {
        id: "123456",
        login: testStudent1.githubUsername,
      },
      primaryLanguage: "JavaScript",
      isTracked: true,
      url: `https://github.com/${testStudent1.githubUsername}/commit-tracker-core`,
      htmlUrl: `https://github.com/${testStudent1.githubUsername}/commit-tracker-core`,
      starsCount: 15,
      forksCount: 4,
    });

    sampleRepo2 = await Repository.create({
      studentId: testStudent2._id,
      student: testStudent2._id,
      githubRepoId: `repo_c2_${Date.now()}`,
      name: "analytics-pipeline",
      fullName: `${testStudent2.githubUsername}/analytics-pipeline`,
      ownerLogin: testStudent2.githubUsername,
      owner: {
        id: "789012",
        login: testStudent2.githubUsername,
      },
      primaryLanguage: "TypeScript",
      isTracked: true,
      url: `https://github.com/${testStudent2.githubUsername}/analytics-pipeline`,
      htmlUrl: `https://github.com/${testStudent2.githubUsername}/analytics-pipeline`,
      starsCount: 8,
      forksCount: 2,
    });

    // 5. Create commits
    commit1 = await Commit.create({
      studentId: testStudent1._id,
      repositoryId: sampleRepo1._id,
      repositoryName: sampleRepo1.name,
      sha: "a1b2c3d4e5f678901234567890abcdef12345678",
      message: "feat: add secure token vault and encryption algorithm",
      authorLogin: testStudent1.githubUsername,
      authorName: testStudent1.fullName,
      branch: "main",
      additions: 120,
      deletions: 15,
      committedDate: new Date(Date.now() - 3600000 * 2),
      url: `https://github.com/${sampleRepo1.fullName}/commit/a1b2c3d`,
    });

    commit2 = await Commit.create({
      studentId: testStudent1._id,
      repositoryId: sampleRepo1._id,
      repositoryName: sampleRepo1.name,
      sha: "b2c3d4e5f6a178901234567890abcdef12345679",
      message: "fix: resolve deadlock in commit pagination stream",
      authorLogin: testStudent1.githubUsername,
      authorName: testStudent1.fullName,
      branch: "fix/deadlock",
      additions: 35,
      deletions: 8,
      committedDate: new Date(Date.now() - 3600000 * 5),
      url: `https://github.com/${sampleRepo1.fullName}/commit/b2c3d4e`,
    });

    commit3 = await Commit.create({
      studentId: testStudent2._id,
      repositoryId: sampleRepo2._id,
      repositoryName: sampleRepo2.name,
      sha: "c3d4e5f6a1b278901234567890abcdef12345680",
      message: "chore: configure BullMQ Redis clustering metrics",
      authorLogin: testStudent2.githubUsername,
      authorName: testStudent2.fullName,
      branch: "main",
      additions: 210,
      deletions: 40,
      committedDate: new Date(Date.now() - 3600000 * 8),
      url: `https://github.com/${sampleRepo2.fullName}/commit/c3d4e5f`,
    });
  });

  after(async () => {
    if (commit1) await Commit.deleteMany({ _id: { $in: [commit1._id, commit2._id, commit3._id] } });
    if (sampleRepo1) await Repository.deleteMany({ _id: { $in: [sampleRepo1._id, sampleRepo2._id] } });
    if (testStudent1) await Student.deleteMany({ _id: { $in: [testStudent1._id, testStudent2._id] } });
    if (testAdmin) await Staff.deleteOne({ _id: testAdmin._id });
    if (ctx && ctx.teardown) await ctx.teardown();
  });

  it("1. GET /api/commits should return paginated commits with populated author and repo", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/commits`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.commits));
    assert.ok(body.data.commits.length >= 3);

    const found = body.data.commits.find((c) => c.sha === commit1.sha);
    assert.ok(found, "Found seeded commit1 in results");
    assert.equal(found.message, "feat: add secure token vault and encryption algorithm");
    assert.ok(found.studentId, "Populated studentId");
    assert.equal(found.studentId.fullName, testStudent1.fullName);
    assert.ok(found.repositoryId, "Populated repositoryId");
    assert.equal(found.repositoryId.name, sampleRepo1.name);
  });

  it("2. GET /api/commits?search=... should filter commits by message, SHA, or author", async () => {
    // Search by message keyword
    const resKeyword = await fetch(`${ctx.baseUrl}/api/commits?search=deadlock`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resKeyword.status, 200);
    const bodyKeyword = await resKeyword.json();
    assert.ok(bodyKeyword.data.commits.some((c) => c.sha === commit2.sha));
    assert.ok(!bodyKeyword.data.commits.some((c) => c.sha === commit1.sha));

    // Search by SHA prefix
    const resSha = await fetch(`${ctx.baseUrl}/api/commits?search=c3d4e5f6`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resSha.status, 200);
    const bodySha = await resSha.json();
    assert.ok(bodySha.data.commits.some((c) => c.sha === commit3.sha));
  });

  it("3. GET /api/commits enforces strict student role isolation", async () => {
    // Student 1 should only see their commits (commit1, commit2) and NOT student 2's commit3
    const res = await fetch(`${ctx.baseUrl}/api/commits`, {
      headers: {
        Authorization: `Bearer ${student1Token}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    const shas = body.data.commits.map((c) => c.sha);
    assert.ok(shas.includes(commit1.sha), "Includes student 1's commit1");
    assert.ok(shas.includes(commit2.sha), "Includes student 1's commit2");
    assert.ok(!shas.includes(commit3.sha), "Does NOT include student 2's commit3");
  });

  it("4. GET /api/commits?studentId=... and ?repositoryId=... filters cohort correctly for staff", async () => {
    // Filter by student 2
    const resStudent2 = await fetch(`${ctx.baseUrl}/api/commits?studentId=${testStudent2._id}`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resStudent2.status, 200);
    const bodyStudent2 = await resStudent2.json();
    const shas = bodyStudent2.data.commits.map((c) => c.sha);
    assert.ok(shas.includes(commit3.sha));
    assert.ok(!shas.includes(commit1.sha));

    // Filter by repository 1
    const resRepo1 = await fetch(`${ctx.baseUrl}/api/commits?repositoryId=${sampleRepo1._id}`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resRepo1.status, 200);
    const bodyRepo1 = await resRepo1.json();
    assert.ok(bodyRepo1.data.commits.every((c) => c.repositoryId._id.toString() === sampleRepo1._id.toString()));
  });

  it("5. GET /api/commits/filters returns distinct metadata for filter dropdowns", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/commits/filters`, {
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
    assert.ok(body.data.repositories.some((r) => r.name === sampleRepo1.name));
  });

  it("6. GET /api/commits/:id returns individual commit details", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/commits/${commit1._id}`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.sha, commit1.sha);
    assert.equal(body.data.message, commit1.message);
  });

  it("7. GET /api/export?type=commits streams filtered commits", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/export?type=commits&format=json&search=deadlock`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const text = await res.text();
    const parsed = JSON.parse(text);
    assert.ok(Array.isArray(parsed.data) || Array.isArray(parsed.rows) || Array.isArray(parsed));
    assert.ok(parsed.data.some((c) => c.sha === "b2c3d4e"));
  });
});
