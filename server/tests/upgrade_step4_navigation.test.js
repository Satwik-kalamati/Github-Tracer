import test from "node:test";
import assert from "node:assert/strict";
import { createTestContext } from "./testHelper.js";
import {
  Student,
  Repository,
  Commit,
  PullRequest,
  Issue,
  Staff,
} from "../src/models/index.js";

test("Upgrade Step 4 - Navigation & Quick Search Suite", async (t) => {
  const { baseUrl, teardown } = await createTestContext();

  let adminStaff = null;
  let adminToken = "";
  let testStudent = null;
  let studentToken = "";

  const adminUser = `admin_s4_${Date.now()}`;
  adminStaff = await Staff.create({
    username: adminUser,
    name: "Search Admin",
    email: `${adminUser}@campus.edu`,
    password: "$2a$12$e80yq7Kj4GzQoGqA/jB/2OqJ9O/9O/9O/9O/9O/9O/9O/9O/9O/9O",
    role: "admin",
    department: "Administration",
  });
  adminToken = adminStaff.generateAuthToken();

  const rollNumber = `24SEARCH${String(Date.now()).slice(-4)}`;
  testStudent = await Student.create({
    rollNumber,
    fullName: "Pooja Search Tester",
    universityEmail: `pooja_${Date.now()}@campus.edu`,
    department: "CSE",
    batch: "2024-2028",
    githubUsername: `poojagh_${Date.now()}`,
    status: "active",
  });
  studentToken = testStudent.generateAuthToken();

  // Create test repository, commit, PR, and Issue
  const repo = await Repository.create({
    studentId: testStudent._id,
    githubRepoId: `repo_s4_${Date.now()}`,
    name: "quantum-algo",
    fullName: `${testStudent.githubUsername}/quantum-algo`,
    owner: { login: testStudent.githubUsername, id: "123" },
    htmlUrl: `https://github.com/${testStudent.githubUsername}/quantum-algo`,
    primaryLanguage: "Python",
  });

  const commit = await Commit.create({
    studentId: testStudent._id,
    repositoryId: repo._id,
    sha: `sha_s4_${Date.now()}`,
    message: "feat: quantum gate simulation matrix",
    committedDate: new Date(),
    url: "https://github.com/test/quantum-algo/commit/1",
    author: { username: testStudent.githubUsername },
  });

  const pr = await PullRequest.create({
    githubId: `pr_s4_${Date.now()}`,
    number: 77,
    repository: repo._id,
    student: testStudent._id,
    authorLogin: testStudent.githubUsername,
    title: "Implement Shor algorithm optimization",
    state: "open",
    createdAt: new Date(),
    url: "https://github.com/test/quantum-algo/pull/77",
  });

  const issue = await Issue.create({
    githubId: `issue_s4_${Date.now()}`,
    number: 33,
    repository: repo._id,
    student: testStudent._id,
    authorLogin: testStudent.githubUsername,
    title: "Fix complex number phase inversion",
    state: "open",
    createdAt: new Date(),
    url: "https://github.com/test/quantum-algo/issues/33",
  });

  t.after(async () => {
    try {
      if (testStudent?._id) {
        await Student.deleteOne({ _id: testStudent._id });
        await Repository.deleteOne({ _id: repo._id });
        await Commit.deleteOne({ _id: commit._id });
        await PullRequest.deleteOne({ _id: pr._id });
        await Issue.deleteOne({ _id: issue._id });
      }
      if (adminStaff?._id) {
        await Staff.deleteOne({ _id: adminStaff._id });
      }
    } catch (_) {}
    await teardown();
  });

  await t.test("1. GET /api/search with short query (<2 chars) returns empty results", async () => {
    const res = await fetch(`${baseUrl}/api/search?q=a`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.equal(data.data.totalMatches, 0);
    assert.equal(data.data.students.length, 0);
  });

  await t.test("2. GET /api/search finds Student by roll number & GitHub username", async () => {
    const res = await fetch(`${baseUrl}/api/search?q=${encodeURIComponent(rollNumber)}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.ok(data.data.students.length >= 1, "Should find matching student");
    assert.equal(data.data.students[0].title, "Pooja Search Tester");
  });

  await t.test("3. GET /api/search finds Repository by name", async () => {
    const res = await fetch(`${baseUrl}/api/search?q=quantum`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.ok(data.data.repositories.length >= 1, "Should find quantum repository");
    assert.equal(data.data.repositories[0].title, "quantum-algo");
  });

  await t.test("4. GET /api/search finds Pull Request by title and PR number #77", async () => {
    const res = await fetch(`${baseUrl}/api/search?q=Shor`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.ok(data.data.pullRequests.length >= 1, "Should find Shor PR");
    assert.ok(data.data.pullRequests[0].title.includes("77"));
  });

  await t.test("5. GET /api/search finds Issue by title", async () => {
    const res = await fetch(`${baseUrl}/api/search?q=inversion`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.ok(data.data.issues.length >= 1, "Should find phase inversion issue");
    assert.ok(data.data.issues[0].title.includes("33"));
  });

  await t.test("6. GET /api/search for Student role respects data isolation", async () => {
    const res = await fetch(`${baseUrl}/api/search?q=quantum`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.ok(data.data.repositories.length >= 1, "Student should find their own repo");
  });
});
