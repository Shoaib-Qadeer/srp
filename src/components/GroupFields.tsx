"use client";

export interface GroupName { name: string; city: string; country: string }
interface Value { group: string; city: string; country: string }

/** Country, city and Scout group. Known names are offered, so that a group is not added twice. */
export function GroupFields<T extends Value>({ value, set, groups, countries }: { value: T; set: (v: T) => void; groups: GroupName[]; countries: string[] }) {
  const here = groups.filter((g) => g.country === value.country);
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const names = here.filter((g) => same(g.city, value.city));
  return <>
    <label className="field"><span>Country</span><select value={value.country} onChange={(e) => set({ ...value, country: e.target.value })} required><option value="">Choose</option>{countries.map((c) => <option key={c}>{c}</option>)}</select></label>
    <label className="field"><span>City or town</span><input list="cities" value={value.city} onChange={(e) => set({ ...value, city: e.target.value })} maxLength={60} minLength={2} required placeholder="Paris" /></label>
    <datalist id="cities">{[...new Set(here.map((g) => g.city))].map((c) => <option key={c} value={c} />)}</datalist>
    <label className="field"><span>Scout group</span><input list="groups" value={value.group} onChange={(e) => set({ ...value, group: e.target.value })} maxLength={80} minLength={2} required placeholder="The local group your patrol belongs to" /></label>
    <datalist id="groups">{names.map((g) => <option key={g.name} value={g.name} />)}</datalist>
    {names.length > 0 && !names.some((g) => same(g.name, value.group)) && <div className="starters" aria-label="Groups in this city">{names.slice(0, 5).map((g) => <button type="button" key={g.name} onClick={() => set({ ...value, group: g.name, city: g.city })}>{g.name}</button>)}</div>}
  </>;
}
