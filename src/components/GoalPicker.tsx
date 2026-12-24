"use client";
import { SDGS, sdg, type SdgId } from "@/lib/catalog";
import { Icon } from "./icons";

/** One dropdown for the global goals. The phone's own list opens, so it is easy to read and to tap. */
export function GoalPicker({ goal, onPick, label, none, goals = SDGS, disabled }: { goal: SdgId | null; onPick: (g: SdgId | null) => void; label: string; none: string; goals?: readonly (typeof SDGS)[number][]; disabled?: boolean }) {
  const g = goal ? sdg(goal) : null;
  return (
    <div className="goalpick" data-on={Boolean(g)} style={{ "--c": g?.color } as React.CSSProperties}>
      <b aria-hidden="true">{g ? g.id : <Icon name="world" size={20} />}</b>
      <select aria-label={label} value={goal ?? ""} disabled={disabled} onChange={(e) => onPick(e.target.value ? (Number(e.target.value) as SdgId) : null)}>
        <option value="">{none}</option>
        {goals.map((x) => <option key={x.id} value={x.id}>{x.id}. {x.label}</option>)}
      </select>
      <span aria-hidden="true">{g ? g.label : none}</span><i aria-hidden="true" />
    </div>
  );
}
