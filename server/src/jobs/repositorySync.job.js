import { Repository } from "../models/Repository.js";
import { commitService } from "../modules/commits/commits.service.js";
import { logger } from "../utils/logger.js";

/**
 * Synchronizes a single repository and its recent commit timeline
 */
export const runRepositorySync = async (repositoryId, options = {}) => {
  logger.info(`Starting repository sync job for repoId: ${repositoryId}`);

  const repository = await Repository.findById(repositoryId);
  if (!repository) {
    throw new Error(`Repository not found: ${repositoryId}`);
  }

  // Sync commits
  const commitResult = await commitService.syncCommitsForRepository(
    repositoryId,
    { role: "admin", _id: repository.studentId },
    options
  );

  logger.info(
    `Repository sync completed for ${repository.fullName}: ${commitResult.syncedCount} new/updated commits.`
  );

  return {
    repositoryId,
    repositoryName: repository.fullName,
    commitsSynced: commitResult.syncedCount,
  };
};
