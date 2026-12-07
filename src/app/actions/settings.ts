"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { seedDatabase } from "@/lib/seed";
import { AUTH_COOKIE } from "@/lib/auth";

export async function resetSampleData(confirmText: string) {
  if (confirmText !== "RESET") throw new Error("Type RESET to confirm.");
  await seedDatabase(prisma);
  revalidatePath("/", "layout");
}

export async function signOut() {
  (await cookies()).delete(AUTH_COOKIE);
  redirect("/login");
}

export async function setDemoLabels(on: boolean) {
  await prisma.setting.upsert({ where: { key: "demoLabels" }, create: { key: "demoLabels", value: on ? "1" : "0" }, update: { value: on ? "1" : "0" } });
  revalidatePath("/", "layout");
}
