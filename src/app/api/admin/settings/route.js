import { z } from "zod";
import { ok } from "@/lib/api";
import { adminRoute, readJson, revalidateLayout, HttpError } from "@/lib/admin-api";
import { DEFAULT_SETTINGS, SETTINGS_GROUPS, getSettingsFresh, saveSettingGroup } from "@/lib/settings";

export const GET = adminRoute(async () => ok({ settings: await getSettingsFresh() }));

const schema = z.object({
  key: z.enum(SETTINGS_GROUPS, { message: "Unknown settings group" }),
  value: z.record(z.string(), z.unknown()),
});

function coerce(group, field, v) {
  const def = DEFAULT_SETTINGS[group][field];
  if (typeof def === "boolean") {
    if (typeof v === "boolean") return v;
    if (v === "true" || v === 1 || v === "1") return true;
    if (v === "false" || v === 0 || v === "0" || v === "" || v == null) return false;
    throw new HttpError(422, `${field} must be true or false`);
  }
  if (typeof def === "number") {
    const n = typeof v === "number" ? v : Number(String(v ?? "").trim() || NaN);
    if (!Number.isFinite(n) || n < 0 || n > 1e9) throw new HttpError(422, `${field} must be a non-negative number`);
    return Math.round(n);
  }
  const s = v == null ? "" : String(v).replace(/\r\n/g, "\n");
  if (s.length > 5000) throw new HttpError(422, `${field} is too long`);
  return s.trim();
}

export const PUT = adminRoute(
  async (req) => {
    const { key, value } = await readJson(req, schema);
    const defaults = DEFAULT_SETTINGS[key];
    const unknown = Object.keys(value).filter((k) => !Object.prototype.hasOwnProperty.call(defaults, k));
    if (unknown.length) throw new HttpError(422, `Unknown setting${unknown.length > 1 ? "s" : ""} for ${key}: ${unknown.join(", ")}`);

    const current = (await getSettingsFresh())[key] || defaults;
    const next = {};
    for (const field of Object.keys(defaults)) next[field] = field in value ? coerce(key, field, value[field]) : current[field] ?? defaults[field];

    await saveSettingGroup(key, next);
    revalidateLayout();
    return ok({ key, value: next });
  },
  { role: "ADMIN" }
);
