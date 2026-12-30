type Env = Record<string, string | undefined>;

export function accessHeaders(env: Env): Record<string, string> {
  const id = env.CF_ACCESS_CLIENT_ID;
  const secret = env.CF_ACCESS_CLIENT_SECRET;
  if (!id && !secret) return {};
  if (!id || !secret) throw new Error(`${id ? "CF_ACCESS_CLIENT_SECRET" : "CF_ACCESS_CLIENT_ID"} is not set`);
  return { "CF-Access-Client-Id": id, "CF-Access-Client-Secret": secret };
}

export const fetchDashboard = (url: string): Promise<Response> =>
  fetch(url, { headers: accessHeaders(process.env), redirect: "manual" });
