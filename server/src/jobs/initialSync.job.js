import { syncStudentGitHub } from "../modules/github/github.sync.js";

/**
 * Executes full synchronization pipeline for a student's GitHub integration:
 * 1. Profile metrics
 * 2. 12-month contribution graph via GraphQL
 * 3. Public repositories
 * 4. Languages and Technology skills
 * 5. Commits for tracked repositories
 */
export const runInitialSync = async (studentId, options = {}) => {
  return syncStudentGitHub(studentId, options);
};
