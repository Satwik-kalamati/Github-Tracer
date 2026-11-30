import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createTestContext } from "./testHelper.js";
import {
  Student,
  Repository,
  Commit,
  PullRequest,
  Issue,
  Review,
  ActivityEvent,
  Contribution,
  Setting,
  SyncRun,
  RateLimitSnapshot,
  Staff,
} from "../src/models/index.js";
import { rateLimitManager } from "../src/services/rateLimitManager.js";
import { syncStudentGitHub, calculateDynamicScore } from "../src/modules/github/github.sync.js";
import {
  dispatchStudentSync,
  dispatchRepositorySync,
  dispatchCohortSync,
} from "../src/queues/github.queue.js";

test("Upgrade Step 3 - Background Sync Engine & Rate Limit Manager", async (t) => {
  const { baseUrl, teardown } = await createTestContext();

  let adminToken = "";
  let adminStaff = null;
  let testStudent = null;

  // Setup admin & test student
  const adminUsername = `admin_test_${Date.now()}`;
  adminStaff = await Staff.create({
    username: adminUsername,
    name: "Sync Test Admin",
    email: `${adminUsername}@campus.edu`,
    password: "$2a$12$e80yq7Kj4GzQoGqA/jB/2OqJ9O/9O/9O/9O/9O/9O/9O/9O/9O/9O",
    role: "admin",
    department: "Administration",
  });
  adminToken = adminStaff.generateAuthToken();

  const testRoll = `24SYNC${String(Date.now()).slice(-4)}`;
  testStudent = await Student.create({
    rollNumber: testRoll,
    fullName: "Kavya Sync Tester",
    universityEmail: `kavya_${Date.now()}@campus.edu`,
    department: "CSE",
    batch: "2024-2028",
    githubUsername: `kavyasync_${Date.now()}`,
    trackAllPublicRepos: true,
    status: "active",
  });
  const studentToken = testStudent.generateAuthToken();

  t.after(async () => {
    try {
      if (testStudent?._id) {
        await Student.deleteOne({ _id: testStudent._id });
        await PullRequest.deleteMany({ student: testStudent._id });
        await Issue.deleteMany({ student: testStudent._id });
        await Review.deleteMany({ reviewer: testStudent._id });
        await Commit.deleteMany({ student: testStudent._id });
        await ActivityEvent.deleteMany({ student: testStudent._id });
        await Contribution.deleteMany({ student: testStudent._id });
        await SyncRun.deleteMany({ student: testStudent._id });
      }
      if (adminStaff?._id) {
        await Staff.deleteOne({ _id: adminStaff._id });
      }
    } catch (_) {}
    await teardown();
  });

  await t.test("1. RateLimitManager calculates metrics and records DB snapshot", async () => {
    const status = await rateLimitManager.getLatestStatus();

    assert.ok(status, "Rate limit status must be returned");
    assert.ok(typeof status.limit === "number", "Limit must be a number");
    assert.ok(typeof status.remaining === "number", "Remaining must be a number");
    assert.ok(typeof status.used === "number", "Used must be a number");
    assert.ok(status.resetAt, "Reset timestamp must be provided");
    assert.ok(status.badge, "Badge must be provided");

    // Verify snapshot in MongoDB
    const snapshot = await RateLimitSnapshot.findOne({ resource: "core" }).sort({ capturedAt: -1 });
    assert.ok(snapshot, "A snapshot should be in MongoDB");
    assert.equal(snapshot.limit, status.limit);
  });

  await t.test("2. RateLimitManager checkRateLimit verifies backoff threshold", async () => {
    const check = await rateLimitManager.checkRateLimit(100);
    assert.ok(typeof check.canProceed === "boolean");
    assert.ok(check.remaining >= 0);
    assert.ok(check.resetAt instanceof Date);
  });

  await t.test("3. Dynamic Scoring formula respects live Setting weights", async () => {
    await Setting.findOneAndUpdate(
      { key: "scoring_weights" },
      {
        $set: {
          key: "scoring_weights",
          value: {
            commits: 30,
            pullRequests: 20,
            issues: 10,
            codeReviews: 15,
            repositories: 15,
            activeDays: 10,
          },
        },
      },
      { upsert: true }
    );

    const { score, weights } = await calculateDynamicScore({
      commits: 10,
      pullRequests: 2,
      issues: 1,
      reviews: 2,
      repositories: 3,
      activeDays: 5,
    });

    assert.equal(weights.commits, 30);
    assert.ok(score > 0, `Computed score should be positive: ${score}`);
  });

  await t.test("4. Full GitHub Sync Pipeline saves PRs, Issues, Reviews, Commits & ActivityEvents", async () => {
    const repoName = `sync-lab-${Date.now()}`;
    const fullName = `${testStudent.githubUsername}/${repoName}`;

    // Execute sync pipeline with comprehensive mock payload
    const syncResult = await syncStudentGitHub(testStudent._id, {
      mode: "manual",
      bypassRateLimit: true,
      mockProfile: {
        githubId: "998877",
        avatarUrl: "https://avatars.githubusercontent.com/u/998877",
        bio: "Full Stack Researcher & Open Source Contributor",
        totalPublicRepos: 1,
      },
      mockRepositories: [
        {
          id: Math.floor(10000000 + Math.random() * 90000000),
          name: repoName,
          full_name: fullName,
          owner: { login: testStudent.githubUsername, id: 998877 },
          html_url: `https://github.com/${fullName}`,
          default_branch: "main",
          private: false,
          fork: false,
          forks_count: 5,
          stargazers_count: 24,
          open_issues_count: 3,
          language: "JavaScript",
        },
      ],
      mockLanguages: {
        [repoName]: { JavaScript: 150000, HTML: 20000 },
      },
      mockCommits: {
        [repoName]: [
          {
            sha: `sha_sync_${Date.now()}_1`,
            commit: {
              message: "feat: implement high performance caching",
              author: { name: testStudent.fullName, email: testStudent.universityEmail, date: new Date().toISOString() },
            },
            author: { login: testStudent.githubUsername },
            stats: { additions: 85, deletions: 12, total: 97 },
            html_url: `https://github.com/${fullName}/commit/1`,
          },
        ],
      },
      mockPullRequests: {
        [repoName]: [
          {
            id: 887711,
            number: 14,
            title: "Enhancement: BullMQ Retry Logic",
            body: "Adds exponential backoff and rate limit auto-delay",
            state: "closed",
            merged_at: new Date().toISOString(),
            created_at: new Date(Date.now() - 3600000).toISOString(),
            additions: 45,
            deletions: 5,
            changed_files: 3,
            user: { login: testStudent.githubUsername },
            html_url: `https://github.com/${fullName}/pull/14`,
          },
        ],
      },
      mockReviews: {
        14: [
          {
            id: 554433,
            state: "APPROVED",
            body: "LGTM! Excellent queue resilience.",
            submitted_at: new Date().toISOString(),
            user: { login: testStudent.githubUsername },
            html_url: `https://github.com/${fullName}/pull/14#review-554433`,
          },
        ],
      },
      mockIssues: {
        [repoName]: [
          {
            id: 332211,
            number: 8,
            title: "Bug: Redis connection retry backoff",
            body: "Ensure graceful fallback when daemon is restarting",
            state: "open",
            labels: [{ name: "backend" }, { name: "high-priority" }],
            created_at: new Date().toISOString(),
            user: { login: testStudent.githubUsername },
            html_url: `https://github.com/${fullName}/issues/8`,
          },
        ],
      },
    });

    assert.equal(syncResult.success, true);
    assert.equal(syncResult.repositoriesCount, 1);
    assert.equal(syncResult.commitsCount, 1);
    assert.equal(syncResult.pullRequestsCount, 1);
    assert.equal(syncResult.issuesCount, 1);
    assert.equal(syncResult.reviewsCount, 1);
    assert.ok(syncResult.activityScore > 0);

    // Verify persisted PullRequest
    const savedPR = await PullRequest.findOne({ githubId: "887711" });
    assert.ok(savedPR, "PullRequest record must exist in DB");
    assert.equal(savedPR.number, 14);
    assert.equal(savedPR.status, "merged");
    assert.equal(savedPR.merged, true);

    // Verify persisted Issue
    const savedIssue = await Issue.findOne({ githubId: "332211" });
    assert.ok(savedIssue, "Issue record must exist in DB");
    assert.equal(savedIssue.number, 8);
    assert.equal(savedIssue.state, "open");

    // Verify persisted Review
    const savedReview = await Review.findOne({ githubId: "554433" });
    assert.ok(savedReview, "Review record must exist in DB");
    assert.equal(savedReview.state, "APPROVED");

    // Verify ActivityEvents generated
    const events = await ActivityEvent.find({ student: testStudent._id });
    assert.ok(events.length >= 3, `Expected at least 3 ActivityEvents, got ${events.length}`);
    const types = events.map((e) => e.type);
    assert.ok(types.includes("commit"));
    assert.ok(types.includes("pull_request"));
    assert.ok(types.includes("issue"));

    // Verify SyncRun recorded
    const run = await SyncRun.findById(syncResult.syncRunId);
    assert.ok(run, "SyncRun document must be persisted");
    assert.equal(run.status, "success");
    assert.equal(run.counts.commits, 1);
    assert.equal(run.counts.prs, 1);
    assert.equal(run.counts.issues, 1);
    assert.equal(run.counts.reviews, 1);

    // Verify Contribution counters incremented
    const todayStr = new Date().toISOString().split("T")[0];
    const contrib = await Contribution.findOne({ student: testStudent._id, dateString: todayStr });
    assert.ok(contrib, "Contribution record for today must exist");
    assert.ok(contrib.commitsCount >= 1);
    assert.ok(contrib.prsCreated >= 1);
    assert.ok(contrib.issuesCreated >= 1);
    assert.ok(contrib.reviewsDone >= 1);
  });

  await t.test("5. Queue Dispatchers gracefully handle offline Redis with fallback", async () => {
    const studentRes = await dispatchStudentSync(testStudent._id, { mode: "manual" });
    assert.ok("queued" in studentRes);

    const cohortRes = await dispatchCohortSync({ department: "CSE", batch: "2024-2028" });
    assert.ok("queued" in cohortRes);
  });

  await t.test("6. API Endpoints: GET /api/github/rate-limit", async () => {
    const res = await fetch(`${baseUrl}/api/github/rate-limit`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.ok(data.success);
    assert.ok(typeof data.data.limit === "number");
    assert.ok(typeof data.data.remaining === "number");
    assert.ok(data.data.badge);
  });

  await t.test("7. API Endpoints: POST /api/sync/student/:id & GET /api/sync/status", async () => {
    // Student triggers sync for themselves
    const triggerRes = await fetch(`${baseUrl}/api/sync/student/${testStudent._id}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${studentToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    const triggerData = await triggerRes.json();

    assert.equal(triggerRes.status, 200);
    assert.ok(triggerData.success);

    // Query sync status
    const statusRes = await fetch(`${baseUrl}/api/sync/status/${testStudent._id}`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const statusData = await statusRes.json();

    assert.equal(statusRes.status, 200);
    assert.ok(statusData.data.syncStatus);
    assert.ok(statusData.data.latestRun);
  });

  await t.test("8. API Endpoints: GET /api/sync/latest & GET /api/sync/runs", async () => {
    const latestRes = await fetch(`${baseUrl}/api/sync/latest`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const latestData = await latestRes.json();

    assert.equal(latestRes.status, 200);
    assert.ok(latestData.success);

    const runsRes = await fetch(`${baseUrl}/api/sync/runs?limit=10`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const runsData = await runsRes.json();

    assert.equal(runsRes.status, 200);
    assert.ok(Array.isArray(runsData.data.runs));
    assert.ok(runsData.data.pagination);
  });
});
