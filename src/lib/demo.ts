import "server-only";
import { prisma } from "./db";

/**
 * Prototype labels are on unless turned off in Settings. Loading the demo data turns them back on.
 * They mark the site banner and partner update files as illustrative.
 */
export async function demoLabelsOn() {
  const s = await prisma.setting.findUnique({ where: { key: "demoLabels" } }).catch(() => null);
  return s?.value !== "0";
}
