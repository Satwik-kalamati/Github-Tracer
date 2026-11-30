import { env } from "./env.js";

export const githubConfig = Object.freeze({
  clientId: env.GITHUB_CLIENT_ID,
  clientSecret: env.GITHUB_CLIENT_SECRET,
  appId: env.GITHUB_APP_ID,
  privateKey: env.GITHUB_APP_PRIVATE_KEY,
  webhookSecret: env.GITHUB_WEBHOOK_SECRET,
  scopes: ["read:user", "user:email", "repo", "read:org"],

  /**
   * Generates the GitHub OAuth authorization URL
   * @param {string} state - Random CSRF state token
   * @param {string} redirectUri - Optional override redirect URI
   */
  getOAuthUrl(state = "", redirectUri = "") {
    const baseUrl = "https://github.com/login/oauth/authorize";
    const params = new URLSearchParams({
      client_id: this.clientId,
      scope: this.scopes.join(" "),
      ...(state ? { state } : {}),
      ...(redirectUri ? { redirect_uri: redirectUri } : {}),
    });
    return `${baseUrl}?${params.toString()}`;
  },
});
