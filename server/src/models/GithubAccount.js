import mongoose from "mongoose";
import { decryptToken } from "../utils/encryptToken.js";

const githubAccountSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student reference is required"],
      unique: true,
      index: true,
    },
    githubId: {
      type: String,
      required: [true, "GitHub ID is required"],
      unique: true,
      index: true,
    },
    username: {
      type: String,
      required: [true, "GitHub username is required"],
      lowercase: true,
      trim: true,
      index: true,
    },
    displayName: {
      type: String,
      trim: true,
      default: "",
    },
    avatarUrl: {
      type: String,
      default: "",
    },
    profileUrl: {
      type: String,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    accessToken: {
      type: String,
      required: [true, "Encrypted access token is required"],
      select: false, // Never return in default queries
    },
    refreshToken: {
      type: String,
      default: null,
      select: false,
    },
    tokenExpiresAt: {
      type: Date,
      default: null,
    },
    scope: {
      type: [String],
      default: [],
    },
    installationId: {
      type: String,
      default: null,
    },
    totalPublicRepos: {
      type: Number,
      default: 0,
    },
    totalPrivateRepos: {
      type: Number,
      default: 0,
    },
    totalCommitContributions: {
      type: Number,
      default: 0,
    },
    totalPullRequestContributions: {
      type: Number,
      default: 0,
    },
    totalIssueContributions: {
      type: Number,
      default: 0,
    },
    totalPullRequestReviewContributions: {
      type: Number,
      default: 0,
    },
    totalContributions: {
      type: Number,
      default: 0,
    },
    followersCount: {
      type: Number,
      default: 0,
    },
    followingCount: {
      type: Number,
      default: 0,
    },
    bio: {
      type: String,
      default: "",
    },
    company: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      default: "",
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    syncStatus: {
      type: String,
      enum: ["idle", "syncing", "completed", "failed"],
      default: "idle",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.accessToken;
        delete ret.refreshToken;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(doc, ret) {
        delete ret.accessToken;
        delete ret.refreshToken;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Decrypt access token on demand
githubAccountSchema.methods.getDecryptedToken = function () {
  if (!this.accessToken) return null;
  return decryptToken(this.accessToken);
};

export const GithubAccount =
  mongoose.models.GithubAccount ||
  mongoose.model("GithubAccount", githubAccountSchema);
