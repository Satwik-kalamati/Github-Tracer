import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { createTestContext } from "./testHelper.js";
import { Staff } from "../src/models/Staff.js";
import { Student } from "../src/models/Student.js";
import { AuditLog } from "../src/models/AuditLog.js";

test("Step 2: Admin Student Registration & GitHub Verification Suite", async (t) => {
  const { baseUrl, teardown } = await createTestContext();

  let adminCookie = "";
  let facultyCookie = "";

  const uniqueSuffix = (Math.floor(Math.random() * 800) + 100).toString();
  const testRollNumber = `24CS${uniqueSuffix}`;
  const testEmail = `student${uniqueSuffix}@campus.edu`;

  t.before(async () => {
    // Cleanup any conflict leftovers from previous test iterations
    await Student.deleteMany({
      $or: [
        { rollNumber: testRollNumber },
        { universityEmail: testEmail },
        { githubUsername: "octocat" },
      ],
    });

    // 1. Ensure admin user exists and obtain cookie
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

    // 2. Ensure faculty user exists and obtain cookie
    let faculty = await Staff.findOne({ username: "faculty_step2_test" });
    if (!faculty) {
      const hashed = await bcrypt.hash("FacultyPassword#2026", 12);
      faculty = await Staff.create({
        username: "faculty_step2_test",
        name: "Test Faculty Member",
        email: "faculty_step2_test@campus.edu",
        password: hashed,
        role: "faculty",
      });
    }

    const facLoginRes = await fetch(`${baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "faculty_step2_test",
        password: "FacultyPassword#2026",
      }),
    });
    facultyCookie = facLoginRes.headers
      .get("set-cookie")
      .split(",")
      .map((c) => c.split(";")[0].trim())
      .join("; ");
  });

  t.after(async () => {
    await Student.deleteMany({
      $or: [
        { rollNumber: testRollNumber },
        { universityEmail: testEmail },
        { githubUsername: "octocat" },
      ],
    });
    await Staff.deleteMany({ username: "faculty_step2_test" });
    await teardown();
  });

  await t.test("1. GET /api/github/verify/:username requires admin authentication", async () => {
    // Unauthenticated
    const unauthRes = await fetch(`${baseUrl}/api/github/verify/octocat`);
    assert.equal(unauthRes.status, 401);

    // Faculty (forbidden)
    const facRes = await fetch(`${baseUrl}/api/github/verify/octocat`, {
      headers: { Cookie: facultyCookie },
    });
    assert.equal(facRes.status, 403);
  });

  await t.test("2. GET /api/github/verify/:username validates username regex format", async () => {
    const res = await fetch(`${baseUrl}/api/github/verify/bad@user!`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.message, /Invalid GitHub username format/i);
  });

  await t.test("3. GET /api/github/verify/:username returns 404 for nonexistent user", async () => {
    const res = await fetch(
      `${baseUrl}/api/github/verify/nonexistent-user-9999999999`,
      {
        headers: { Cookie: adminCookie },
      }
    );
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.match(body.message, /not found/i);
  });

  await t.test("4. GET /api/github/verify/:username returns profile and repos for valid user", async () => {
    const res = await fetch(`${baseUrl}/api/github/verify/octocat`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.exists, true);
    assert.equal(body.data.login.toLowerCase(), "octocat");
    assert.ok(body.data.avatarUrl);
    assert.ok(Array.isArray(body.data.repos));

    // Fast cache check: second call should succeed instantly
    const cacheRes = await fetch(`${baseUrl}/api/github/verify/octocat`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(cacheRes.status, 200);
  });

  await t.test("5. POST /api/admin/students is blocked for non-admins (403)", async () => {
    const res = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: facultyCookie,
      },
      body: JSON.stringify({
        rollNumber: testRollNumber,
        fullName: "Test Student",
        universityEmail: testEmail,
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "octocat",
      }),
    });
    assert.equal(res.status, 403);
  });

  await t.test("6. POST /api/admin/students validates roll number regex, email domain, and rejects unknown fields", async () => {
    // Bad roll number format
    const badRollRes = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        rollNumber: "INVALID_ROLL",
        fullName: "Test Student",
        universityEmail: testEmail,
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "octocat",
      }),
    });
    assert.equal(badRollRes.status, 400);

    // Bad email domain
    const badEmailRes = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        rollNumber: testRollNumber,
        fullName: "Test Student",
        universityEmail: "test@gmail.com", // Not an allowed institutional domain
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "octocat",
      }),
    });
    assert.equal(badEmailRes.status, 400);

    // Unknown field (strict rejection)
    const unknownFieldRes = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        rollNumber: testRollNumber,
        fullName: "Test Student",
        universityEmail: testEmail,
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "octocat",
        maliciousInjectedField: true,
      }),
    });
    assert.equal(unknownFieldRes.status, 400);
  });

  await t.test("7. POST /api/admin/students verifies GitHub user existence server-side at submit time", async () => {
    const res = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        rollNumber: testRollNumber,
        fullName: "Test Student",
        universityEmail: testEmail,
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "nonexistent-user-9999999999",
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.message, /does not exist on GitHub/i);
  });

  await t.test("8. POST /api/admin/students successfully registers student and writes AuditLog", async () => {
    const res = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        rollNumber: testRollNumber,
        fullName: "Test Registered Student",
        universityEmail: testEmail,
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "octocat",
        trackAllPublicRepos: true,
        syncOnRegister: false, // avoid external queue trigger in test
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.rollNumber, testRollNumber);
    assert.equal(body.data.universityEmail, testEmail);
    assert.equal(body.data.githubUsername, "octocat");
    assert.equal(body.data.status, "active");
    assert.equal(body.data.syncStatus, "pending");

    // Verify database document
    const saved = await Student.findOne({ rollNumber: testRollNumber });
    assert.ok(saved);
    assert.equal(saved.fullName, "Test Registered Student");
    assert.equal(saved.department, "CSE");
    assert.equal(saved.batch, "2024-2028");

    // Verify AuditLog
    const audit = await AuditLog.findOne({
      action: "STUDENT_REGISTERED",
      targetId: saved._id.toString(),
    });
    assert.ok(audit, "AuditLog for STUDENT_REGISTERED must be written");
  });

  await t.test("9. POST /api/admin/students returns 409 for duplicate rollNumber, email, or githubUsername", async () => {
    // Attempt duplicate roll number
    const dupRoll = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        rollNumber: testRollNumber,
        fullName: "Another Student",
        universityEmail: `different_${testEmail}`,
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "octocat",
      }),
    });
    assert.equal(dupRoll.status, 409);

    // Attempt duplicate email
    const dupEmail = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        rollNumber: `24CS999`,
        fullName: "Another Student",
        universityEmail: testEmail,
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "octocat",
      }),
    });
    assert.equal(dupEmail.status, 409);
  });
});
