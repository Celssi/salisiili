/** Slack mrkdwn auto-link: <http://host|label> or <http://host>. */
const SLACK_MRKDWN_LINK = /^<([^|>]+)(?:\|[^>]+)?>$/;

const MULTI_REGION_HOSTS: Record<string, string> = {
  eu: 'aiplatform.eu.rep.googleapis.com',
  us: 'aiplatform.us.rep.googleapis.com',
  global: 'aiplatform.googleapis.com',
};

/** Hosts the Vertex SDK builds for eu/us/global — Google rejects these. */
const INVALID_SDK_HOSTS: Record<string, string> = {
  'eu-aiplatform.googleapis.com': 'aiplatform.eu.rep.googleapis.com',
  'us-aiplatform.googleapis.com': 'aiplatform.us.rep.googleapis.com',
  'global-aiplatform.googleapis.com': 'aiplatform.googleapis.com',
};

/**
 * Normalize a Vertex location or apiEndpoint from env/config.
 * Strips Slack link markup, protocol, and path so the SDK gets a hostname.
 */
export function sanitizeVertexHostname(
  raw: string | undefined
): string | undefined {
  if (raw == null) return undefined;

  let value = raw.trim();
  if (!value) return undefined;

  const slackMatch = value.match(SLACK_MRKDWN_LINK);
  if (slackMatch) {
    value = slackMatch[1];
  }

  value = value.replace(/^https?:\/\//i, '');
  const host = value.split('/')[0]?.split('?')[0]?.trim();
  return host || undefined;
}

export function resolveVertexLocation(raw?: string): string {
  return sanitizeVertexHostname(raw) ?? 'eu';
}

/**
 * Hostname for VertexAI `apiEndpoint` (no protocol — the SDK prefixes https://).
 * Multi-region locations eu/us need REP hosts, not `{location}-aiplatform.googleapis.com`.
 */
export function resolveVertexApiEndpoint(
  location: string,
  override?: string
): string {
  const cleanedOverride = sanitizeVertexHostname(override);
  if (cleanedOverride) {
    return INVALID_SDK_HOSTS[cleanedOverride] ?? cleanedOverride;
  }

  const loc = resolveVertexLocation(location);
  return MULTI_REGION_HOSTS[loc] ?? `${loc}-aiplatform.googleapis.com`;
}
