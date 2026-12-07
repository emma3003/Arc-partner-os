"use server";
import { revalidatePath } from "next/cache";
import type { EventType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { LEARN_RATE, scoreNews } from "@/lib/news";
import { getNewsContext } from "@/lib/newsContext";

const refresh = () => {
  revalidatePath("/calendar");
  revalidatePath("/");
};

export async function saveEvent(id: string | null, fd: FormData) {
  const data = {
    title: String(fd.get("title") || "Untitled event"),
    date: new Date(String(fd.get("date"))),
    endDate: fd.get("endDate") ? new Date(String(fd.get("endDate"))) : null,
    type: String(fd.get("type")) as EventType,
    location: (fd.get("location") as string) || null,
    url: (fd.get("url") as string) || null,
    notes: (fd.get("notes") as string) || null,
    relatedPartnerId: (fd.get("relatedPartnerId") as string) || null,
  };
  if (id) await prisma.event.update({ where: { id }, data });
  else await prisma.event.create({ data });
  refresh();
}

export async function deleteEvent(id: string) {
  await prisma.event.delete({ where: { id } });
  refresh();
}

async function rescoreUnread() {
  const ctx = await getNewsContext();
  const items = await prisma.newsItem.findMany({ where: { status: "UNREAD" } });
  await prisma.$transaction(items.map((i) => prisma.newsItem.update({ where: { id: i.id }, data: { relevanceScore: scoreNews(i, ctx).score } })));
}

/** Tick = relevant (topics and source go up), cross = not relevant (they go down). Unread items are re-ranked. */
export async function markNews(id: string, status: "READ" | "NOT_RELEVANT" | "UNREAD") {
  const item = await prisma.newsItem.update({ where: { id }, data: { status } });
  if (status !== "UNREAD") {
    const delta = status === "READ" ? LEARN_RATE : -LEARN_RATE;
    const keys = [...item.topics.map((t) => ["topic", t.toLowerCase()]), ["source", item.source.toLowerCase()]];
    for (const [kind, key] of keys) {
      await prisma.newsWeight.upsert({ where: { kind_key: { kind, key } }, create: { kind, key, weight: delta * (kind === "source" ? 0.5 : 1) }, update: { weight: { increment: delta * (kind === "source" ? 0.5 : 1) } } });
    }
  }
  await rescoreUnread();
  refresh();
}

export async function resetNewsLearning() {
  await prisma.newsWeight.deleteMany();
  await prisma.newsItem.updateMany({ data: { status: "UNREAD" } });
  await rescoreUnread();
  refresh();
}

export async function saveKeywords(text: string) {
  const list = text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  await prisma.setting.upsert({ where: { key: "newsKeywords" }, create: { key: "newsKeywords", value: JSON.stringify(list) }, update: { value: JSON.stringify(list) } });
  await rescoreUnread();
  refresh();
}

export async function addNewsToCalendar(id: string, date: string, type: EventType) {
  const n = await prisma.newsItem.findUniqueOrThrow({ where: { id } });
  await prisma.event.create({ data: { title: n.title, date: new Date(date), type, url: n.url, notes: `From news: ${n.source}` } });
  refresh();
}

export async function addNewsItem(fd: FormData) {
  const title = String(fd.get("title") || "").trim();
  if (!title) return;
  const url = String(fd.get("url") || "").trim() || `https://example.com/manual/${Date.now()}`;
  await prisma.newsItem.create({
    data: {
      title,
      url,
      source: String(fd.get("source") || "Manual"),
      publishedAt: new Date(),
      summary: (fd.get("summary") as string) || null,
      topics: String(fd.get("topics") || "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
      isEventLike: fd.get("isEventLike") === "on",
    },
  });
  await rescoreUnread();
  refresh();
}

export async function saveIdea(fd: FormData) {
  const title = String(fd.get("title") || "").trim();
  if (!title) return;
  await prisma.idea.create({ data: { title, body: (fd.get("body") as string) || null, kind: String(fd.get("kind") || "COMMUNITY") } });
  refresh();
}

export async function toggleIdea(id: string, done: boolean) {
  await prisma.idea.update({ where: { id }, data: { done } });
  refresh();
}

export async function deleteIdea(id: string) {
  await prisma.idea.delete({ where: { id } });
  refresh();
}
