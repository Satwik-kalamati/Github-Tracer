import { Technology } from "../../models/Technology.js";
import { Repository } from "../../models/Repository.js";
import { Student } from "../../models/Student.js";
import { Commit } from "../../models/Commit.js";
import { Contribution } from "../../models/Contribution.js";
import { ApiError } from "../../utils/ApiError.js";

// Canonical catalog classifying skills and keywords into industry categories
const TECH_CATALOG = [
  // Languages
  { name: "TypeScript", category: "language", aliases: ["ts"] },
  { name: "JavaScript", category: "language", aliases: ["js", "node", "nodejs"] },
  { name: "Python", category: "language", aliases: ["py", "python3"] },
  { name: "Rust", category: "language", aliases: ["rs", "cargo"] },
  { name: "C++", category: "language", aliases: ["cpp", "cplusplus"] },
  { name: "Go", category: "language", aliases: ["golang"] },
  { name: "Java", category: "language", aliases: ["jvm"] },
  { name: "C", category: "language", aliases: [] },
  { name: "Kotlin", category: "language", aliases: [] },
  { name: "Swift", category: "language", aliases: [] },

  // Frameworks
  { name: "React", category: "framework", aliases: ["reactjs", "react.js"] },
  { name: "Next.js", category: "framework", aliases: ["nextjs"] },
  { name: "Express", category: "framework", aliases: ["expressjs"] },
  { name: "Node.js", category: "framework", aliases: ["node"] },
  { name: "Django", category: "framework", aliases: [] },
  { name: "FastAPI", category: "framework", aliases: [] },
  { name: "Flask", category: "framework", aliases: [] },
  { name: "Spring Boot", category: "framework", aliases: ["spring"] },
  { name: "Vue", category: "framework", aliases: ["vuejs"] },

  // Databases
  { name: "MongoDB", category: "database", aliases: ["mongo", "mongoose"] },
  { name: "PostgreSQL", category: "database", aliases: ["postgres"] },
  { name: "Redis", category: "database", aliases: ["ioredis"] },
  { name: "MySQL", category: "database", aliases: [] },
  { name: "SQLite", category: "database", aliases: [] },

  // DevOps & Tools
  { name: "Docker", category: "devops", aliases: ["dockerfile", "container"] },
  { name: "Kubernetes", category: "devops", aliases: ["k8s"] },
  { name: "GitHub Actions", category: "devops", aliases: ["ci/cd", "workflows"] },
  { name: "Linux", category: "tool", aliases: ["unix", "bash", "shell"] },
  { name: "Git", category: "tool", aliases: ["version-control"] },
];

