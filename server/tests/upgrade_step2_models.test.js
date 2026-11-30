import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import {
  Staff,
  Student,
  Repository,
  Commit,
  PullRequest,
  Issue,
  Review,
  Contribution,
  ActivityEvent,
  Setting,
  SyncRun,
  RateLimitSnapshot,
} from "../src/models/index.js";
import { initDb } from "../src/scripts/initDb.js";

test("Upgrade Step 2 - Data Layer & Models Verification", async (t) => {
  await connectDB();

  await t.test("1. All upgraded models are exported and defined", () => {
    assert.ok(PullRequest, "PullRequest model must be defined");
    assert.ok(Issue, "Issue model must be defined");
    assert.ok(Review, "Review model must be defined");
    assert.ok(ActivityEvent, "ActivityEvent model must be defined");
    assert.ok(Setting, "Setting model must be defined");
    assert.ok(SyncRun, "SyncRun model must be defined");
    assert.ok(RateLimitSnapshot, "RateLimitSnapshot model must be defined");
    assert.ok(Repository, "Repository model must be defined");
    assert.ok(Commit, "Commit model must be defined");
    assert.ok(Contribution, "Contribution model must be defined");
  });

  await t.test("2. PullRequest model schema & derived status", async () => {
    const dummyRepoId = new mongoose.Types.ObjectId();
    const dummyStudentId = new mongoose.Types.ObjectId();

    // Open PR
    const prOpen = new PullRequest({
      githubId: `pr_test_${Date.now()}_1`,
      number: 101,
      repository: dummyRepoId,
      student: dummyStudentId,
      authorLogin: "testdev",
      title: "Feature: Add Dark Mode",
      state: "open",
      merged: false,
      createdAt: new Date(),
      url: "https://github.com/test/repo/pull/101",
    });
    await prOpen.save();
    assert.equal(prOpen.status, "open", "Status should be 'open'");

    // Merged PR
    const prMerged = new PullRequest({
      githubId: `pr_test_${Date.now()}_2`,
      number: 102,
      repository: dummyRepoId,
      student: dummyStudentId,
      authorLogin: "testdev",
      title: "Fix: Auth race condition",
      state: "closed",
      merged: true,
      mergedAt: new Date(),
      createdAt: new Date(),
      url: "https://github.com/test/repo/pull/102",
    });
    await prMerged.save();
    assert.equal(prMerged.status, "merged", "Status should derive to 'merged'");

    // Clean up
    await PullRequest.deleteMany({ _id: { $in: [prOpen._id, prMerged._id] } });
  });

  await t.test("3. Issue model schema & field enforcement", async () => {
    const dummyRepoId = new mongoose.Types.ObjectId();

    const issue = new Issue({
      githubId: `issue_test_${Date.now()}`,
      number: 45,
      repository: dummyRepoId,
      authorLogin: "reporter1",
      title: "UI alignment on mobile viewport",
      state: "open",
      labels: ["bug", "frontend"],
      createdAt: new Date(),
      url: "https://github.com/test/repo/issues/45",
    });
    await issue.save();
    assert.equal(issue.state, "open");
    assert.equal(issue.labels.length, 2);

    await Issue.deleteOne({ _id: issue._id });
  });

  await t.test("4. Review model schema & enum validation", async () => {
    const dummyRepoId = new mongoose.Types.ObjectId();
    const dummyPrId = new mongoose.Types.ObjectId();

    const review = new Review({
      githubId: `review_test_${Date.now()}`,
      pullRequest: dummyPrId,
      repository: dummyRepoId,
      reviewerLogin: "reviewer1",
      state: "APPROVED",
      submittedAt: new Date(),
    });
    await review.save();
    assert.equal(review.state, "APPROVED");

    // Invalid state should fail validation
    const invalidReview = new Review({
      githubId: `review_bad_${Date.now()}`,
      pullRequest: dummyPrId,
      repository: dummyRepoId,
      reviewerLogin: "reviewer2",
      state: "INVALID_STATUS",
      submittedAt: new Date(),
    });
    await assert.rejects(async () => {
      await invalidReview.validate();
    }, /is not a valid enum value/);

    await Review.deleteOne({ _id: review._id });
  });

  await t.test("5. ActivityEvent normalized feed model", async () => {
    const dummyStudentId = new mongoose.Types.ObjectId();
    const dummyRepoId = new mongoose.Types.ObjectId();

    const event = new ActivityEvent({
      type: "pull_request",
      student: dummyStudentId,
      repository: dummyRepoId,
      refId: "pr_102",
      title: "Merged PR #102: Fix auth race condition",
      occurredAt: new Date(),
      url: "https://github.com/test/repo/pull/102",
    });
    await event.save();
    assert.equal(event.type, "pull_request");

    // Invalid event type should fail validation
    const badEvent = new ActivityEvent({
      type: "random_type",
      title: "Bad event",
      occurredAt: new Date(),
    });
    await assert.rejects(async () => {
      await badEvent.validate();
    }, /is not a valid enum value/);

    await ActivityEvent.deleteOne({ _id: event._id });
  });

  await t.test("6. Setting model key-value storage & unique constraint", async () => {
    const testKey = `test_setting_${Date.now()}`;
    const setting = await Setting.create({
      key: testKey,
      value: { testScore: 99 },
    });
    assert.equal(setting.value.testScore, 99);

    // Duplicate key should fail
    await assert.rejects(async () => {
      await Setting.create({
        key: testKey,
        value: { another: 123 },
      });
    });

    await Setting.deleteOne({ _id: setting._id });
  });

  await t.test("7. SyncRun telemetry model", async () => {
    const run = new SyncRun({
      type: "incremental",
      startedAt: new Date(),
      counts: {
        commits: 12,
        prs: 3,
        issues: 1,
        reviews: 2,
        repos: 1,
      },
      status: "success",
    });
    await run.save();
    assert.equal(run.counts.commits, 12);
    assert.equal(run.status, "success");

    await SyncRun.deleteOne({ _id: run._id });
  });

  await t.test("8. RateLimitSnapshot and TTL index", async () => {
    const snapshot = new RateLimitSnapshot({
      resource: "core",
      limit: 5000,
      remaining: 4850,
      used: 150,
      resetAt: new Date(Date.now() + 3600000),
      capturedAt: new Date(),
    });
    await snapshot.save();
    assert.equal(snapshot.limit - snapshot.used, snapshot.remaining);

    // Verify index definition
    const indexes = RateLimitSnapshot.schema.indexes();
    const hasTtl = indexes.some(
      ([fields, options]) => fields.capturedAt === 1 && options?.expireAfterSeconds === 604800
    );
    assert.ok(hasTtl, "RateLimitSnapshot must have 7-day TTL index on capturedAt");

    await RateLimitSnapshot.deleteOne({ _id: snapshot._id });
  });

  await t.test("9. Extended Repository model: alias sync & metrics", async () => {
    const dummyStudentId = new mongoose.Types.ObjectId();
    const repo = new Repository({
      studentId: dummyStudentId,
      githubRepoId: `repo_ext_test_${Date.now()}`,
      name: "campus-core",
      fullName: `test-org/campus-core-${Date.now()}`,
      owner: { login: "test-org", id: "12345" },
      htmlUrl: "https://github.com/test-org/campus-core",
      stargazersCount: 42,
      forksCount: 15,
      openIssuesCount: 4,
      isTracked: true,
      commitCount: 120,
      prCount: 8,
      issueCount: 4,
      contributorCount: 3,
    });
    await repo.save();

    // Verify hook synchronized fields
    assert.equal(String(repo.student), String(dummyStudentId), "repo.student should mirror studentId");
    assert.equal(repo.stars, 42, "repo.stars should mirror stargazersCount");
    assert.equal(repo.forks, 15, "repo.forks should mirror forksCount");
    assert.equal(repo.openIssues, 4, "repo.openIssues should mirror openIssuesCount");
    assert.equal(repo.isTracking, true, "repo.isTracking should mirror isTracked");

    await Repository.deleteOne({ _id: repo._id });
  });

  await t.test("10. Extended Commit model: alias sync & metrics", async () => {
    const dummyStudentId = new mongoose.Types.ObjectId();
    const dummyRepoId = new mongoose.Types.ObjectId();

    const commit = new Commit({
      studentId: dummyStudentId,
      repositoryId: dummyRepoId,
      sha: `sha_${Date.now()}_abcdef`,
      message: "feat: add scoring weights engine",
      committedDate: new Date(),
      url: "https://github.com/test-org/campus-core/commit/123",
      author: {
        username: "coder123",
        email: "coder@test.edu",
      },
      stats: { additions: 150, deletions: 25, total: 175 },
    });
    await commit.save();

    // Verify hook synchronized fields
    assert.equal(String(commit.student), String(dummyStudentId), "commit.student should mirror studentId");
    assert.equal(String(commit.repository), String(dummyRepoId), "commit.repository should mirror repositoryId");
    assert.equal(commit.authorLogin, "coder123", "commit.authorLogin should mirror author.username");
    assert.equal(commit.authorEmail, "coder@test.edu", "commit.authorEmail should mirror author.email");
    assert.equal(commit.additions, 150, "commit.additions should mirror stats.additions");
    assert.equal(commit.deletions, 25, "commit.deletions should mirror stats.deletions");

    await Commit.deleteOne({ _id: commit._id });
  });

  await t.test("11. Extended Contribution model: alias sync & metrics", async () => {
    const dummyStudentId = new mongoose.Types.ObjectId();
    const today = new Date().toISOString().split("T")[0];

    const contrib = new Contribution({
      studentId: dummyStudentId,
      date: new Date(),
      dateString: `${today}_test_${Date.now()}`,
      commitCount: 7,
      pullRequestCount: 2,
      issueCount: 1,
      reviewCount: 3,
    });
    await contrib.save();

    // Verify hook synchronized fields
    assert.equal(String(contrib.student), String(dummyStudentId), "contrib.student should mirror studentId");
    assert.equal(contrib.commitsCount, 7, "contrib.commitsCount should mirror commitCount");
    assert.equal(contrib.prsCreated, 2, "contrib.prsCreated should mirror pullRequestCount");
    assert.equal(contrib.issuesCreated, 1, "contrib.issuesCreated should mirror issueCount");
    assert.equal(contrib.reviewsDone, 3, "contrib.reviewsDone should mirror reviewCount");

    await Contribution.deleteOne({ _id: contrib._id });
  });

  await t.test("12. db:init script creates indexes and seeds settings", async () => {
    // Run initDb in non-exit mode
    await initDb({ exitOnComplete: false });

    // Verify default settings seeded
    const scoringSetting = await Setting.findOne({ key: "scoring_weights" });
    assert.ok(scoringSetting, "scoring_weights setting must be present");
    assert.equal(scoringSetting.value.commits, 30);
    assert.equal(scoringSetting.value.pullRequests, 20);
    assert.equal(scoringSetting.value.issues, 10);
    assert.equal(scoringSetting.value.codeReviews, 15);
    assert.equal(scoringSetting.value.repositories, 15);
    assert.equal(scoringSetting.value.activeDays, 10);

    const syncSetting = await Setting.findOne({ key: "sync_configuration" });
    assert.ok(syncSetting, "sync_configuration setting must be present");
    assert.equal(syncSetting.value.syncIntervalMinutes, 15);
  });

  await mongoose.disconnect();
});
