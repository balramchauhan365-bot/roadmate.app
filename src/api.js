import * as SecureStore from "expo-secure-store";
import { API } from "./config";

let token = null;
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

export async function loadToken() {
  try { token = await SecureStore.getItemAsync("rm_token"); } catch { token = null; }
  return token;
}
export async function saveToken(t) {
  token = t || null;
  try {
    if (t) await SecureStore.setItemAsync("rm_token", t);
    else await SecureStore.deleteItemAsync("rm_token");
  } catch {}
}

async function parse(res) {
  let body = null;
  try { body = await res.json(); } catch {}
  if (res.status === 401 && token) { onUnauthorized(); }
  if (!res.ok || (body && body.success === false)) {
    const err = new Error((body && (body.message || body.error)) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return body;
}

export async function api(path, { method = "GET", body, query, form } = {}) {
  let url = API + path;
  if (query) {
    const q = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== "" && v !== null)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");
    if (q) url += "?" + q;
  }
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  try {
    return await parse(await fetch(url, { method, headers, body: payload }));
  } catch (e) {
    if (e instanceof TypeError) throw new Error("Server se connect nahi ho pa raha. Render server so raha ho sakta hai, 30-60 second baad dobara try karein.");
    throw e;
  }
}

export function rows(json) {
  if (!json) return [];
  if (Array.isArray(json)) return json;
  const d = json.data;
  if (Array.isArray(d)) return d;
  if (d && typeof d === "object") {
    for (const k of Object.keys(d)) if (Array.isArray(d[k]) && !["eligible_vehicles", "eligible_drivers"].includes(k)) return d[k];
    return [d];
  }
  for (const k of ["drivers", "vehicles", "freights", "bilties", "trips", "assignments", "notifications", "documents", "users", "companies", "logs", "payments", "locations"]) {
    if (Array.isArray(json[k])) return json[k];
  }
  return [];
}

export const fmtDateTime = (v) => (v ? new Date(v).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");
export const money = (v) => (v === null || v === undefined || v === "" ? "—" : "₹" + Number(v).toLocaleString("en-IN"));
