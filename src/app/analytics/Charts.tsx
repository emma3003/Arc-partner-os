"use client";
import { Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AX = { fontSize: 11, fill: "#7A756A" };
const TT = { borderRadius: 12, border: "1px solid #DDD7CA", fontSize: 12 };

/** Horizontal bars, one per category. Each bar is labelled with its category name, so colour is never the only cue. */
export function CategoryRateChart({ data }: { data: { label: string; rate: number; yes: number; n: number; color: string; text: string }[] }) {
  return (
    <div style={{ height: 36 * data.length + 30 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 120, left: 8, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="#E6E1D6" />
          <XAxis type="number" domain={[0, 100]} unit="%" tick={AX} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="label" width={130} tick={{ ...AX, fill: "#4A4740" }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "#F2F0EC" }} contentStyle={TT} formatter={(v, _n, p) => [`${v}% (${p.payload.yes} of ${p.payload.n})`, "Replied"]} />
          <Bar
            dataKey="rate"
            radius={[0, 4, 4, 0]}
            maxBarSize={22}
            shape={(props: unknown) => {
              const p = props as { x: number; y: number; width: number; height: number; payload: { color: string } };
              return <rect x={p.x} y={p.y} width={Math.max(p.width, 2)} height={p.height} rx={4} fill={p.payload.color} />;
            }}
          >
            <LabelList dataKey="text" position="right" fontSize={11} fill="#4A4740" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthRateChart({ data }: { data: { label: string; rate: number; yes: number; n: number }[] }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E6E1D6" />
          <XAxis dataKey="label" tick={AX} axisLine={{ stroke: "#DDD7CA" }} tickLine={false} />
          <YAxis domain={[0, 100]} unit="%" tick={AX} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={TT} formatter={(v, _n, p) => [`${v}% (${p.payload.yes} of ${p.payload.n} messages)`, "Reply rate"]} />
          <Line dataKey="rate" stroke="#A24E2E" strokeWidth={2} dot={{ r: 4, fill: "#A24E2E", stroke: "#FBFAF7", strokeWidth: 2 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HeroWinChart({ data }: { data: { label: string; rate: number; yes: number; n: number; text: string }[] }) {
  return (
    <div style={{ height: 36 * data.length + 30 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 120, left: 8, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="#E6E1D6" />
          <XAxis type="number" domain={[0, 100]} unit="%" tick={AX} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="label" width={120} tick={{ ...AX, fill: "#4A4740" }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "#F2F0EC" }} contentStyle={TT} formatter={(v, _n, p) => [`${v}% (${p.payload.yes} of ${p.payload.n})`, "Signed"]} />
          <Bar dataKey="rate" fill="#A24E2E" radius={[0, 4, 4, 0]} maxBarSize={22} minPointSize={2}>
            <LabelList dataKey="text" position="right" fontSize={11} fill="#4A4740" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const monthLabel = (k: string) => {
  const [y, m] = k.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
};

export function MembershipChart({ data, launches }: { data: { month: string; attributed: number; unattributed: number }[]; launches: { month: string; name: string }[] }) {
  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 52, right: 16, left: -8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E6E1D6" />
          <XAxis dataKey="month" tickFormatter={monthLabel} tick={AX} axisLine={{ stroke: "#DDD7CA" }} tickLine={false} />
          <YAxis tick={AX} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "#F2F0EC" }} contentStyle={TT} labelFormatter={(l) => monthLabel(String(l))} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: "#4A4740" }} />
          <Bar dataKey="unattributed" name="Unattributed sign-ups" stackId="s" fill="#C9C1B1" stroke="#FBFAF7" strokeWidth={1} />
          <Bar dataKey="attributed" name="Partner-attributed sign-ups" stackId="s" fill="#A24E2E" stroke="#FBFAF7" strokeWidth={1} radius={[4, 4, 0, 0]} />
          {launches.map((l, i) => (
            <ReferenceLine
              key={l.name + l.month}
              x={l.month}
              stroke="#1B1A17"
              strokeDasharray="3 3"
              label={{ value: l.name, position: "top", fontSize: 10, fill: "#4A4740", dy: -(i % 3) * 14 }}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
