import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import axios from "axios";
import { createTestContext } from "./testHelper.js";
import { Staff } from "../src/models/Staff.js";
import { Student } from "../src/models/Student.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { Repository } from "../src/models/Repository.js";
import { Commit } from "../src/models/Commit.js";
import { Contribution } from "../src/models/Contribution.js";
import { authService } from "../src/modules/auth/auth.service.js";

test("Step 4: Student Claim Flow, Suspended/Not-Registered Guards & Student Dashboard Suite", async (t) => {
  const { baseUrl, teardown } = await createTestContext();

  let adminCookie = "";
  let facultyCookie = "";
  let registeredStudent;
  let suspendedStudent;

  const uniqueSuffix = (Math.floor(Math.random() * 800) + 100).toString();
  const testRollNumber = `24CS${uniqueSuffix}`;
  const testEmail = `student${uniqueSuffix}@campus.edu`;
  const testGithubUsername = `octo_step4_${uniqueSuffix}`;

  const suspSuffix = (Math.floor(Math.random() * 800) + 100).toString();
  const suspRollNumber = `24EC${suspSuffix}`;
  const suspEmail = `susp${suspSuffix}@campus.edu`;
  const suspGithubUsername = `octo_susp_${suspSuffix}`;

  t.before(async () => {
    // 1. Admin login setup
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

    // 2. Faculty login setup
    let faculty = await Staff.findOne({ username: "faculty_step4_test" });
    if (!faculty) {
      const hashed = await bcrypt.hash("FacultyPassword#2026", 12);
      faculty = await Staff.create({
        username: "faculty_step4_test",
        name: "Prof. Ada Lovelace",
        email: `faculty_step4_${uniqueSuffix}@campus.edu`,
        password: hashed,
        role: "faculty",
      });
    }

    const facultyLoginRes = await fetch(`${baseUrl}/api/auth/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: faculty.username,
        password: "FacultyPassword#2026",
      }),
    });
    facultyCookie = facultyLoginRes.headers
      .get("set-cookie")
      .split(",")
      .map((c) => c.split(";")[0].trim())
      .join("; ");

    // 3. Pre-register active student for claim flow
    registeredStudent = await Student.create({
      rollNumber: testRollNumber,
      fullName: "Linus Torvalds",
      universityEmail: testEmail,
      department: "CSE",
      batch: "2024-2028",
      githubUsername: testGithubUsername,
      githubVerified: false,
      status: "active",
      registeredBy: admin._id,
    });

    // 4. Pre-register suspended/inactive student
    suspendedStudent = await Student.create({
      rollNumber: suspRollNumber,
      fullName: "Suspended Developer",
      universityEmail: suspEmail,
      department: "ECE",
      batch: "2024-2028",
      githubUsername: suspGithubUsername,
      githubVerified: false,
      status: "inactive",
      registeredBy: admin._id,
    });
  });

  t.after(async () => {
    await teardown();
  });

  // TEST 1
  await t.test("1. GET /api/auth/github redirects to GitHub authorize with PKCE state and cookies", async () => {
    const res = await fetch(`${baseUrl}/api/auth/github`, {
      redirect: "manual",
    });

    assert.equal(res.status, 302, "Must redirect (302) to GitHub OAuth");
    const location = res.headers.get("location");
    assert.ok(location, "Redirect location header must be present");
    assert.ok(location.startsWith("https://github.com/login/oauth/authorize"), "Must redirect to GitHub authorize URL");
    assert.ok(location.includes("client_id="), "Must include client_id");
    assert.ok(location.includes("state="), "Must include state parameter");
    assert.ok(location.includes("code_challenge="), "Must include PKCE code_challenge");
    assert.ok(location.includes("code_challenge_method=S256"), "Must specify S256 PKCE code_challenge_method");

    const cookies = res.headers.get("set-cookie");
    assert.ok(cookies, "Must set state and verifier cookies");
    assert.ok(cookies.includes("github_oauth_state="), "Must set github_oauth_state cookie");
    assert.ok(cookies.includes("github_code_verifier="), "Must set github_code_verifier cookie");
  });

  // TEST 2
  await t.test("2. Unregistered user attempting claim returns not_registered error & NEVER creates student", async () => {
    const originalPost = axios.post;
    const originalGet = axios.get;

    const fakeUnregisteredLogin = `ghost_user_${Date.now()}`;

    // Mock axios token exchange & user profile
    axios.post = async () => ({
      data: { access_token: "mock_gho_token_123", expires_in: 28800 },
    });
    axios.get = async () => ({
      data: {
        id: 99887766,
        login: fakeUnregisteredLogin,
        name: "Ghost User",
        email: "ghost@example.com",
        public_repos: 3,
      },
    });

    try {
      const result = await authService.handleGithubCallback(
        "mock_code",
        "mock_state",
        "mock_state",
        "mock_verifier",
        { ip: "127.0.0.1", userAgent: "TestAgent/1.0" }
      );

      assert.equal(result.redirectError, "not_registered", "Must return not_registered redirectError");

      // Verify student was NOT created
      const studentSearch = await Student.findOne({ githubUsername: fakeUnregisteredLogin });
      assert.equal(studentSearch, null, "Must NEVER create a student from OAuth callback");

      // Verify AuditLog entry
      const audit = await AuditLog.findOne({
        action: "STUDENT_CLAIM_FAILED_UNREGISTERED",
        "details.githubUsername": fakeUnregisteredLogin,
      });
      assert.ok(audit, "Must record STUDENT_CLAIM_FAILED_UNREGISTERED in AuditLog");
    } finally {
      axios.post = originalPost;
      axios.get = originalGet;
    }
  });

  // TEST 3
  await t.test("3. Deactivated/suspended student attempting claim returns suspended error", async () => {
    const originalPost = axios.post;
    const originalGet = axios.get;

    axios.post = async () => ({
      data: { access_token: "mock_gho_token_susp", expires_in: 28800 },
    });
    axios.get = async () => ({
      data: {
        id: 77665544,
        login: suspGithubUsername,
        name: "Suspended Developer",
        email: suspEmail,
        public_repos: 2,
      },
    });

    try {
      const result = await authService.handleGithubCallback(
        "mock_code",
        "mock_state",
        "mock_state",
        "mock_verifier",
        { ip: "127.0.0.1", userAgent: "TestAgent/1.0" }
      );

      assert.equal(result.redirectError, "suspended", "Must return suspended redirectError");

      // Verify AuditLog entry
      const audit = await AuditLog.findOne({
        action: "STUDENT_CLAIM_BLOCKED_SUSPENDED",
        targetId: suspendedStudent._id.toString(),
      });
      assert.ok(audit, "Must record STUDENT_CLAIM_BLOCKED_SUSPENDED in AuditLog");
    } finally {
      axios.post = originalPost;
      axios.get = originalGet;
    }
  });

  // TEST 4
  await t.test("4. Registered active student successfully claims account & marks ownership verified", async () => {
    const originalPost = axios.post;
    const originalGet = axios.get;

    const claimedGithubId = 12345678;

    axios.post = async () => ({
      data: { access_token: "mock_gho_token_registered", expires_in: 28800 },
    });
    axios.get = async () => ({
      data: {
        id: claimedGithubId,
        login: testGithubUsername,
        name: "Linus Torvalds",
        email: testEmail,
        avatar_url: "https://avatars.githubusercontent.com/u/12345678",
        public_repos: 12,
        bio: "Linux creator",
      },
    });

    try {
      const result = await authService.handleGithubCallback(
        "mock_code",
        "mock_state",
        "mock_state",
        "mock_verifier",
        { ip: "127.0.0.1", userAgent: "TestAgent/1.0" }
      );

      assert.ok(result.token, "Must issue 15m JWT session token");
      assert.ok(result.refreshToken, "Must issue 7d refresh token");
      assert.equal(result.student.githubVerified, true, "Must set githubVerified to true");
      assert.equal(result.student.githubId, String(claimedGithubId), "Must set githubId");
      assert.ok(result.student.ownershipVerifiedAt, "Must set ownershipVerifiedAt timestamp");

      // Verify DB record updated
      const updated = await Student.findById(registeredStudent._id);
      assert.equal(updated.githubVerified, true);
      assert.equal(updated.githubId, String(claimedGithubId));
      assert.ok(updated.ownershipVerifiedAt);

      // Verify AuditLog entry
      const audit = await AuditLog.findOne({
        action: "STUDENT_CLAIM_SUCCESS",
        targetId: registeredStudent._id.toString(),
      });
      assert.ok(audit, "Must record STUDENT_CLAIM_SUCCESS in AuditLog");
    } finally {
      axios.post = originalPost;
      axios.get = originalGet;
    }
  });

  // TEST 5
  await t.test("5. Authenticated Student Dashboard GET /api/dashboard returns real telemetry", async () => {
    // Generate valid JWT for registered student
    const studentToken = registeredStudent.generateAuthToken("15m");
    const studentCookie = `token=${studentToken}`;

    // Seed mock repo and commits for student telemetry
    const repo = await Repository.create({
      studentId: registeredStudent._id,
      githubRepoId: String(Date.now() + Math.floor(Math.random() * 1000000)),
      name: "kernel-core",
      fullName: `${testGithubUsername}/kernel-core`,
      htmlUrl: `https://github.com/${testGithubUsername}/kernel-core`,
      isPrivate: false,
      primaryLanguage: "C",
      owner: {
        id: "12345",
        login: testGithubUsername,
      },
      languages: [
        { name: "C", bytes: 50000, percentage: 80 },
        { name: "Assembly", bytes: 12500, percentage: 20 },
      ],
    });

    await Commit.create({
      studentId: registeredStudent._id,
      repositoryId: repo._id,
      sha: "a1b2c3d4e5f678901234567890abcdef12345678",
      message: "feat: initial modular kernel scheduler",
      committedDate: new Date(),
      url: `https://github.com/${testGithubUsername}/kernel-core/commit/a1b2c3d4e5f678901234567890abcdef12345678`,
    });

    await Contribution.create({
      studentId: registeredStudent._id,
      date: new Date(),
      dateString: new Date().toISOString().slice(0, 10),
      commitCount: 1,
      totalContributions: 1,
      level: 2,
    });

    const res = await fetch(`${baseUrl}/api/dashboard`, {
      headers: { Cookie: studentCookie },
    });

    assert.equal(res.status, 200, "Dashboard must return 200 OK");
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.data, "Must include data payload");
    assert.equal(json.data.studentId.toString(), registeredStudent._id.toString());
    assert.equal(json.data.student.rollNumber, testRollNumber);
    assert.ok(json.data.summary, "Must include summary");
    assert.ok(json.data.metrics, "Must include metrics");
    assert.ok(json.data.heatmap, "Must include heatmap");
    assert.ok(json.data.languages, "Must include languages");
    assert.ok(Array.isArray(json.data.commits), "Must include recent commits array");
    assert.ok(json.data.commits.length >= 1, "Must return at least 1 recent commit");
  });

  // TEST 6
  await t.test("6. Student role is blocked from admin routes (403 Forbidden) and logged to AuditLog", async () => {
    const studentToken = registeredStudent.generateAuthToken("15m");
    const studentCookie = `token=${studentToken}`;

    // Attempt to access admin student list
    const resGet = await fetch(`${baseUrl}/api/admin/students`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(resGet.status, 403, "Student must be forbidden (403) from GET /api/admin/students");

    // Attempt to register student
    const resPost = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: studentCookie,
      },
      body: JSON.stringify({
        rollNumber: "99XX999",
        fullName: "Hacker",
        universityEmail: "hacker@campus.edu",
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "hacker",
      }),
    });
    assert.equal(resPost.status, 403, "Student must be forbidden (403) from POST /api/admin/students");

    // Attempt to change student status
    const resPatch = await fetch(`${baseUrl}/api/admin/students/${registeredStudent._id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: studentCookie,
      },
      body: JSON.stringify({ status: "inactive" }),
    });
    assert.equal(resPatch.status, 403, "Student must be forbidden (403) from PATCH /api/admin/students/:id/status");

    // Check AuditLog for ACCESS_DENIED_ROLE
    const deniedAudit = await AuditLog.findOne({
      actorId: registeredStudent._id,
      action: "ACCESS_DENIED_ROLE",
    });
    assert.ok(deniedAudit, "Must record ACCESS_DENIED_ROLE in AuditLog");
  });

  // TEST 7
  await t.test("7. Student is blocked from accessing another student's data (Owner isolation)", async () => {
    const studentToken = registeredStudent.generateAuthToken("15m");
    const studentCookie = `token=${studentToken}`;

    // Attempt to view suspendedStudent's details
    const res = await fetch(`${baseUrl}/api/students/${suspendedStudent._id}`, {
      headers: { Cookie: studentCookie },
    });

    assert.equal(res.status, 403, "Must return 403 Forbidden when accessing another student's ID");
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("Students can only view or manage their own data"));

    // Verify AuditLog entry for ACCESS_DENIED_OWNER
    const ownerAudit = await AuditLog.findOne({
      actorId: registeredStudent._id,
      action: "ACCESS_DENIED_OWNER",
    });
    assert.ok(ownerAudit, "Must record ACCESS_DENIED_OWNER in AuditLog");
  });

  // TEST 8
  await t.test("8. Faculty can view student directory but is blocked from mutating admin routes", async () => {
    // Faculty GET /api/admin/students -> 200 OK
    const getRes = await fetch(`${baseUrl}/api/admin/students`, {
      headers: { Cookie: facultyCookie },
    });
    assert.equal(getRes.status, 200, "Faculty can view student list");

    // Faculty POST /api/admin/students -> 403 Forbidden
    const postRes = await fetch(`${baseUrl}/api/admin/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: facultyCookie,
      },
      body: JSON.stringify({
        rollNumber: "88YY888",
        fullName: "Unauthorized Faculty Creation",
        universityEmail: "unauth@campus.edu",
        department: "CSE",
        batch: "2024-2028",
        githubUsername: "unauth",
      }),
    });
    assert.equal(postRes.status, 403, "Faculty cannot register students (admin only)");

    // Faculty DELETE /api/admin/students/:id -> 403 Forbidden
    const deleteRes = await fetch(`${baseUrl}/api/admin/students/${registeredStudent._id}`, {
      method: "DELETE",
      headers: { Cookie: facultyCookie },
    });
    assert.equal(deleteRes.status, 403, "Faculty cannot delete students (admin only)");
  });
});
