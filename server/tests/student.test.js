import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { createTestContext } from "./testHelper.js";
import { Student } from "../src/models/Student.js";
import { env } from "../src/config/env.js";

test("Students Module & Data Isolation Tests", async (t) => {
  let ctx;
  let studentA;
  let studentB;
  let tokenA;
  let tokenB;

  const unique = Date.now();
  const emailA = `student_a_${unique}@campus.edu`;
  const emailB = `student_b_${unique}@campus.edu`;

  before(async () => {
    ctx = await createTestContext();

    studentA = await Student.create({
      name: "Student Alpha",
      email: emailA,
      password: "Password123!",
      department: "CSE",
      batch: "2023-2027",
      section: "A",
      rollNumber: `CS_A_${unique.toString().slice(-4)}`,
      role: "student",
      isActive: true,
    });

    studentB = await Student.create({
      name: "Student Beta",
      email: emailB,
      password: "Password123!",
      department: "ECE",
      batch: "2023-2027",
      section: "B",
      rollNumber: `EC_B_${unique.toString().slice(-4)}`,
      role: "student",
      isActive: true,
    });

    tokenA = jwt.sign({ id: studentA._id, role: studentA.role }, env.JWT_SECRET, { expiresIn: "1h" });
    tokenB = jwt.sign({ id: studentB._id, role: studentB.role }, env.JWT_SECRET, { expiresIn: "1h" });
  });

  after(async () => {
    await Student.deleteMany({ email: { $in: [emailA, emailB] } });
    await ctx.teardown();
  });

  await t.test("GET /api/students - Directory returns paginated list of students", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/students?page=1&limit=5`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data.students));
    assert.ok(body.data.pagination);
    assert.ok(body.data.pagination.total >= 2);
  });

  await t.test("GET /api/students - Filters by department", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/students?department=CSE`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    for (const student of body.data.students) {
      assert.equal(student.department.toUpperCase(), "CSE");
    }
  });

  await t.test("GET /api/students/:id - Retrieves student details by ID", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/students/${studentA._id}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.name, "Student Alpha");
    assert.equal(body.data.email, emailA);
  });

  await t.test("PATCH /api/students/:id - Allows student to update their own profile", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/students/${studentA._id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${tokenA}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        section: "C",
        name: "Student Alpha Updated",
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.section, "C");
    assert.equal(body.data.name, "Student Alpha Updated");
  });

  await t.test("PATCH /api/students/:id - Blocks Student B from updating Student A (Data Isolation)", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/students/${studentA._id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${tokenB}`, // Student B token
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        section: "Z",
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 403, "Student B must not be permitted to update Student A");
    assert.equal(body.success, false);
  });

  await t.test("GET /api/students/:id/activity - Returns student developer activity summary", async () => {
    const res = await fetch(`${ctx.baseUrl}/api/students/${studentA._id}/activity`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.student);
    assert.ok(body.data.metrics);
    assert.equal(typeof body.data.metrics.totalRepositories, "number");
    assert.equal(typeof body.data.metrics.currentStreakDays, "number");
  });
});
