import mongoose from "mongoose";

const contributionSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student reference is required"],
      index: true,
    },
    // Alias reference for unified query support
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      index: true,
    },
    githubAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GithubAccount",
      required: false,
      default: null,
      index: true,
    },
    date: {
      type: Date,
      required: [true, "Contribution date is required"],
      index: true,
    },
    dateString: {
      type: String,
      required: [true, "Date string (YYYY-MM-DD) is required"],
      index: true,
    },
    commitCount: {
      type: Number,
      default: 0,
    },
    commitsCount: {
      type: Number,
      default: 0,
    },
    pullRequestCount: {
      type: Number,
      default: 0,
    },
    prsCreated: {
      type: Number,
      default: 0,
    },
    prsMerged: {
      type: Number,
      default: 0,
    },
    issueCount: {
      type: Number,
      default: 0,
    },
    issuesCreated: {
      type: Number,
      default: 0,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    reviewsDone: {
      type: Number,
      default: 0,
    },
    totalContributions: {
      type: Number,
      default: 0,
      index: true,
    },
    level: {
      type: Number,
      default: 0,
      min: 0,
      max: 4,
    },
    linesAdded: {
      type: Number,
      default: 0,
    },
    linesDeleted: {
      type: Number,
      default: 0,
    },
    activeHours: {
      type: [Number],
      default: [],
    },
    repositories: [
      {
        repositoryId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Repository",
        },
        name: String,
        count: Number,
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Synchronize duplicate/alias fields before saving
contributionSchema.pre("save", function () {
  if (this.studentId && !this.student) this.student = this.studentId;
  if (this.student && !this.studentId) this.studentId = this.student;

  if (this.commitCount !== undefined && (!this.commitsCount || this.commitsCount === 0)) {
    this.commitsCount = this.commitCount;
  }
  if (this.commitsCount !== undefined && (!this.commitCount || this.commitCount === 0)) {
    this.commitCount = this.commitsCount;
  }

  if (this.pullRequestCount !== undefined && (!this.prsCreated || this.prsCreated === 0)) {
    this.prsCreated = this.pullRequestCount;
  }
  if (this.prsCreated !== undefined && (!this.pullRequestCount || this.pullRequestCount === 0)) {
    this.pullRequestCount = this.prsCreated;
  }

  if (this.issueCount !== undefined && (!this.issuesCreated || this.issuesCreated === 0)) {
    this.issuesCreated = this.issueCount;
  }
  if (this.issuesCreated !== undefined && (!this.issueCount || this.issueCount === 0)) {
    this.issueCount = this.issuesCreated;
  }

  if (this.reviewCount !== undefined && (!this.reviewsDone || this.reviewsDone === 0)) {
    this.reviewsDone = this.reviewCount;
  }
  if (this.reviewsDone !== undefined && (!this.reviewCount || this.reviewCount === 0)) {
    this.reviewCount = this.reviewsDone;
  }
});

// Compound index to guarantee uniqueness per student per day
contributionSchema.index({ studentId: 1, dateString: 1 }, { unique: true });
contributionSchema.index({ studentId: 1, date: -1 });
contributionSchema.index({ student: 1, date: -1 });
contributionSchema.index({ date: -1, totalContributions: -1 });

export const Contribution =
  mongoose.models.Contribution ||
  mongoose.model("Contribution", contributionSchema);

export default Contribution;
