"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function SnapshotChart({ data }: { data: { date: string; members: number; redemptions: number }[] }) {
  if (!data.length) return <p className="text-sm text-muted">No snapshots yet.</p>;
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E6E1D6" />
          <XAxis dataKey="date" tickFormatter={fmt} tick={{ fontSize: 11, fill: "#7A756A" }} axisLine={{ stroke: "#DDD7CA" }} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#7A756A" }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: "#F2F0EC" }}
            labelFormatter={(l) => fmt(String(l))}
            formatter={(v) => [v, "Members acquired"]}
            contentStyle={{ borderRadius: 12, border: "1px solid #DDD7CA", fontSize: 12 }}
          />
          <Bar dataKey="members" fill="#A24E2E" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