export class TechnologiesService {
  /**
   * Automatically detects and indexes technologies from a student's repositories
   */
  async detectTechnologies(studentId) {
    const student = await Student.findById(studentId);
    if (!student) {
      throw new ApiError(404, "Student not found.");
    }

    const repositories = await Repository.find({ studentId }).lean();
    if (!repositories.length) {
      return { detectedCount: 0, technologies: [] };
    }

    const detectedMap = new Map();

    for (const repo of repositories) {
      const candidates = new Set();

      // Primary Language
      if (repo.primaryLanguage && repo.primaryLanguage !== "Unknown") {
        candidates.add(repo.primaryLanguage);
      }

      // Languages breakdown
      if (repo.languages && repo.languages.length) {
        repo.languages.forEach((l) => candidates.add(l.name));
      }

      // Topics & Tags
      if (repo.topics && repo.topics.length) {
        repo.topics.forEach((t) => candidates.add(t));
      }

      // Description keywords search
      const descLower = (repo.description || "").toLowerCase();
      const nameLower = repo.name.toLowerCase();

      for (const item of TECH_CATALOG) {
        const matchesName =
          descLower.includes(item.name.toLowerCase()) ||
          nameLower.includes(item.name.toLowerCase());
        const matchesAlias = item.aliases.some(
          (a) => descLower.includes(a) || nameLower.includes(a)
        );

        if (matchesName || matchesAlias) {
          candidates.add(item.name);
        }
      }

      // Aggregate candidates for this student
      for (const techName of candidates) {
        const catalogEntry = TECH_CATALOG.find(
          (c) =>
            c.name.toLowerCase() === techName.toLowerCase() ||
            c.aliases.includes(techName.toLowerCase())
        );

        const standardName = catalogEntry ? catalogEntry.name : techName;
        const category = catalogEntry ? catalogEntry.category : "other";

        if (!detectedMap.has(standardName)) {
          detectedMap.set(standardName, {
            name: standardName,
            category,
            repositoryIds: [],
            lastUsedAt: repo.pushedAt || new Date(),
          });
        }

        const entry = detectedMap.get(standardName);
        if (!entry.repositoryIds.some((id) => id.equals(repo._id))) {
          entry.repositoryIds.push(repo._id);
        }
        if (repo.pushedAt && repo.pushedAt > entry.lastUsedAt) {
          entry.lastUsedAt = repo.pushedAt;
        }
      }
    }

    // Persist to Technology collection
    const savedTechnologies = [];
    for (const [name, techData] of detectedMap.entries()) {
      const repoCount = techData.repositoryIds.length;
      let proficiency = "beginner";
      if (repoCount >= 5) proficiency = "expert";
      else if (repoCount >= 3) proficiency = "advanced";
      else if (repoCount >= 2) proficiency = "intermediate";

      const usageRecord = {
        studentId,
        repositoryIds: techData.repositoryIds,
        proficiencyLevel: proficiency,
        lastUsedAt: techData.lastUsedAt,
      };

      // Upsert Technology document
      let techDoc = await Technology.findOne({ name });
      if (!techDoc) {
        techDoc = new Technology({
          name,
          category: techData.category,
          studentUsage: [usageRecord],
          totalRepositories: repoCount,
          totalStudents: 1,
        });
      } else {
        const existingUsageIdx = techDoc.studentUsage.findIndex((u) =>
          u.studentId.equals(studentId)
        );

        if (existingUsageIdx >= 0) {
          techDoc.studentUsage[existingUsageIdx] = usageRecord;
        } else {
          techDoc.studentUsage.push(usageRecord);
        }

        techDoc.totalStudents = techDoc.studentUsage.length;
        techDoc.totalRepositories = new Set(
          techDoc.studentUsage.flatMap((u) => u.repositoryIds.map(String))
        ).size;
      }

      await techDoc.save();
      savedTechnologies.push({
        name,
        category: techData.category,
        proficiency,
        repositoryCount: repoCount,
        lastUsedAt: techData.lastUsedAt,
      });
    }

    return {
      studentId,
      detectedCount: savedTechnologies.length,
      technologies: savedTechnologies,
    };
  }

  /**
   * Retrieves a student's detected skill matrix
   */
  async getStudentTechnologies(studentId, requester) {
    if (requester.role === "student" && !requester._id.equals(studentId)) {
      throw new ApiError(
        403,
        "Access forbidden: You can only view your own technology matrix."
      );
    }

    // Auto-detect if none indexed yet
    const existing = await Technology.find({
      "studentUsage.studentId": studentId,
    }).lean();

    if (!existing.length) {
      await this.detectTechnologies(studentId);
    }

    const techRecords = await Technology.find({
      "studentUsage.studentId": studentId,
    }).lean();

    const skills = techRecords.map((t) => {
      const usage = t.studentUsage.find((u) => String(u.studentId) === String(studentId));
      return {
        name: t.name,
        category: t.category,
        proficiency: usage?.proficiencyLevel || "beginner",
        repositoryCount: usage?.repositoryIds?.length || 1,
        lastUsedAt: usage?.lastUsedAt || null,
      };
    });

    // Group by category
    const categorized = {
      languages: skills.filter((s) => s.category === "language"),
      frameworks: skills.filter((s) => s.category === "framework"),
      databases: skills.filter((s) => s.category === "database"),
      devops: skills.filter((s) => s.category === "devops" || s.category === "tool"),
    };

    return {
      studentId,
      totalSkillsDetected: skills.length,
      skills,
      categorized,
    };
  }

