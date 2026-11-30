import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestContext } from "./testHelper.js";
import { Staff } from "../src/models/Staff.js";
import bcrypt from "bcryptjs";

test("Auth Module Tests (Admin-Managed Architecture)", async (t) => {
  let ctx;
  let testStaffToken = "";
  const uniqueId = Date.now();
  const testUsername = `faculty_test_${uniqueId}`;
  const testEmail = `faculty_${uniqueId}@campus.edu`;
  const testPassword = "SecurePassword123#2026";

  before(async () => {
    ctx = await createTestContext();
    const hashedPassword = await bcrypt.hash(testPassword, 12);
    await Staff.create({
      username: testUsername,
      name: "Test Faculty Member",
      email: testEmail,
      password: hashedPassword,
      role: "faculty",
      department: "CSE",
      mustChangePassword: true,
      isActive: true,
    });
  });

  after(async () => {
    await Staff.deleteMany({ username: testUsername });
    await ctx.teardown();
  });

  await t.test("POST /api/auth/register - Rejects student self-registration with 403", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Self Register Student",
        email: `student_${uniqueId}@campus.edu`,
        password: "Password123!",
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 403);
    assert.equal(body.success, false);
    assert.match(body.message, /disabled/i);
  });

  await t.test("POST /api/auth/staff/login - Successfully logs in staff user", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUsername,
        password: testPassword,
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.token);
    assert.equal(body.data.user.username, testUsername);
    assert.equal(body.data.user.role, "faculty");

    testStaffToken = body.data.token;
  });

  await t.test("POST /api/auth/staff/login - Rejects incorrect password with 401", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUsername,
        password: "WrongPassword999!",
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 401);
    assert.equal(body.success, false);
    assert.equal(body.message, "Invalid credentials");
  });

  await t.test("GET /api/auth/me - Retrieves current staff profile with valid token", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${testStaffToken}` },
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.user.username, testUsername);
    assert.equal(body.user.role, "faculty");
  });

  await t.test("GET /api/auth/me - Rejects request without token with 401", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/auth/me`);
    const body = await res.json();
    assert.equal(res.status, 401);
    assert.equal(body.success, false);
  });

  await t.test("GET /api/auth/github - Redirects to GitHub OAuth authorize URL with state cookie", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/auth/github`, {
      redirect: "manual",
    });

    assert.equal(res.status, 302);
    const location = res.headers.get("location");
    assert.ok(location.startsWith("https://github.com/login/oauth/authorize"));
    assert.ok(location.includes("client_id="));
    assert.ok(location.includes("state="));

    const cookieHeader = res.headers.get("set-cookie");
    assert.ok(cookieHeader);
    assert.ok(cookieHeader.includes("github_oauth_state="));
  });

  await t.test("GET /api/auth/github/callback - Rejects request with state mismatch (CSRF)", async () => {
    const res = await fetch(
      `${ctx.baseUrl}/api/auth/github/callback?code=fake_code&state=mismatched_state`,
      {
        headers: {
          Cookie: "github_oauth_state=expected_state",
        },
      }
    );

    const body = await res.json();
    assert.equal(res.status, 400);
    assert.equal(body.success, false);
  });

  await t.test("POST /api/auth/logout - Clears cookies and returns 200", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/auth/logout`, {
      method: "POST",
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
  });
});
