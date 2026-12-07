"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { EventType } from "@prisma/client";
import { addNewsItem, addNewsToCalendar, deleteEvent, deleteIdea, markNews, resetNewsLearning, saveEvent, saveIdea, saveKeywords, toggleIdea } from "@/app/actions/calendar";
import { EVENT_TYPES } from "@/lib/constants";
import type { Scored } from "@/lib/news";
import { fmtDate, toDateInput } from "@/lib/format";

type Ev = { id: string | null; title: string; date: string; endDate: string; type: EventType; location: string; url: string; notes: string; relatedPartnerId: string };

export function EventForm({ event, partners, closeHref }: { event: Ev; partners: { id: string; name: string }[]; closeHref: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form
      className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      action={(fd) =>
        start(async () => {
          await saveEvent(event.id, fd);
          router.push(closeHref);
        })
      }
    >
      <h2 className="text-lg sm:col-span-2 lg:col-span-4">{event.id ? "Edit event" : "New event"}</h2>
      <div className="sm:col-span-2">
        <label className="label">Title</label>
        <input name="title" required className="input" defaultValue={event.title} />
      </div>
      <div>
        <label className="label">Type</label>
        <select name="type" className="input" defaultValue={event.type}>
          {Object.entries(EVENT_TYPES).map(([k, t]) => (
            <option key={k} value={k}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Related partner</label>
        <select name="relatedPartnerId" className="input" defaultValue={event.relatedPartnerId}>
          <option value="">None</option>
          {partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Date</label>
        <input name="date" type="date" required className="input" defaultValue={event.date} />
      </div>
      <div>
        <label className="label">End date (optional)</label>
        <input name="endDate" type="date" className="input" defaultValue={event.endDate} />
      </div>
      <div>
        <label className="label">Location</label>
        <input name="location" className="input" defaultValue={event.location} />
      </div>
      <div>
        <label className="label">Link</label>
        <input name="url" type="url" className="input" defaultValue={event.url} />
      </div>
      <div className="sm:col-span-2 lg:col-span-4">
        <label className="label">Notes</label>
        <textarea name="notes" className="input min-h-16" defaultValue={event.notes} />
      </div>
      <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
        <button className="btn-primary" disabled={pending}>
          Save event
        </button>
        <Link className="btn-ghost" href={closeHref}>
          Cancel
        </Link>
        {event.id && (
          <button
            type="button"
            className="btn-ghost ml-auto text-bad"
            onClick={() => confirm("Delete this event?") && start(async () => (await deleteEvent(event.id!), router.push(closeHref)))}
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

export function NewsList({ unread, handled }: { unread: Scored[]; handled: Scored[] }) {
  const [showHandled, setShowHandled] = useState(false);
  const [adding, setAdding] = useState(false);
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button className="btn-secondary" onClick={() => setAdding(!adding)}>
          Add news item
        </button>
        <button className="btn-ghost text-xs" onClick={() => confirm("Forget everything the feed has learned from your ticks and crosses?") && start(async () => (await resetNewsLearning(), router.refresh()))}>
          Reset learning
        </button>
      </div>
      {adding && (
        <form
          className="card grid gap-3 sm:grid-cols-2"
          action={(fd) =>
            start(async () => {
              await addNewsItem(fd);
              setAdding(false);
              router.refresh();
            })
          }
        >
          <div className="sm:col-span-2">
            <label className="label">Headline</label>
            <input name="title" required className="input" />
          </div>
          <div>
            <label className="label">Source</label>
            <input name="source" className="input" />
          </div>
          <div>
            <label className="label">Link</label>
            <input name="url" type="url" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Topics (comma separated)</label>
            <input name="topics" className="input" placeholder="e.g. gyms, longevity" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isEventLike" /> It's an event
          </label>
          <div className="sm:col-span-2">
            <button className="btn-primary" disabled={pending}>
              Add
            </button>
          </div>
        </form>
      )}
      {unread.length === 0 && <p className="text-sm text-muted">All caught up.</p>}
      {unread.map((n) => (
        <NewsCard key={n.id} n={n} />
      ))}
      {handled.length > 0 && (
        <button className="btn-ghost -ml-3 text-xs" onClick={() => setShowHandled(!showHandled)}>
          {showHandled ? "Hide" : "Show"} {handled.length} ticked or crossed
        </button>
      )}
      {showHandled && handled.map((n) => <NewsCard key={n.id} n={n} />)}
    </div>
  );
}

function NewsCard({ n }: { n: Scored }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [cal, setCal] = useState(false);
  const [date, setDate] = useState(toDateInput(new Date(Date.now() + 14 * 86400000)));
  const [type, setType] = useState<EventType>("CONFERENCE");
  const mark = (s: "READ" | "NOT_RELEVANT" | "UNREAD") => start(async () => (await markNews(n.id, s), router.refresh()));
  const done = n.status !== "UNREAD";
  return (
    <div className={`card ${done ? "opacity-60" : ""} ${pending ? "animate-pulse" : ""}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted">
            {n.source} · {fmtDate(n.publishedAt)}
            {n.isEventLike && <span className="ml-2 rounded-full bg-panel px-2 py-0.5 text-[11px] text-ink">Event</span>}
          </div>
          <a href={n.url} target="_blank" rel="noreferrer" className="font-bold text-ink hover:text-accent">
            {n.title}
          </a>
          {n.summary && <p className="mt-1 text-sm">{n.summary}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {n.topics.map((t) => (
              <span key={t} className="rounded-full bg-bg px-2 py-0.5 text-[11px] text-body">
                {t}
              </span>
            ))}
            <span className="text-[11px] text-muted" title={n.reasons.join("; ") || "No matches"}>
              Relevance {n.score}
              {n.reasons.length ? ` · ${n.reasons.join("; ")}` : ""}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          {done ? (
            <button className="btn-ghost px-2 text-xs" onClick={() => mark("UNREAD")}>
              Undo
            </button>
          ) : (
            <>
              <button className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DDE8E2] text-ok hover:brightness-95" title="Relevant (mark read)" aria-label="Relevant" onClick={() => mark("READ")}>
                ✓
              </button>
              <button className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3E2DE] text-bad hover:brightness-95" title="Not relevant" aria-label="Not relevant" onClick={() => mark("NOT_RELEVANT")}>
                ✕
              </button>
            </>
          )}
        </div>
      </div>
      {n.isEventLike && (
        <div className="mt-3 border-t border-line pt-3">
          {cal ? (
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" className="input w-40" value={date} onChange={(e) => setDate(e.target.value)} />
              <select className="input w-44" value={type} onChange={(e) => setType(e.target.value as EventType)}>
                {Object.entries(EVENT_TYPES).map(([k, t]) => (
                  <option key={k} value={k}>
                    {t.label}
                  </option>
                ))}
              </select>
              <button className="btn-primary" disabled={pending} onClick={() => start(async () => (await addNewsToCalendar(n.id, date, type), setCal(false), router.refresh()))}>
                Add
              </button>
              <span className="text-xs text-muted">Check the real date on the source first.</span>
            </div>
          ) : (
            <button className="btn-secondary" onClick={() => setCal(true)}>
              Add to calendar
            </button>
          )}
        </div>
      )}
    </div>
  );
}

type Idea = { id: string; title: string; body: string | null; kind: string; done: boolean };

export function IdeasPanel({ ideas }: { ideas: Idea[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg">Community & marketing ideas</h2>
        <button className="btn-ghost px-2 text-xs" onClick={() => setOpen(!open)}>
          + Add
        </button>
      </div>
      {open && (
        <form
          className="space-y-2"
          action={(fd) =>
            start(async () => {
              await saveIdea(fd);
              setOpen(false);
              router.refresh();
            })
          }
        >
          <input name="title" required className="input" placeholder="Idea" />
          <textarea name="body" className="input min-h-14" placeholder="Details" />
          <select name="kind" className="input">
            <option value="COMMUNITY">Community</option>
            <option value="MARKETING">Marketing</option>
          </select>
          <button className="btn-primary" disabled={pending}>
            Save idea
          </button>
        </form>
      )}
      <ul className="space-y-2">
        {ideas.map((i) => (
          <li key={i.id} className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={i.done} onChange={(e) => start(async () => (await toggleIdea(i.id, e.target.checked), router.refresh()))} aria-label={`Done: ${i.title}`} />
            <div className="min-w-0 flex-1">
              <div className={`font-medium ${i.done ? "text-muted line-through" : "text-ink"}`}>
                {i.title} <span className="ml-1 rounded-full bg-panel px-2 py-0.5 text-[10px] font-normal text-body">{i.kind === "MARKETING" ? "Marketing" : "Community"}</span>
              </div>
              {i.body && <div className="text-xs text-muted">{i.body}</div>}
            </div>
            <button className="text-xs text-muted hover:text-bad" onClick={() => confirm("Delete this idea?") && start(async () => (await deleteIdea(i.id), router.refresh()))} aria-label="Delete idea">
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function KeywordsEditor({ keywords, weights }: { keywords: string[]; weights: [string, number][] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [text, setText] = useState(keywords.join(", "));
  return (
    <div className="card space-y-2">
      <h2 className="text-lg">What the feed looks for</h2>
      <label className="label">Keywords (comma separated)</label>
      <textarea className="input min-h-20" value={text} onChange={(e) => setText(e.target.value)} />
      {text !== keywords.join(", ") && (
        <button className="btn-secondary" disabled={pending} onClick={() => start(async () => (await saveKeywords(text), router.refresh()))}>
          Save keywords
        </button>
      )}
      <p className="text-xs text-muted">Also matched: names of partners in your pipeline and words from the active archetype.</p>
      {weights.length > 0 && (
        <div>
          <div className="label mt-2">Learned from your ticks and crosses</div>
          <div className="flex flex-wrap gap-1.5">
            {weights.map(([k, w]) => (
              <span key={k} className={`rounded-full px-2 py-0.5 text-[11px] ${w > 0 ? "bg-[#DDE8E2] text-ok" : "bg-[#F3E2DE] text-bad"}`}>
                {k.replace(/^topic:/, "").replace(/^source:/, "source: ")} {w > 0 ? "+" : ""}
                {w.toFixed(1)}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
