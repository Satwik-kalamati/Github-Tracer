import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { createTestContext } from "./testHelper.js";
import { encryptToken, decryptToken } from "../src/utils/encryptToken.js";
import { Student } from "../src/models/Student.js";
import { GithubAccount } from "../src/models/GithubAccount.js";
import { env } from "../src/config/env.js";

test("GitHub Module & Token Security Tests", async (t) => {
  let ctx;
  let student;
  let token;
  const unique = Date.now();
  const testEmail = `github_test_${unique}@campus.edu`;

  before(async () => {
    ctx = await createTestContext();

    student = await Student.create({
      name: "GitHub Test Student",
      email: testEmail,
      password: "Password123!",
      department: "CSE",
      role: "student",
      isActive: true,
    });

    token = jwt.sign({ id: student._id, role: student.role }, env.JWT_SECRET, { expiresIn: "1h" });
  });

  after(async () => {
    await Student.deleteMany({ email: testEmail });
    await GithubAccount.deleteMany({ studentId: student._id });
    await ctx.teardown();
  });

  await t.test("AES-256-GCM - Correctly encrypts and decrypts sensitive tokens", () => {
    const rawToken = "ghp_MockGitHubPersonalAccessToken123456789";
    const encrypted = encryptToken(rawToken);

    assert.ok(encrypted, "Encrypted payload should not be null");
    assert.notEqual(encrypted, rawToken, "Encrypted payload must differ from plaintext");

    const parts = encrypted.split(":");
    assert.equal(parts.length, 3, "Encrypted payload format must be iv:authTag:cipherHex");

    const decrypted = decryptToken(encrypted);
    assert.equal(decrypted, rawToken, "Decrypted token must exactly match original plaintext");
  });

  await t.test("AES-256-GCM - Produces unique IV and ciphertexts for identical plaintext", () => {
    const rawToken = "ghp_IdenticalTokenInput";
    const encrypted1 = encryptToken(rawToken);
    const encrypted2 = encryptToken(rawToken);

    assert.notEqual(encrypted1, encrypted2, "Two encryptions of the same token must produce different ciphertexts due to random IV");
    assert.equal(decryptToken(encrypted1), rawToken);
    assert.equal(decryptToken(encrypted2), rawToken);
  });

  await t.test("AES-256-GCM - Fails gracefully on corrupted ciphertext", () => {
    const corruptedPayload = "invalid:tampered:payload";
    assert.throws(
      () => decryptToken(corruptedPayload),
      (err) => err.statusCode === 500,
      "Corrupted payload must throw ApiError with 500 status"
    );
  });

  await t.test("GET /api/github/connect - Generates valid OAuth authorization URL", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/github/connect`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.url, "OAuth URL must be present");
    assert.ok(body.data.url.includes("github.com/login/oauth/authorize"));
    assert.ok(body.data.url.includes(`client_id=${env.GITHUB_CLIENT_ID}`));
    assert.ok(body.data.url.includes("state="), "State parameter must be embedded in OAuth URL");
  });

  await t.test("POST /api/github/link - Rejects empty accessToken payload with 400", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/github/link`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });

    const body = await res.json();
    assert.equal(res.status, 400);
    assert.equal(body.success, false);
  });

  await t.test("Security: GithubAccount model excludes accessToken by default", async () => {
    const encryptedToken = encryptToken("ghp_secret_security_test_token");
    const account = await GithubAccount.create({
      studentId: student._id,
      githubId: 999999000 + Math.floor(Math.random() * 1000),
      username: `gh_user_${unique}`,
      accessToken: encryptedToken,
      scopes: ["repo", "user"],
      syncStatus: "completed",
    });

    // Query without .select('+accessToken')
    const fetched = await GithubAccount.findById(account._id).lean();
    assert.equal(fetched.accessToken, undefined, "accessToken must be excluded from default serialization");

    // Explicit .select('+accessToken') query
    const fetchedWithSecret = await GithubAccount.findById(account._id).select("+accessToken");
    assert.ok(fetchedWithSecret.accessToken, "accessToken should only be accessible with explicit select");

    await GithubAccount.deleteOne({ _id: account._id });
  });

  await t.test("DELETE /api/github/disconnect - Returns 404 when no GitHub account linked", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/github/disconnect`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    const body = await res.json();
    assert.equal(res.status, 404);
    assert.equal(body.success, false);
  });
});
