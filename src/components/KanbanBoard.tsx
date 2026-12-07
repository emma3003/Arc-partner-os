"use client";
import { DndContext, pointerWithin, rectIntersection, type CollisionDetection, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import type { PartnerCategory, Stage } from "@prisma/client";
import { CATEGORIES, STAGES } from "@/lib/constants";
import { moveStage } from "@/app/actions/partners";

const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

export type BoardCard = { id: string; name: string; category: PartnerCategory; stage: Stage; fitScore: number; nextStep: string | null };

export function KanbanBoard({ cards, columns }: { cards: BoardCard[]; columns: Stage[] }) {
  const [, start] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(cards, (state, m: { id: string; stage: Stage }) =>
    state.map((c) => (c.id === m.id ? { ...c, stage: m.stage } : c)),
  );
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  );

  function onDragEnd(e: DragEndEvent) {
    const stage = e.over?.id as Stage | undefined;
    const id = String(e.active.id);
    if (!stage) return;
    const card = optimistic.find((c) => c.id === id);
    if (!card || card.stage === stage) return;
    start(async () => {
      setOptimistic({ id, stage });
      await moveStage(id, stage);
    });
  }

  return (
    <DndContext sensors={sensors} collisionDetection={collision} onDragEnd={onDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {columns.map((col) => (
          <Column key={col} stage={col} cards={optimistic.filter((c) => c.stage === col)} />
        ))}
      </div>
    </DndContext>
  );
}

function Column({ stage, cards }: { stage: Stage; cards: BoardCard[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div ref={setNodeRef} className={`flex min-w-[190px] flex-1 flex-col rounded-[16px] p-2 transition-colors ${isOver ? "bg-[#DCD6C9]" : "bg-panel"}`}>
      <div className="flex items-center justify-between px-2 py-1.5">
        <span className="text-sm font-bold text-ink">{STAGES[stage].label}</span>
        <span className="text-xs text-muted">{cards.length}</span>
      </div>
      <div className="flex min-h-24 flex-col gap-2">
        {cards.map((c) => (
          <Card key={c.id} card={c} />
        ))}
      </div>
    </div>
  );
}

function Card({ card }: { card: BoardCard }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: card.id });
  const cat = CATEGORIES[card.category];
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={{ transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : undefined, borderLeftColor: cat.color }}
      className={`touch-manipulation select-none rounded-xl border-l-4 bg-card p-3 ${isDragging ? "z-50 opacity-80 shadow-md" : ""}`}
    >
      <Link href={`/sourcing/${card.id}`} className="block text-sm font-medium text-ink hover:text-accent" onPointerDown={(e) => e.stopPropagation()}>
        {card.name}
      </Link>
      <div className="mt-1 flex items-center justify-between">
        <span className="text-[11px] font-medium" style={{ color: cat.color }}>
          {cat.label}
        </span>
        <span className="text-[11px] text-muted">Fit {card.fitScore.toFixed(1)}</span>
      </div>
      {card.nextStep && <div className="mt-1.5 line-clamp-2 text-xs text-muted">→ {card.nextStep}</div>}
    </div>
  );
}
