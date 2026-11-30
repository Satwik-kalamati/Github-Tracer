import { GithubAccount } from "../models/GithubAccount.js";
import { repositoryService } from "../modules/repositories/repositories.service.js";
import { logger } from "../utils/logger.js";

/**
 * Periodic reconciliation job: ensures all active student accounts are aligned with GitHub state
 */
export const runReconciliation = async () => {
  logger.info("Starting system-wide GitHub reconciliation job...");

  const accounts = await GithubAccount.find({ isActive: true });
  const results = {
    accountsProcessed: 0,
    totalReposSynced: 0,
    errors: [],
  };

  for (const account of accounts) {
    try {
      const res = await repositoryService.syncRepositories(account.studentId);
      results.accountsProcessed++;
      results.totalReposSynced += res.syncedCount;
    } catch (err) {
      results.errors.push({
        studentId: account.studentId,
        username: account.username,
        error: err.message,
      });
      logger.warn(
        `Reconciliation warning for ${account.username}: ${err.message}`
      );
    }
  }

  logger.info(
    `Reconciliation completed. Accounts processed: ${results.accountsProcessed}, Total Repos: ${results.totalReposSynced}`
  );

  return results;
};
