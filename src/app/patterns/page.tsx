import { notFound } from "next/navigation";
import { Panel } from "@/components/kit";
import { TallyBar, Tried } from "@/components/bits";
import { SPICES } from "@/lib/catalog";
import { MIN_GROUP } from "@/lib/config";
import { canSeeMovement, movementView } from "@/lib/service";
import { pageUser } from "@/lib/session";

export const metadata = { title: "Patterns" };

type Group = { label: string; people: string; spices: { id: string; share: number }[] };

function Table({ title, rows, hidden }: { title: string; rows: Group[]; hidden: number }) {
  if (!rows.length && !hidden) return null;
  return (
    <section><h2>{title}</h2>
      {rows.length > 0 && <div className="scroll"><table><thead><tr><th scope="col">Group</th><th scope="col">People</th>{SPICES.map((s) => <th scope="col" key={s.id}>{s.label}</th>)}</tr></thead>
        <tbody>{rows.map((g) => <tr key={g.label}><th scope="row">{g.label}</th><td>{g.people}</td>{g.spices.map((s) => <td key={s.id} className="heat" style={{ "--v": s.share / 100 } as React.CSSProperties}>{s.share}%</td>)}</tr>)}</tbody></table></div>}
      {hidden > 0 && <p className="fine">{hidden === 1 ? "1 group is" : `${hidden} groups are`} hidden, because fewer than {MIN_GROUP} people are in it.</p>}
    </section>
  );
}

export default async function Page() {
  const u = await pageUser();
  if (!canSeeMovement(u)) notFound();
  const v = await movementView(u);
  return (
    <Panel size="wide">
      <h1>Patterns{v.scope ? ` in ${v.scope}` : ""}</h1>
      <p>Which experiences go with which kinds of learning, in what Scouts chose to share. {v.patrols} {v.patrols === 1 ? "patrol" : "patrols"} in {v.groups} Scout {v.groups === 1 ? "group" : "groups"}, {v.published} published {v.published === 1 ? "activity" : "activities"}.</p>
      {v.tried.length > 0 && <section className="card"><h2>What worked, and what didn&apos;t</h2><TallyBar t={v.tally} /><Tried topics={v.tried} /></section>}
      {v.overall ? <Table title="All shared reflections" rows={[v.overall]} hidden={0} /> : <section className="card"><h2>Not enough reflections yet</h2><p>Patterns appear once at least {MIN_GROUP} people have shared a reflection. This protects the first few.</p></section>}
      <Table title="By kind of activity" rows={v.byKind.shown} hidden={v.byKind.hidden} />
      <Table title="By age range" rows={v.byAge.shown} hidden={v.byAge.hidden} />
      <Table title="By country" rows={v.byCountry.shown} hidden={v.byCountry.hidden} />
      <section className="prose"><h2>How to read this</h2><p>Each number is the share of reflections in which a dimension came up, rounded to the nearest 10. These are Scouts&apos; own accounts. They show what goes together, not what causes what, and people who share may differ from people who don&apos;t.</p></section>
    </Panel>
  );
}
