/** Simple single-user password gate. Disabled when APP_PASSWORD is empty. Works in edge + node. */
export const AUTH_COOKIE = "arc_session";

export async function sessionToken(password: string) {
  const data = new TextEncoder().encode(`arc-partner-os:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
