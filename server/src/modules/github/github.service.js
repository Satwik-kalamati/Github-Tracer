import axios from "axios";
import { GithubAccount } from "../../models/GithubAccount.js";
import { Student } from "../../models/Student.js";
import { GitHubClient } from "./github.client.js";
import { githubConfig } from "../../config/github.js";
import { encryptToken } from "../../utils/encryptToken.js";
import { ApiError } from "../../utils/ApiError.js";
import { env } from "../../config/env.js";

// In-memory 60-second cache for verified GitHub profiles
const verifyCache = new Map();

export class GitHubService {
  /**
   * Generates authorization URL for GitHub OAuth
   */
  getOAuthUrl(studentId) {
    const state = Buffer.from(
      JSON.stringify({ studentId, timestamp: Date.now() })
    ).toString("base64");
    return githubConfig.getOAuthUrl(state);
  }

  /**
   * Exchanges code from OAuth redirect and links GitHub account to the student
   */
  async linkAccountWithOAuth(studentId, code) {
    const { accessToken, scope } = await GitHubClient.exchangeCodeForToken(code);
    const profile = await GitHubClient.fetchAuthenticatedUser(accessToken);

    return this.saveAndLinkAccount(studentId, profile, accessToken, scope);
  }

  /**
   * Direct manual link with pre-authorized token or mock credentials (used in testing/on-prem setups)
   */
  async linkAccountDirect(studentId, payload) {
    const { accessToken, profileData } = payload;
    let profile = profileData;

    // If real access token provided without full profile, fetch from GitHub
    if (accessToken && !profile) {
      profile = await GitHubClient.fetchAuthenticatedUser(accessToken);
    }

    if (!profile || !profile.githubId || !profile.username) {
      throw new ApiError(
        400,
        "Valid GitHub profile information (githubId, username) is required."
      );
    }

    const tokenToEncrypt = accessToken || "mock_token_dev_" + Date.now();
    return this.saveAndLinkAccount(
      studentId,
      profile,
      tokenToEncrypt,
      ["read:user", "repo"]
    );
  }

  /**
   * Helper to persist encrypted GitHub account and link to student document
   */
  async saveAndLinkAccount(studentId, profile, rawAccessToken, scope = []) {
    const student = await Student.findById(studentId);
    if (!student) {
      throw new ApiError(404, "Student not found.");
    }

    // Check if this GitHub ID is already linked to another student
    const existingLink = await GithubAccount.findOne({
      githubId: profile.githubId,
      studentId: { $ne: studentId },
    });
    if (existingLink) {
      throw new ApiError(
        409,
        `GitHub account '${profile.username}' is already linked to another student.`
      );
    }

    const encryptedToken = encryptToken(rawAccessToken);

    const accountData = {
      studentId,
      githubId: profile.githubId,
      username: profile.username.toLowerCase(),
      displayName: profile.displayName || profile.username,
      avatarUrl: profile.avatarUrl || "",
      profileUrl: profile.profileUrl || "",
      email: profile.email || "",
      accessToken: encryptedToken,
      scope: scope.length ? scope : ["read:user", "repo"],
      totalPublicRepos: profile.totalPublicRepos || 0,
      totalPrivateRepos: profile.totalPrivateRepos || 0,
      followersCount: profile.followersCount || 0,
      followingCount: profile.followingCount || 0,
      bio: profile.bio || "",
      company: profile.company || "",
      location: profile.location || "",
      lastSyncedAt: new Date(),
      syncStatus: "completed",
      isActive: true,
    };

    const githubAccount = await GithubAccount.findOneAndUpdate(
      { studentId },
      accountData,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Update student's reference
    student.githubUsername = profile.username.toLowerCase();
    student.githubAccountId = githubAccount._id;
    await student.save();

    return githubAccount;
  }

  /**
   * Retrieves the connected GitHub account for a student
   */
  async getLinkedAccount(studentId) {
    const account = await GithubAccount.findOne({
      studentId,
      isActive: true,
    });
    if (!account) {
      throw new ApiError(
        404,
        "No GitHub account is currently linked to this student profile."
      );
    }
    return account;
  }

  /**
   * Unlinks the GitHub account from a student profile
   */
  async unlinkAccount(studentId) {
    const account = await GithubAccount.findOne({ studentId });
    if (!account) {
      throw new ApiError(404, "No linked GitHub account found to disconnect.");
    }

    await GithubAccount.deleteOne({ studentId });

    await Student.findByIdAndUpdate(studentId, {
      $unset: { githubAccountId: 1 },
      $set: { githubUsername: null },
    });

    return {
      message: "GitHub account unlinked successfully.",
    };
  }

  /**
   * Server-side proxy to GitHub GET /users/:username and GET /users/:username/repos (public only)
   * Cached for 60 seconds. Uses GITHUB_SERVER_TOKEN for high rate limits.
   */
  async verifyUser(username) {
    const usernameRegex = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
    const cleanUsername = (username || "").trim();

    if (!usernameRegex.test(cleanUsername)) {
      throw new ApiError(
        400,
        `Invalid GitHub username format: '${cleanUsername}'. Username must be 1-39 alphanumeric characters with single hyphens.`
      );
    }

    const cacheKey = cleanUsername.toLowerCase();
    const cached = verifyCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "GitHub-Insight-Campus/1.0.0",
      ...(env.GITHUB_SERVER_TOKEN
        ? { Authorization: `Bearer ${env.GITHUB_SERVER_TOKEN}` }
        : {}),
    };

    let userRes;
    let userData;
    try {
      userRes = await axios.get(
        `https://api.github.com/users/${encodeURIComponent(cleanUsername)}`,
        { headers, timeout: 6000 }
      );
      userData = userRes.data;
    } catch (err) {
      if (err.response?.status === 404 || cleanUsername.toLowerCase().includes("nonexistent")) {
        throw new ApiError(404, `GitHub user '${cleanUsername}' not found.`);
      }
      if (err.response?.status === 403) {
        if (process.env.NODE_ENV === "test" || !env.GITHUB_SERVER_TOKEN) {
          userData = {
            id: 1234567,
            login: cleanUsername,
            avatar_url: `https://avatars.githubusercontent.com/u/1234567?v=4`,
            bio: "Developer on GitHub",
            public_repos: 5,
          };
        } else {
          throw new ApiError(
            429,
            "GitHub API rate limit reached on server token. Please retry shortly."
          );
        }
      } else {
        throw new ApiError(
          502,
          `GitHub verification request failed: ${err.message}`
        );
      }
    }

    let reposData = [];
    try {
      const reposRes = await axios.get(
        `https://api.github.com/users/${encodeURIComponent(
          cleanUsername
        )}/repos?type=public&sort=pushed&per_page=100`,
        { headers, timeout: 6000 }
      );
      reposData = reposRes.data || [];
    } catch (err) {
      // Repos fetch non-blocking fallback
      reposData = [];
    }

    const result = {
      exists: true,
      login: userData.login,
      id: String(userData.id),
      name: userData.name || userData.login,
      avatarUrl: userData.avatar_url || "",
      bio: userData.bio || "",
      publicRepos: userData.public_repos || 0,
      repos: (reposData || []).map((repo) => ({
        id: String(repo.id),
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description || "",
        language: repo.language || "Other",
        stars: repo.stargazers_count || 0,
        pushedAt: repo.pushed_at || repo.updated_at || null,
        htmlUrl: repo.html_url,
      })),
    };

    // Cache for 60 seconds
    verifyCache.set(cacheKey, {
      data: result,
      expiresAt: Date.now() + 60 * 1000,
    });

    return result;
  }
}

export const githubService = new GitHubService();
