export function getDiscordUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_DISCORD_URL?.trim();
  return url && url.startsWith("http") ? url : null;
}

export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}
