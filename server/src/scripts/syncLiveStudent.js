import mongoose from "mongoose";
import dotenv from "dotenv";
import { Student } from "../models/Student.js";
import { syncStudentGitHub } from "../modules/github/github.sync.js";
import { GitHubClient } from "../modules/github/github.client.js";
import { logger } from "../utils/logger.js";

dotenv.config({ path: "server/.env" });
if (!process.env.MONGODB_URI) {
  dotenv.config();
}

/**
 * Parses command-line arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith("--")) {
        parsed[key] = next;
        i++;
      } else {
        parsed[key] = true;
      }
    }
  }
  return parsed;
}

async function syncOneStudent({ username, fullName, rollNumber, department }) {
  console.log(`\n==================================================`);
  console.log(`[SYNC] Connecting to GitHub for user: @${username}`);
  console.log(`==================================================`);

  // 1. Fetch public profile from GitHub to confirm validity and retrieve basic info
  let ghProfile = null;
  try {
    ghProfile = await GitHubClient.fetchUserProfile("", username);
    console.log(`✓ GitHub user verified: ${ghProfile.displayName || username} (${ghProfile.totalPublicRepos} public repos)`);
  } catch (err) {
    console.warn(`! Could not pre-verify @${username} via GitHub API: ${err.message}`);
  }

  const name = fullName || ghProfile?.displayName || username;
  const roll = rollNumber || `24CS${Math.floor(1000 + Math.random() * 9000)}`;
  const dept = department || "CSE";
  const email = `${username.toLowerCase()}@campus.edu`;

  // 2. Upsert Student record in MongoDB Atlas
  let student = await Student.findOne({ githubUsername: username.toLowerCase() });
  if (!student) {
    student = await Student.create({
      fullName: name,
      rollNumber: roll,
      githubUsername: username.toLowerCase(),
      department: dept,
      batch: "2024-2028",
      universityEmail: email,
      avatarUrl: ghProfile?.avatarUrl || `https://github.com/${username}.png`,
      trackAllPublicRepos: true,
      isVerified: true,
      status: "active",
      syncStatus: "pending",
    });
    console.log(`✓ Created new Student in MongoDB Atlas: ${student.fullName} (${student.rollNumber})`);
  } else {
    student.trackAllPublicRepos = true;
    student.status = "active";
    if (ghProfile?.avatarUrl) student.avatarUrl = ghProfile.avatarUrl;
    await student.save();
    console.log(`✓ Found existing Student in MongoDB Atlas: ${student.fullName} (${student.rollNumber})`);
  }

  // 3. Trigger full GitHub synchronization pipeline
  console.log(`[SYNC] Running live synchronization pipeline against GitHub...`);
  const result = await syncStudentGitHub(student._id, {
    mode: "manual",
    bypassRateLimit: true,
  });

  // 4. Print Summary
  console.log(`--------------------------------------------------`);
  console.log(`✓ Synchronization completed successfully for @${username}:`);
  console.log(`  - Repositories Synced : ${result.repositoriesCount}`);
  console.log(`  - Commits Recorded    : ${result.commitsCount}`);
  console.log(`  - Pull Requests Synced: ${result.pullRequestsCount}`);
  console.log(`  - Issues Synced       : ${result.issuesCount}`);
  console.log(`  - Reviews Synced      : ${result.reviewsCount}`);
  console.log(`  - Calculated Score    : ${result.activityScore}`);
  console.log(`  - Current Streak      : ${result.currentStreak} day(s)`);
  console.log(`  - Longest Streak      : ${result.longestStreak} day(s)`);
  console.log(`==================================================\n`);

  return result;
}

async function main() {
  const args = parseArgs();

  console.log(`Connecting to MongoDB Atlas...`);
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to MongoDB Atlas: ${mongoose.connection.host}`);

  try {
    if (args.preset || (!args.username && !args.user)) {
      console.log(`\nRunning live sync for campus student cohort preset...`);
      const presetUsers = [
        { username: "indrish", fullName: "Indrish", department: "CSE", rollNumber: "24CS1001" },
        { username: "octocat", fullName: "The Octocat", department: "IT", rollNumber: "24IT2002" },
      ];

      for (const u of presetUsers) {
        try {
          await syncOneStudent(u);
        } catch (err) {
          console.error(`✗ Error syncing @${u.username}: ${err.message}`);
        }
      }
    } else {
      const username = args.username || args.user;
      await syncOneStudent({
        username,
        fullName: args.name,
        rollNumber: args.roll,
        department: args.dept,
      });
    }
  } finally {
    await mongoose.disconnect();
    console.log(`MongoDB connection closed.`);
  }
}

main().catch((err) => {
  console.error("Fatal sync error:", err);
  process.exit(1);
});
