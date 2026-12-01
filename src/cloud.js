import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = url && anonKey ? createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
}) : null;

const now = () => new Date().toISOString();
function toRows(data, userId) {
  const rows = [];
  const add = (type, id, date, payload) => rows.push({
    user_id: userId, record_type: type, record_id: String(id),
    record_date: date || null, payload, updated_at: now(), deleted_at: null
  });
  add("profile", "profile", null, { profile: data.profile, targets: data.targets });
  for (const m of data.meals || []) add("meal", m.id, m.date, m);
  for (const w of data.weights || []) {
    const id = w.id || `${w.date}-${w.weight}`;
    add("weight", id, w.date, { ...w, id });
  }
  for (const a of data.activities || []) add("activity", a.id, a.date, a);
  add("water", new Date().toISOString().slice(0,10), new Date().toISOString().slice(0,10), { amount: data.water || 0 });
  return rows;
}
export async function syncUserData(userId, localData) {
  if (!supabase) throw new Error("ยังไม่ได้ตั้งค่า Supabase URL และ Anon Key");
  const rows = toRows(localData, userId);
  const { error: upsertError } = await supabase.from("user_records")
    .upsert(rows, { onConflict: "user_id,record_type,record_id" });
  if (upsertError) throw upsertError;
  const { data: remote, error } = await supabase.from("user_records")
    .select("record_type,record_id,payload,updated_at,deleted_at")
    .eq("user_id", userId);
  if (error) throw error;
  const merged = { ...localData, meals: [...(localData.meals || [])], weights: [...(localData.weights || [])], activities: [...(localData.activities || [])] };
  const replaceById = (arr, item) => {
    const id = String(item.id);
    const i = arr.findIndex(x => String(x.id) === id);
    if (i < 0) arr.push(item); else arr[i] = item;
  };
  for (const row of remote || []) {
    if (row.deleted_at) continue;
    const p = row.payload || {};
    if (row.record_type === "profile") {
      merged.profile = p.profile || merged.profile;
      merged.targets = p.targets || merged.targets;
    } else if (row.record_type === "meal") replaceById(merged.meals, p);
    else if (row.record_type === "weight") replaceById(merged.weights, p);
    else if (row.record_type === "activity") replaceById(merged.activities, p);
    else if (row.record_type === "water" && row.record_date === new Date().toISOString().slice(0,10)) merged.water = p.amount || 0;
  }
  return merged;
}
