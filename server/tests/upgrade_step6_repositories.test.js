import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestContext } from "./testHelper.js";
import { Student } from "../src/models/Student.js";
import { Staff } from "../src/models/Staff.js";
import { Repository } from "../src/models/Repository.js";
import { Commit } from "../src/models/Commit.js";
import { PullRequest } from "../src/models/PullRequest.js";
import { Issue } from "../src/models/Issue.js";

describe("Upgrade Step 6: Tracked Repositories Merge Suite", () => {
  let ctx;
  let adminToken;
  let studentToken;
  let testAdmin;
  let testStudent;
  let sampleRepo;

  before(async () => {
    ctx = await createTestContext();

    // 1. Create admin staff
    testAdmin = await Staff.create({
      username: `admin_repo_${Date.now()}`,
      name: "Coordinator Professor",
      email: `coordinator_${Date.now()}@campus.edu`,
      password: "Password123!",
      role: "admin",
      department: "CSE",
    });
    adminToken = testAdmin.generateAuthToken();

    // 2. Create student
    testStudent = await Student.create({
      fullName: "Karan Patel",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `karan_${Date.now()}`,
      universityEmail: `karan_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 92,
      syncStatus: "synced",
    });
    studentToken = testStudent.generateAuthToken();

    // 3. Seed repository
    sampleRepo = await Repository.create({
      studentId: testStudent._id,
      student: testStudent._id,
      githubRepoId: `repo_track_${Date.now()}`,
      name: "autonomous-rover-os",
      fullName: `${testStudent.githubUsername}/autonomous-rover-os`,
      owner: { login: testStudent.githubUsername, id: "54321" },
      htmlUrl: `https://github.com/${testStudent.githubUsername}/autonomous-rover-os`,
      primaryLanguage: "C++",
      stars: 48,
      forks: 14,
      openIssues: 3,
      commitCount: 42,
      prCount: 7,
      contributorCount: 4,
      isTracking: true,
      isTracked: true,
      courseRef: "CS402 - Robotics & Embedded Systems",
      lastSyncedAt: new Date(),
    });

    // 4. Seed associated commits
    await Commit.create({
      studentId: testStudent._id,
      repositoryId: sampleRepo._id,
      repositoryName: sampleRepo.fullName,
      sha: `sha_sample_${Date.now()}`,
      message: "feat: add lidar point cloud filter",
      authorLogin: testStudent.githubUsername,
      branch: "main",
      additions: 120,
      deletions: 15,
      committedDate: new Date(),
      url: `https://github.com/${testStudent.githubUsername}/autonomous-rover-os/commit/sha1`,
    });

    // 5. Seed associated PR
    await PullRequest.create({
      student: testStudent._id,
      repository: sampleRepo._id,
      number: 101,
      title: "Integrate ROS2 navigation stack",
      authorLogin: testStudent.githubUsername,
      state: "closed",
      status: "merged",
      isMerged: true,
      mergedAt: new Date(),
      createdAt: new Date(),
      githubId: `pr_sample_${Date.now()}`,
      url: `https://github.com/${testStudent.githubUsername}/autonomous-rover-os/pull/101`,
      htmlUrl: `https://github.com/${testStudent.githubUsername}/autonomous-rover-os/pull/101`,
    });

    // 6. Seed associated Issue
    await Issue.create({
      student: testStudent._id,
      repository: sampleRepo._id,
      number: 55,
      title: "IMU drift during sharp turns",
      authorLogin: testStudent.githubUsername,
      state: "open",
      commentsCount: 4,
      createdAt: new Date(),
      githubId: `iss_sample_${Date.now()}`,
      url: `https://github.com/${testStudent.githubUsername}/autonomous-rover-os/issues/55`,
      htmlUrl: `https://github.com/${testStudent.githubUsername}/autonomous-rover-os/issues/55`,
    });
  });

  after(async () => {
    if (ctx && ctx.teardown) await ctx.teardown();
  });

  it("1. GET /api/repositories lists repositories with metadata and search filters", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/repositories?search=autonomous-rover`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.items));
    assert.ok(body.data.items.length >= 1);

    const found = body.data.items.find((r) => r.name === "autonomous-rover-os");
    assert.ok(found, "Repository should be returned in items list");
    assert.equal(found.primaryLanguage, "C++");
    assert.equal(found.stars, 48);
    assert.equal(found.forks, 14);
    assert.equal(found.isTracking, true);
    assert.equal(found.isTracked, true);
  });

  it("2. GET /api/repositories/:id/details returns complete dossier with contributors and timeline", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/repositories/${sampleRepo._id}/details`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    const data = body.data;

    assert.ok(data.repository);
    assert.equal(data.repository.name, "autonomous-rover-os");

    // Check contributors aggregate
    assert.ok(Array.isArray(data.contributors));
    assert.ok(data.contributors.length >= 1);
    assert.equal(data.contributors[0].authorLogin, testStudent.githubUsername);

    // Check commits timeline
    assert.ok(Array.isArray(data.commits));
    assert.ok(data.commits.length >= 1);
    assert.equal(data.commits[0].message, "feat: add lidar point cloud filter");

    // Check PRs and Issues
    assert.ok(Array.isArray(data.pullRequests));
    assert.ok(data.pullRequests.length >= 1);
    assert.ok(Array.isArray(data.issues));
    assert.ok(data.issues.length >= 1);
  });

  it("3. POST /api/repositories/:id/untrack toggles tracking off", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/repositories/${sampleRepo._id}/untrack`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.isTracking, false);
    assert.equal(body.data.isTracked, false);

    // Re-verify from DB
    const updated = await Repository.findById(sampleRepo._id);
    assert.equal(updated.isTracking, false);
  });

  it("4. POST /api/repositories/:id/sync triggers repository re-sync", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/repositories/${sampleRepo._id}/sync`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.message.includes("Sync job queued"));
  });

  it("5. GET /api/export with type=repositories returns exported repository roster", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/export?type=repositories&format=json`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.title, "Tracked GitHub Repositories");
    assert.ok(body.totalRows >= 1);
    assert.ok(body.data.some((r) => r.name === "autonomous-rover-os"));
  });
});
