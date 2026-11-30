import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestContext } from "./testHelper.js";
import { Student } from "../src/models/Student.js";
import { Staff } from "../src/models/Staff.js";
import { Repository } from "../src/models/Repository.js";
import { Issue } from "../src/models/Issue.js";

describe("Upgrade Step 9: Issue Tracking & Bug Reports Suite", () => {
  let ctx;
  let adminToken;
  let student1Token;
  let student2Token;
  let testAdmin;
  let testStudent1;
  let testStudent2;
  let sampleRepo;
  let issueOpen;
  let issueClosed;

  before(async () => {
    ctx = await createTestContext();

    // 1. Create admin
    testAdmin = await Staff.create({
      username: `admin_iss_${Date.now()}`,
      name: "Faculty Issue Lead",
      email: `isslead_${Date.now()}@campus.edu`,
      password: "Password123!",
      role: "admin",
      department: "CSE",
    });
    adminToken = testAdmin.generateAuthToken();

    // 2. Create student 1
    testStudent1 = await Student.create({
      fullName: "Priya Nair",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `priya_iss_${Date.now()}`,
      universityEmail: `priya_iss_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 92,
      syncStatus: "synced",
    });
    student1Token = testStudent1.generateAuthToken();

    // 3. Create student 2
    testStudent2 = await Student.create({
      fullName: "Rohan Varma",
      rollNumber: `24CS${Math.floor(1000 + Math.random() * 9000)}`,
      githubUsername: `rohan_iss_${Date.now()}`,
      universityEmail: `rohan_iss_${Date.now()}@campus.edu`,
      department: "CSE",
      batch: "2024-2028",
      activityScore: 86,
      syncStatus: "synced",
    });
    student2Token = testStudent2.generateAuthToken();

    // 4. Create repository
    sampleRepo = await Repository.create({
      studentId: testStudent1._id,
      student: testStudent1._id,
      githubRepoId: `repo_iss_${Date.now()}`,
      name: "campus-issue-tracker",
      fullName: `${testStudent1.githubUsername}/campus-issue-tracker`,
      ownerLogin: testStudent1.githubUsername,
      owner: {
        id: "345678",
        login: testStudent1.githubUsername,
      },
      primaryLanguage: "JavaScript",
      isTracked: true,
      url: `https://github.com/${testStudent1.githubUsername}/campus-issue-tracker`,
      htmlUrl: `https://github.com/${testStudent1.githubUsername}/campus-issue-tracker`,
      starsCount: 18,
      forksCount: 3,
    });

    // 5. Create Issue 1: Open Issue with bug label (Student 1)
    issueOpen = await Issue.create({
      githubId: `iss_gh_${Date.now()}_1`,
      number: 401,
      repository: sampleRepo._id,
      student: testStudent1._id,
      authorLogin: testStudent1.githubUsername,
      title: "Buffer overflow on WebSocket client heartbeat reconnect",
      body: "Investigate socket pool buffer allocations under rapid disconnects.",
      state: "open",
      labels: ["bug", "network", "critical"],
      commentsCount: 5,
      createdAt: new Date(Date.now() - 3600000 * 24),
      url: `https://github.com/${sampleRepo.fullName}/issues/401`,
    });

    // 6. Create Issue 2: Closed Issue with security label (Student 2)
    issueClosed = await Issue.create({
      githubId: `iss_gh_${Date.now()}_2`,
      number: 402,
      repository: sampleRepo._id,
      student: testStudent2._id,
      authorLogin: testStudent2.githubUsername,
      title: "Audit JWT cookie SameSite strict flag in staging",
      body: "Confirmed SameSite=Strict and Secure flags are set on production sessions.",
      state: "closed",
      labels: ["security", "audit"],
      commentsCount: 3,
      createdAt: new Date(Date.now() - 3600000 * 72),
      closedAt: new Date(Date.now() - 3600000 * 12),
      url: `https://github.com/${sampleRepo.fullName}/issues/402`,
    });
  });

  after(async () => {
    if (issueOpen) await Issue.deleteMany({ _id: { $in: [issueOpen._id, issueClosed._id] } });
    if (sampleRepo) await Repository.deleteOne({ _id: sampleRepo._id });
    if (testStudent1) await Student.deleteMany({ _id: { $in: [testStudent1._id, testStudent2._id] } });
    if (testAdmin) await Staff.deleteOne({ _id: testAdmin._id });
    if (ctx && ctx.teardown) await ctx.teardown();
  });

  it("1. GET /api/issues returns paginated issues with populated author and repo", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/issues?limit=100`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.issues));
    assert.ok(body.data.issues.length >= 2);

    const found = body.data.issues.find((i) => i._id.toString() === issueOpen._id.toString());
    assert.ok(found, "Found seeded issueOpen in results");
    assert.equal(found.title, "Buffer overflow on WebSocket client heartbeat reconnect");
    assert.equal(found.student.fullName, testStudent1.fullName);
    assert.equal(found.repository.name, sampleRepo.name);
    assert.ok(found.labels.includes("bug"));
  });

  it("2. GET /api/issues returns KPI counts (total, open, closed)", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/issues?limit=100`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.data.kpis, "Includes kpis object");
    assert.ok(body.data.kpis.total >= 2);
    assert.ok(body.data.kpis.open >= 1);
    assert.ok(body.data.kpis.closed >= 1);
  });

  it("3. GET /api/issues?state=... filters by state correctly", async () => {
    // Open issues
    const resOpen = await fetch(`${ctx.baseUrl}/api/issues?state=open&limit=100`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resOpen.status, 200);
    const bodyOpen = await resOpen.json();
    assert.ok(bodyOpen.data.issues.some((i) => i._id.toString() === issueOpen._id.toString()));
    assert.ok(!bodyOpen.data.issues.some((i) => i._id.toString() === issueClosed._id.toString()));

    // Closed issues
    const resClosed = await fetch(`${ctx.baseUrl}/api/issues?state=closed&limit=100`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resClosed.status, 200);
    const bodyClosed = await resClosed.json();
    assert.ok(bodyClosed.data.issues.some((i) => i._id.toString() === issueClosed._id.toString()));
    assert.ok(!bodyClosed.data.issues.some((i) => i._id.toString() === issueOpen._id.toString()));
  });

  it("4. GET /api/issues?search=... searches by title, author, or issue number", async () => {
    // Search by title keyword
    const resKeyword = await fetch(`${ctx.baseUrl}/api/issues?search=heartbeat`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resKeyword.status, 200);
    const bodyKeyword = await resKeyword.json();
    assert.ok(bodyKeyword.data.issues.some((i) => i._id.toString() === issueOpen._id.toString()));

    // Search by issue number
    const resNum = await fetch(`${ctx.baseUrl}/api/issues?search=402`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resNum.status, 200);
    const bodyNum = await resNum.json();
    assert.ok(bodyNum.data.issues.some((i) => i._id.toString() === issueClosed._id.toString()));
  });

  it("5. GET /api/issues?label=... filters by specific label", async () => {
    const resLabel = await fetch(`${ctx.baseUrl}/api/issues?label=security`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });
    assert.equal(resLabel.status, 200);
    const bodyLabel = await resLabel.json();
    assert.ok(bodyLabel.data.issues.some((i) => i._id.toString() === issueClosed._id.toString()));
    assert.ok(!bodyLabel.data.issues.some((i) => i._id.toString() === issueOpen._id.toString()));
  });

  it("6. GET /api/issues enforces student data isolation", async () => {
    // Student 1 should only see their issue (issueOpen) and NOT student 2's issueClosed
    const res = await fetch(`${ctx.baseUrl}/api/issues?limit=100`, {
      headers: {
        Authorization: `Bearer ${student1Token}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    const ids = body.data.issues.map((i) => i._id.toString());
    assert.ok(ids.includes(issueOpen._id.toString()), "Includes student 1's issue");
    assert.ok(!ids.includes(issueClosed._id.toString()), "Does NOT include student 2's issue");
  });

  it("7. GET /api/issues/filters returns distinct metadata (students, repos, labels)", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/issues/filters`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.data.students));
    assert.ok(Array.isArray(body.data.repositories));
    assert.ok(Array.isArray(body.data.labels));
    assert.ok(body.data.labels.includes("bug"));
    assert.ok(body.data.labels.includes("security"));
  });

  it("8. GET /api/issues/:id returns single issue details", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/issues/${issueOpen._id}`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.number, 401);
    assert.equal(body.data.commentsCount, 5);
  });

  it("9. GET /api/export?type=issues exports issues dataset", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/export?type=issues&format=json&search=heartbeat`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        Accept: "application/json",
      },
    });

    assert.equal(res.status, 200);
    const text = await res.text();
    const parsed = JSON.parse(text);
    assert.ok(Array.isArray(parsed.data));
    assert.ok(parsed.data.some((i) => i.number === "#401"));
  });
});