  /**
   * Extensible hook for AI-generated developer profile insights
   * Generates deep heuristic evaluations or integrates with LLM APIs
   */
  async generateAIInsights(studentId, requester) {
    if (requester.role === "student" && !requester._id.equals(studentId)) {
      throw new ApiError(
        403,
        "Access forbidden: You can only view your own developer insights."
      );
    }

    const [student, techData, commitCount, repoCount, activeDays] =
      await Promise.all([
        Student.findById(studentId).lean(),
        this.getStudentTechnologies(studentId, requester),
        Commit.countDocuments({ studentId }),
        Repository.countDocuments({ studentId }),
        Contribution.countDocuments({
          studentId,
          totalContributions: { $gt: 0 },
        }),
      ]);

    if (!student) {
      throw new ApiError(404, "Student not found.");
    }

    const languages = techData.categorized.languages.map((l) => l.name);
    const frameworks = techData.categorized.frameworks.map((f) => f.name);
    const databases = techData.categorized.databases.map((d) => d.name);

    // AI Heuristic Generation Engine
    const strengths = [];
    const recommendations = [];
    const recommendedNextSkills = [];

    // Language proficiency analysis
    if (languages.includes("Rust") || languages.includes("C++")) {
      strengths.push(
        "Demonstrates solid systems-level programming fundamentals with high-performance languages (Rust/C++)."
      );
    }
    if (languages.includes("TypeScript") && frameworks.includes("React")) {
      strengths.push(
        "Strong modern full-stack web capabilities utilizing strict typing and component architectures."
      );
    }
    if (languages.includes("Python")) {
      strengths.push(
        "Strong versatility in algorithmic computing and backend automation with Python."
      );
    }
    if (strengths.length === 0) {
      strengths.push(
        "Consistent foundation in core computer science programming."
      );
    }

    // Workflow consistency analysis
    let consistencyRating = "Good";
    if (activeDays >= 20) consistencyRating = "Exceptional";
    else if (activeDays >= 10) consistencyRating = "Steady";
    else consistencyRating = "Needs Improvement";

    // Next skill suggestions for industry readiness
    if (languages.includes("TypeScript") && !databases.includes("Redis")) {
      recommendedNextSkills.push({
        skill: "Redis",
        reason: "Adding in-memory caching and message broker skills will round out your backend stack for high-scale systems.",
      });
    }
    if (languages.length > 0 && !techData.categorized.devops.some((d) => d.name === "Docker")) {
      recommendedNextSkills.push({
        skill: "Docker",
        reason: "Containerizing your applications is a critical prerequisite for campus placement and production engineering.",
      });
    }
    if (languages.includes("Python") && !frameworks.includes("FastAPI")) {
      recommendedNextSkills.push({
        skill: "FastAPI",
        reason: "High-performance asynchronous REST APIs in Python are in high demand for modern cloud services.",
      });
    }
    if (recommendedNextSkills.length === 0) {
      recommendedNextSkills.push({
        skill: "Kubernetes & Microservices",
        reason: "Scale your architecture from monolithic services to distributed clusters.",
      });
    }

    // Actionable tips
    recommendations.push(
      "Maintain active commit streaks by committing small, incremental modular changes rather than large batched commits."
    );
    if (commitCount > 0 && commitCount / (repoCount || 1) < 5) {
      recommendations.push(
        "Deepen your commit depth per repository to showcase long-term feature lifecycle maintenance to campus recruiters."
      );
    }
    recommendations.push(
      "Ensure all repositories contain comprehensive README documentation with architectural flowcharts and live demo links."
    );

    const insightPayload = {
      studentId,
      developerArchetype:
        languages.includes("Rust") || languages.includes("C++")
          ? "Systems & Backend Architect"
          : languages.includes("TypeScript") || languages.includes("React")
          ? "Full-Stack Software Engineer"
          : "Generalist Software Developer",
      overallScore: Math.min(
        100,
        Math.round(commitCount * 2 + activeDays * 3 + techData.totalSkillsDetected * 5)
      ),
      consistencyRating,
      strengths,
      recommendedNextSkills,
      recommendations,
      generatedAt: new Date().toISOString(),
      provider: "Antigravity-AI-Engine-v1",
    };

    return insightPayload;
  }

  /**
   * Lists all cataloged technologies with pagination
   */
  async getAllTechnologies({ category, search, page = 1, limit = 20 }) {
    const query = {};
    if (category) query.category = category;
    if (search) query.name = { $regex: search, $options: "i" };

    const currentPage = Math.max(1, parseInt(page, 10));
    const perPage = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (currentPage - 1) * perPage;

    const [technologies, totalCount] = await Promise.all([
      Technology.find(query)
        .sort({ totalStudents: -1, name: 1 })
        .skip(skip)
        .limit(perPage)
        .lean(),
      Technology.countDocuments(query),
    ]);

    const totalPages = Math.ceil(totalCount / perPage) || 1;

    return {
      technologies,
      pagination: {
        page: currentPage,
        limit: perPage,
        totalCount,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPrevPage: currentPage > 1,
      },
    };
  }
}

export const technologiesService = new TechnologiesService();
