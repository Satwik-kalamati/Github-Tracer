import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { createTestContext } from "./testHelper.js";
import { Staff } from "../src/models/Staff.js";
import { Student } from "../src/models/Student.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { Repository } from "../src/models/Repository.js";
import { Commit } from "../src/models/Commit.js";
import { Contribution } from "../src/models/Contribution.js";
import { syncStudentGitHub, calculateStreaks } from "../src/modules/github/github.sync.js";

test("Step 3: GitHub Sync Engine, Polling & Student Management Suite", async (t) => {
  const { baseUrl, teardown } = await createTestContext();

  let adminCookie = "";
  let facultyCookie = "";
  let studentCookie = "";
  let createdStudentId = "";

  const uniqueSuffix = (Math.floor(Math.random() * 800) + 100).toString();
  const testRollNumber = `24CS${uniqueSuffix}`;
  const testEmail = `student${uniqueSuffix}@campus.edu`;
  const testGithubUsername = `testuser_${uniqueSuffix}`;

  t.before(async () => {
    // 1. Admin login
    let admin = await Staff.findOne({ username: "campus_admin" });
    if (!admin) {
      const hashed = await bcrypt.hash("CampusAdmin#2026!Secured", 12);
      admin = await Staff.create({
        username: "campus_admin",
        name: "Campus Administrator",
        email: "campus_admin@campus.edu",
        password: hashed,
        role: "admin",
      });
    }

    const adminLoginRes = await fetch(`${baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "campus_admin",
        password: "CampusAdmin#2026!Secured",
      }),
    });
    adminCookie = adminLoginRes.headers
      .get("set-cookie")
      .split(",")
      .map((c) => c.split(";")[0].trim())
      .join("; ");

    // 2. Faculty login
    let faculty = await Staff.findOne({ username: "faculty_step3_test" });
    if (!faculty) {
      const hashed = await bcrypt.hash("FacultyPassword#2026", 12);
      faculty = await Staff.create({
        username: "faculty_step3_test",
        name: "Prof. Alan Turing",
        email: "turing@campus.edu",
        password: hashed,
        role: "faculty",
        department: "CSE",
      });
    }

    const facultyLoginRes = await fetch(`${baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "faculty_step3_test",
        password: "FacultyPassword#2026",
      }),
    });
    facultyCookie = facultyLoginRes.headers
      .get("set-cookie")
      .split(",")
      .map((c) => c.split(";")[0].trim())
      .join("; ");

    // 3. Create a test student directly for Step 3 operations
    const createdStudent = await Student.create({
      rollNumber: testRollNumber,
      fullName: `Ada Lovelace ${uniqueSuffix}`,
      name: `Ada Lovelace ${uniqueSuffix}`,
      universityEmail: testEmail,
      email: testEmail,
      department: "CSE",
      batch: "2024-2028",
      githubUsername: testGithubUsername,
      githubId: `gh_${uniqueSuffix}`,
      avatarUrl: "https://avatars.githubusercontent.com/u/12345?v=4",
      bio: "First computer programmer",
      publicRepoCount: 5,
      trackAllPublicRepos: true,
      status: "active",
      isActive: true,
      role: "student",
      registeredBy: admin._id,
      syncStatus: "pending",
    });

    createdStudentId = createdStudent._id.toString();
    const token = createdStudent.generateAuthToken();
    studentCookie = `token=${token}; campus_token=${token}`;
  });

  t.after(async () => {
    if (createdStudentId) {
      await Student.findByIdAndDelete(createdStudentId);
      await Commit.deleteMany({ studentId: createdStudentId });
      await Contribution.deleteMany({ studentId: createdStudentId });
      await Repository.deleteMany({ studentId: createdStudentId });
    }
    await teardown();
  });

  await t.test("1. calculateStreaks helper accurately determines streak metrics", () => {
    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const dayBefore = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

    const days = [
      { date: dayBefore, count: 2 },
      { date: yesterday, count: 5 },
      { date: today, count: 3 },
    ];

    const metrics = calculateStreaks(days);
    assert.equal(metrics.contributionDays, 3);
    assert.equal(metrics.currentStreak, 3);
    assert.equal(metrics.longestStreak, 3);
  });

  await t.test("2. GET /api/admin/students supports pagination, search, and filters", async () => {
    const res = await fetch(
      `${baseUrl}/api/admin/students?search=${encodeURIComponent(testRollNumber)}&department=CSE&batch=2024-2028`,
      {
        headers: { Cookie: adminCookie },
      }
    );

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.students));
    assert.ok(body.data.students.length >= 1);
    assert.equal(body.data.students[0].rollNumber, testRollNumber);
  });

  await t.test("3. Faculty can read students directory and individual student", async () => {
    // 3a. Faculty listing
    const listRes = await fetch(`${baseUrl}/api/admin/students?search=${encodeURIComponent(testRollNumber)}`, {
      headers: { Cookie: facultyCookie },
    });
    assert.equal(listRes.status, 200);

    // 3b. Faculty get student by ID
    const detailRes = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}`, {
      headers: { Cookie: facultyCookie },
    });
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.data.rollNumber, testRollNumber);
  });

  await t.test("4. Faculty is strictly BLOCKED (403) from mutating student records", async () => {
    // 4a. Faculty PATCH edit
    const editRes = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: facultyCookie },
      body: JSON.stringify({ fullName: "Hacker Attempt" }),
    });
    assert.equal(editRes.status, 403);

    // 4b. Faculty PATCH status
    const statusRes = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: facultyCookie },
      body: JSON.stringify({ status: "inactive" }),
    });
    assert.equal(statusRes.status, 403);

    // 4c. Faculty DELETE
    const deleteRes = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}`, {
      method: "DELETE",
      headers: { Cookie: facultyCookie },
    });
    assert.equal(deleteRes.status, 403);

    // 4d. Faculty POST sync
    const syncRes = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}/sync`, {
      method: "POST",
      headers: { Cookie: facultyCookie },
    });
    assert.equal(syncRes.status, 403);
  });

  await t.test("5. Admin can PATCH edit student details with audit logging", async () => {
    const newName = `Ada Lovelace Updated ${uniqueSuffix}`;
    const res = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ fullName: newName, department: "AIDS" }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.fullName, newName);
    assert.equal(body.data.department, "AIDS");

    // Verify AuditLog
    const audit = await AuditLog.findOne({
      targetId: createdStudentId,
      action: "STUDENT_UPDATED",
    });
    assert.ok(audit, "STUDENT_UPDATED AuditLog must be created");
  });

  await t.test("6. Admin can PATCH student status (activate/deactivate) with audit logging", async () => {
    const res = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ status: "inactive" }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.status, "inactive");
    assert.equal(body.data.isActive, false);

    // Re-activate
    const reactivateRes = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ status: "active" }),
    });
    assert.equal(reactivateRes.status, 200);
    const reactivateBody = await reactivateRes.json();
    assert.equal(reactivateBody.data.status, "active");
    assert.equal(reactivateBody.data.isActive, true);

    const audit = await AuditLog.findOne({
      targetId: createdStudentId,
      action: "STUDENT_STATUS_UPDATE",
    });
    assert.ok(audit, "STUDENT_STATUS_UPDATE AuditLog must be created");
  });

  await t.test("7. Admin can trigger re-sync and 5-minute cooldown is enforced", async () => {
    // 7a. Trigger sync
    const res1 = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}/sync`, {
      method: "POST",
      headers: { Cookie: adminCookie },
    });
    assert.equal(res1.status, 200);
    const body1 = await res1.json();
    assert.equal(body1.data.syncStatus, "in_progress");

    // 7b. Immediate second trigger -> must fail with 429 Cooldown
    const res2 = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}/sync`, {
      method: "POST",
      headers: { Cookie: adminCookie },
    });
    assert.equal(res2.status, 429);
    const body2 = await res2.json();
    assert.ok(body2.message.includes("cooldown"), "Message must mention cooldown");
  });

  await t.test("8. GET /api/github/sync-status/:studentId returns telemetry", async () => {
    const res = await fetch(`${baseUrl}/api/github/sync-status/${createdStudentId}`, {
      headers: { Cookie: adminCookie },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.studentId, createdStudentId);
    assert.ok(body.data.status !== undefined);
  });

  await t.test("9. End-to-end syncStudentGitHub pipeline updates telemetry, streaks & score", async () => {
    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0];

    const mockProfile = {
      githubId: "87654321",
      avatarUrl: "https://avatars.githubusercontent.com/u/87654321?v=4",
      bio: "Computing visionary",
      totalPublicRepos: 3,
    };

    const mockContributions = {
      totalContributions: 42,
      days: [
        { date: yesterday, count: 4 },
        { date: today, count: 8 },
      ],
    };

    const mockRepositories = [
      {
        id: 101,
        name: "analytical-engine",
        full_name: `${testGithubUsername}/analytical-engine`,
        language: "Python",
        description: "Mechanical general-purpose computer simulation",
        private: false,
        stargazers_count: 10,
        forks_count: 2,
        default_branch: "main",
      },
    ];

    const mockLanguages = {
      "analytical-engine": {
        Python: 85000,
        JavaScript: 15000,
      },
    };

    const mockCommits = {
      "analytical-engine": [
        {
          sha: "sha_ada_001",
          commit: {
            message: "Initial design of Bernoulli number calculation",
            author: { name: "Ada", email: testEmail, date: new Date().toISOString() },
          },
        },
      ],
    };

    const mockPullsAndIssues = {
      totalPRs: 2,
      totalIssues: 1,
    };

    // Run the full pipeline
    const syncResult = await syncStudentGitHub(createdStudentId, {
      mockProfile,
      mockContributions,
      mockRepositories,
      mockLanguages,
      mockCommits,
      mockPullsAndIssues,
    });

    assert.equal(syncResult.success, true);
    assert.equal(syncResult.repositoriesCount, 1);
    assert.equal(syncResult.commitsCount, 1);
    assert.equal(syncResult.currentStreak, 2);
    assert.ok(syncResult.activityScore > 0);

    // Verify student document in DB
    const updatedStudent = await Student.findById(createdStudentId);
    assert.equal(updatedStudent.syncStatus, "synced");
    assert.equal(updatedStudent.currentStreak, 2);
    assert.equal(updatedStudent.longestStreak, 2);
    assert.equal(updatedStudent.totalContributions, 42);
    assert.ok(updatedStudent.activityScore > 0);
    assert.ok(updatedStudent.lastSyncedAt instanceof Date);

    // Verify Repository document
    const repo = await Repository.findOne({ studentId: createdStudentId, name: "analytical-engine" });
    assert.ok(repo, "Repository must be saved");
    assert.equal(repo.primaryLanguage, "Python");

    // Verify Commit document
    const commit = await Commit.findOne({ studentId: createdStudentId, sha: "sha_ada_001" });
    assert.ok(commit, "Commit must be saved");
    assert.equal(commit.message, "Initial design of Bernoulli number calculation");
  });

  await t.test("10. Admin can soft-delete student with AuditLog", async () => {
    const res = await fetch(`${baseUrl}/api/admin/students/${createdStudentId}`, {
      method: "DELETE",
      headers: { Cookie: adminCookie },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.message.includes("deactivated"));

    const deletedStudent = await Student.findById(createdStudentId);
    assert.equal(deletedStudent.status, "inactive");
    assert.equal(deletedStudent.isActive, false);
    assert.ok(deletedStudent.deletedAt instanceof Date);

    const audit = await AuditLog.findOne({
      targetId: createdStudentId,
      action: "STUDENT_DELETED",
    });
    assert.ok(audit, "STUDENT_DELETED AuditLog must be created");
  });
});
