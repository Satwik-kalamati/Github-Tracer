import mongoose from "mongoose";

const technologySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Technology name is required"],
      unique: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      enum: [
        "language",
        "framework",
        "database",
        "devops",
        "library",
        "tool",
        "other",
      ],
      default: "language",
      index: true,
    },
    icon: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },
    aliases: {
      type: [String],
      default: [],
    },
    studentUsage: [
      {
        studentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Student",
          required: true,
        },
        repositoryIds: [
          {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Repository",
          },
        ],
        bytesCount: {
          type: Number,
          default: 0,
        },
        commitCount: {
          type: Number,
          default: 0,
        },
        proficiencyLevel: {
          type: String,
          enum: ["beginner", "intermediate", "advanced", "expert"],
          default: "beginner",
        },
        lastUsedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    totalRepositories: {
      type: Number,
      default: 0,
    },
    totalStudents: {
      type: Number,
      default: 0,
    },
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

technologySchema.index({ category: 1, name: 1 });
technologySchema.index({ "studentUsage.studentId": 1 });

export const Technology =
  mongoose.models.Technology ||
  mongoose.model("Technology", technologySchema);
