import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestContext } from "./testHelper.js";
import { Student } from "../src/models/Student.js";
import { Staff } from "../src/models/Staff.js";
import { Repository } from "../src/models/Repository.js";
import { Commit } from "../src/models/Commit.js";
import { PullRequest } from "../src/models/PullRequest.js";
import { Issue } from "../src/models/Issue.js";
import { Contribution } from "../src/models/Contribution.js";

describe("Upgrade Step 10: Contributors & Cohort Rankings Suite", () => {
  let ctx;
  let adminToken;
  let student1Token;
  let student2Token;
  let testAdmin;
  let testStudent1;
  let testStudent2;
  let testStudent3;
  let sampleRepo;

  before(async () => {
    ctx = await createTestContext();

    // 1. Create admin
    testAdmin = await Staff.create({
      username: `admin_rank_${Date.now()}`,
      name: "Faculty Rankings Lead",
      email: `ranklead_${Date.now()}@campus.edu`,
      password: "Password123!",
      role: "admin",
      department: "CSE",
    });
    adminToken = testAdmin.generateAuthToken();

    // 2. Create student 1 (Gold Contributor)
    testStudent1 = await Student.create({
      fullName: "Ananya Iyer",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `ananya_gold_${Date.now()}`,
      universityEmail: `ananya_gold_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 98,
      syncStatus: "synced",
    });
    student1Token = testStudent1.generateAuthToken();

    // 3. Create student 2 (Silver Contributor)
    testStudent2 = await Student.create({
      fullName: "Dev Patel",
      rollNumber: `24EC${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `dev_silver_${Date.now()}`,
      universityEmail: `dev_silver_${Date.now()}@campus.edu`,
      department: "ECE",
      batch: "2024-2028",
      activityScore: 88,
      syncStatus: "synced",
    });
    student2Token = testStudent2.generateAuthToken();

    // 4. Create student 3 (Bronze Contributor)
    testStudent3 = await Student.create({
      fullName: "Rahul Verma",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `rahul_bronze_${Date.now()}`,
      universityEmail: `rahul_bronze_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 78,
      syncStatus: "synced",
    });

    // 5. Create sample repository
    sampleRepo = await Repository.create({
      githubRepoId: `gh_repo_${Date.now()}`,
      name: "smart-campus-os",
      fullName: `${testStudent1.githubUsername}/smart-campus-os`,
      owner: { id: "888123", login: testStudent1.githubUsername },
      studentId: testStudent1._id,
      htmlUrl: `https://github.com/${testStudent1.githubUsername}/smart-campus-os`,
      isPrivate: false,
      isFork: false,
      stars: 42,
      forks: 7,
      openIssues: 3,
      primaryLanguage: "TypeScript",
      defaultBranch: "main",
      trackingStatus: "active",
      syncStatus: "completed",
    });

    // 6. Seed commits for Student 1
    await Commit.create({
      sha: `sha_c1_${Date.now()}`,
      repositoryId: sampleRepo._id,
      studentId: testStudent1._id,
      authorLogin: testStudent1.githubUsername,
      message: "feat: core autonomous agent runtime",
      additions: 450,
      deletions: 50,
      url: `https://github.com/${sampleRepo.fullName}/commit/sha_c1_${Date.now()}`,
      committedDate: new Date(),
    });

    // 7. Seed PR for Student 1 (merged)
    await PullRequest.create({
      githubId: `pr_gh_${Date.now()}_1`,
      number: 101,
      title: "feat: high throughput pipeline",
      student: testStudent1._id,
      repository: sampleRepo._id,
      authorLogin: testStudent1.githubUsername,
      state: "closed",
      status: "merged",
      merged: true,
      createdAt: new Date(),
      mergedAt: new Date(),
      url: `https://github.com/${sampleRepo.fullName}/pull/101`,
    });

    // 8. Seed Issue for Student 2
    await Issue.create({
      githubId: `iss_gh_${Date.now()}_1`,
      number: 201,
      title: "fix: memory leak in sensor buffer",
      student: testStudent2._id,
      repository: sampleRepo._id,
      authorLogin: testStudent2.githubUsername,
      state: "closed",
      createdAt: new Date(),
      closedAt: new Date(),
      url: `https://github.com/${sampleRepo.fullName}/issues/201`,
    });

    // 9. Seed Contribution record for streak
    await Contribution.create({
      studentId: testStudent1._id,
      date: new Date(),
      dateString: new Date().toISOString().split("T")[0],
      commitCount: 5,
      pullRequestCount: 1,
      totalContributions: 6,
      linesAdded: 450,
      linesDeleted: 50,
    });
  });

  after(async () => {
    if (ctx) await ctx.teardown();
  });

  it("1. GET /api/contributors returns multi-metric comparison matrix with KPIs", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/contributors`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.contributors));
    assert.ok(body.data.kpis);
    assert.ok(body.data.kpis.totalContributors >= 3);
    assert.ok(body.data.pagination);

    // Verify student 1 multi-metric attributes
    const s1 = body.data.contributors.find(
      (c) => c._id.toString() === testStudent1._id.toString()
    );
    assert.ok(s1, "Student 1 should be present in contributors list");
    assert.ok(s1.commits >= 1, "Student 1 should have at least 1 commit");
    assert.ok(s1.prsMerged >= 1, "Student 1 should have merged PR");
    assert.ok(s1.additions >= 400, "Student 1 should have code additions");
  });

  it("2. GET /api/contributors/filters returns available departments and repos", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/contributors/filters`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.data.departments));
    assert.ok(body.data.departments.includes("CSE"));
    assert.ok(Array.isArray(body.data.repositories));
  });

  it("3. GET /api/contributors filters by search query and department", async () => {
    // Search filter
    const resSearch = await fetch(
      `${ctx.baseUrl}/api/contributors?search=${encodeURIComponent(testStudent1.fullName)}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(resSearch.status, 200);
    const bodySearch = await resSearch.json();
    assert.ok(
      bodySearch.data.contributors.some(
        (c) => c._id.toString() === testStudent1._id.toString()
      )
    );

    // Department filter
    const resDept = await fetch(`${ctx.baseUrl}/api/contributors?department=ECE`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(resDept.status, 200);
    const bodyDept = await resDept.json();
    assert.ok(
      bodyDept.data.contributors.every((c) => c.department === "ECE"),
      "All returned contributors must belong to ECE"
    );
  });

  it("4. GET /api/contributors/:id returns single contributor profile deep-dive", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/contributors/${testStudent1._id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.student);
    assert.equal(body.data.student._id.toString(), testStudent1._id.toString());
    assert.ok(Array.isArray(body.data.recentCommits));
  });

  it("5. GET /api/rankings returns top 3 podium and weighted cohort rankings", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/rankings`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.podium));
    assert.ok(body.data.podium.length >= 3, "Podium should have top 3 students");

    // Gold champion
    const gold = body.data.podium[0];
    assert.equal(gold.podiumRank, 1);
    assert.equal(gold.podiumBadge, "GOLD");
    assert.ok(gold.activityScore > 0);

    // Rankings table
    assert.ok(Array.isArray(body.data.rankings));
    assert.equal(body.data.rankings[0].rank, 1);
    assert.ok(body.data.rankings[0].tier);
    assert.ok(body.data.scoringWeights);
  });

  it("6. GET /api/rankings/formula returns active scoring formula rubric", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/rankings/formula`, {
      headers: { Authorization: `Bearer ${student1Token}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.weights);
    assert.ok(body.data.formula.includes("Commits"));
    assert.ok(Array.isArray(body.data.components));
    assert.ok(body.data.components.length >= 6);
  });

  it("7. GET /api/rankings supports timeRange filtering (weekly, monthly, semester)", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/rankings?timeRange=weekly`, {
      headers: { Authorization: `Bearer ${student1Token}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.filters.timeRange, "weekly");
    assert.ok(Array.isArray(body.data.rankings));
  });

  it("8. GET /api/export?type=contributors exports multi-metric dataset in JSON format", async () => {
    const res = await fetch(
      `${ctx.baseUrl}/api/export?type=contributors&format=json`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(res.status, 200);
    const text = await res.text();
    const parsed = JSON.parse(text);
    assert.equal(parsed.title, "Cohort Contributors Multi-Metric Matrix");
    assert.ok(Array.isArray(parsed.data));
    assert.ok(parsed.data.length >= 3);
  });

  it("9. GET /api/export?type=rankings exports student cohort rankings dataset in JSON format", async () => {
    const res = await fetch(
      `${ctx.baseUrl}/api/export?type=rankings&format=json`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(res.status, 200);
    const text = await res.text();
    const parsed = JSON.parse(text);
    assert.equal(parsed.title, "Student Cohort Rankings");
    assert.ok(Array.isArray(parsed.data));
    assert.ok(parsed.data.length >= 3);
    assert.equal(parsed.data[0].rank, 1);
  });
});
