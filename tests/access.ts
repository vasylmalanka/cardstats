type Env = Record<string, string | undefined>;

/**
 * Headers that let the tests through the dashboard's Cloudflare Access login.
 * Empty until scripts/owner-access-wizard.sh has stored the service token.
 */
export function accessHeaders(env: Env): Record<string, string> {
  const id = env.CF_ACCESS_CLIENT_ID;
  const secret = env.CF_ACCESS_CLIENT_SECRET;
  if (!id && !secret) return {};
  if (!id || !secret) throw new Error(`${id ? "CF_ACCESS_CLIENT_SECRET" : "CF_ACCESS_CLIENT_ID"} is not set`);
  return { "CF-Access-Client-Id": id, "CF-Access-Client-Secret": secret };
}

/** Fetches a dashboard URL. A redirect to the login page is returned as is, so it fails the test as a 302. */
export const fetchDashboard = (url: string): Promise<Response> =>
  fetch(url, { headers: accessHeaders(process.env), redirect: "manual" });
