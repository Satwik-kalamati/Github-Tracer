import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { createTestContext } from "./testHelper.js";
import { Staff } from "../src/models/Staff.js";
import { AuditLog } from "../src/models/AuditLog.js";

test("Step 1: Admin-Managed Staff Auth Suite", async (t) => {
  const { baseUrl, teardown } = await createTestContext();

  t.after(async () => {
    await Staff.deleteMany({ username: { $in: ["test_lockout_user", "test_new_faculty"] } });
    await teardown();
  });

  await t.test("1. Seeded admin user exists with mustChangePassword=true", async () => {
    const admin = await Staff.findOne({ username: "campus_admin" });
    assert.ok(admin, "Seeded admin 'campus_admin' should exist in Staff collection");
    assert.equal(admin.role, "admin");
    assert.equal(admin.mustChangePassword, true);
    assert.equal(admin.isActive, true);
  });

  await t.test("2. Public self-registration POST /api/auth/register is disabled (403)", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Student",
        email: "teststudent@campus.edu",
        password: "Password123!",
      }),
    });

    assert.equal(res.status, 403);
    const body = await res.json();
    assert.match(body.message, /disabled/i);
  });

  await t.test("3. Staff login fails with generic error for unknown user (401)", async () => {
    const res = await fetch(`${baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "nonexistent_staff_user",
        password: "SomePassword123!",
      }),
    });

    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.message, "Invalid credentials");

    const audit = await AuditLog.findOne({
      action: "STAFF_LOGIN_FAILURE",
      targetId: "nonexistent_staff_user",
    });
    assert.ok(audit, "Should log STAFF_LOGIN_FAILURE for unknown user");
  });

  await t.test("4. Account lockout triggers after 5 failed attempts", async () => {
    // Create dedicated staff test user
    const hashed = await bcrypt.hash("InitialPassword#1234", 12);
    await Staff.deleteMany({ username: "test_lockout_user" });
    const user = await Staff.create({
      username: "test_lockout_user",
      name: "Test Lockout User",
      email: "lockout@campus.edu",
      password: hashed,
      role: "faculty",
      failedLoginAttempts: 0,
    });

    // Make 4 failed attempts
    for (let i = 1; i <= 4; i++) {
      const res = await fetch(`${baseUrl}/api/auth/staff/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "test_lockout_user",
          password: "WrongPassword123!",
        }),
      });
      assert.equal(res.status, 401);
    }

    // 5th failed attempt triggers lockout
    const res5 = await fetch(`${baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "test_lockout_user",
        password: "WrongPassword123!",
      }),
    });
    assert.ok(res5.status === 401 || res5.status === 423);

    const lockedUser = await Staff.findById(user._id);
    assert.equal(lockedUser.failedLoginAttempts, 5);
    assert.ok(lockedUser.lockUntil, "lockUntil should be set");
    assert.ok(lockedUser.isLocked(), "isLocked() method should return true");

    const lockoutAudit = await AuditLog.findOne({
      action: "STAFF_ACCOUNT_LOCKOUT",
      targetId: user._id.toString(),
    });
    assert.ok(lockoutAudit, "STAFF_ACCOUNT_LOCKOUT audit log should be recorded");

    // 6th attempt while locked returns 423 or 429 (rate-limited)
    const res6 = await fetch(`${baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "test_lockout_user",
        password: "InitialPassword#1234",
      }),
    });
    assert.ok(res6.status === 423 || res6.status === 429);
  });

  let adminCookie = "";

  await t.test("5. Successful staff login sets cookies and returns mustChangePassword=true", async () => {
    const res = await fetch(`${baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "campus_admin",
        password: "CampusAdmin#2026!Secured",
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.user.role, "admin");
    assert.equal(body.data.user.mustChangePassword, true);

    const cookieHeader = res.headers.get("set-cookie") || "";
    assert.match(cookieHeader, /token=/);
    adminCookie = cookieHeader
      .split(",")
      .map((c) => c.split(";")[0].trim())
      .join("; ");

    const successAudit = await AuditLog.findOne({
      action: "STAFF_LOGIN_SUCCESS",
      details: { username: "campus_admin", role: "admin" },
    });
    assert.ok(successAudit, "STAFF_LOGIN_SUCCESS audit log should be written");
  });

  await t.test("6. GET /api/auth/me verifies staff identity from database", async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: adminCookie },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.user.role, "admin");
    assert.equal(body.user.username, "campus_admin");
    assert.equal(body.user.mustChangePassword, true);
  });

  await t.test("7. POST /api/auth/change-password validates 12+ chars and updates password", async () => {
    // Fail with short password
    const shortRes = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        currentPassword: "CampusAdmin#2026!Secured",
        newPassword: "short",
      }),
    });
    assert.equal(shortRes.status, 400);

    // Fail with wrong current password
    const wrongCurrentRes = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        currentPassword: "WrongCurrentPassword123!",
        newPassword: "BrandNewSecureAdminPassword#2026!",
      }),
    });
    assert.equal(wrongCurrentRes.status, 400);

    // Succeed with valid passwords
    const okRes = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        currentPassword: "CampusAdmin#2026!Secured",
        newPassword: "BrandNewSecureAdminPassword#2026!",
      }),
    });
    assert.equal(okRes.status, 200);

    const updatedAdmin = await Staff.findOne({ username: "campus_admin" });
    assert.equal(updatedAdmin.mustChangePassword, false);

    const pwAudit = await AuditLog.findOne({
      action: "STAFF_PASSWORD_CHANGED",
      targetId: updatedAdmin._id.toString(),
    });
    assert.ok(pwAudit, "STAFF_PASSWORD_CHANGED audit log should be written");

    // Restore original password for ongoing testing
    updatedAdmin.password = await bcrypt.hash("CampusAdmin#2026!Secured", 12);
    updatedAdmin.mustChangePassword = true;
    await updatedAdmin.save();
  });

  let facultyCookie = "";

  await t.test("8. Admin can create faculty accounts (POST /api/admin/faculty)", async () => {
    await Staff.deleteMany({ username: "test_new_faculty" });
    const res = await fetch(`${baseUrl}/api/admin/faculty`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        name: "Dr. Alan Turing",
        email: "alan.turing@campus.edu",
        username: "test_new_faculty",
        tempPassword: "TemporaryFacultyPassword#2026!",
        department: "Computer Science",
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.data.username, "test_new_faculty");
    assert.equal(body.data.role, "faculty");
    assert.equal(body.data.mustChangePassword, true);

    const facultyAudit = await AuditLog.findOne({
      action: "FACULTY_ACCOUNT_CREATED",
      targetId: body.data._id.toString(),
    });
    assert.ok(facultyAudit, "FACULTY_ACCOUNT_CREATED audit log should be written");

    // Login as newly created faculty
    const facLoginRes = await fetch(`${baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "test_new_faculty",
        password: "TemporaryFacultyPassword#2026!",
      }),
    });
    assert.equal(facLoginRes.status, 200);
    const facLoginBody = await facLoginRes.json();
    assert.equal(facLoginBody.data.user.role, "faculty");
    assert.equal(facLoginBody.data.user.mustChangePassword, true);

    facultyCookie = facLoginRes.headers
      .get("set-cookie")
      .split(",")
      .map((c) => c.split(";")[0].trim())
      .join("; ");
  });

  await t.test("9. Role guard: Faculty is blocked from creating faculty (403)", async () => {
    const res = await fetch(`${baseUrl}/api/admin/faculty`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: facultyCookie,
      },
      body: JSON.stringify({
        name: "Unauthorized Creator",
        email: "unauth@campus.edu",
        username: "unauth_fac",
        tempPassword: "TemporaryPassword123!",
      }),
    });

    assert.equal(res.status, 403);
    const body = await res.json();
    assert.match(body.message, /Access forbidden/i);

    const deniedAudit = await AuditLog.findOne({
      action: "ACCESS_DENIED_ROLE",
      actorRole: "faculty",
    });
    assert.ok(deniedAudit, "ACCESS_DENIED_ROLE audit log should be recorded for unauthorized attempt");
  });
});
