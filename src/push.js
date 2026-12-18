// Push notifications for the phone app.
// - In the real app (APK / development build) the phone gets remote push even when the app is closed.
// - Expo Go cannot receive remote push (Expo removed it in SDK 53), so there the app shows alerts
//   inside the app while it is open (see startPolling).
// - The app now REMEMBERS why registration failed and shows it on the More screen (usePushStatus).
import { useEffect, useState } from "react";
import { Linking, Platform } from "react-native";
import Constants from "expo-constants";
import { isRunningInExpoGo } from "expo";
import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";
import { api } from "./api";

export const inExpoGo = isRunningInExpoGo() || Constants.executionEnvironment === "storeClient";
let N = null; // expo-notifications, loaded only outside Expo Go
function notif() {
  if (inExpoGo) return null;
  if (!N) {
    N = require("expo-notifications");
    N.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
  }
  return N;
}

// ---------- status the screen can show ----------
// state: "idle" | "working" | "on" | "off"
let status = { state: "idle", code: "", message: "", detail: "" };
const listeners = new Set();
const setStatus = (s) => { status = s; listeners.forEach((f) => f(status)); };
export const getPushStatus = () => status;
export function usePushStatus() {
  const [s, setS] = useState(status);
  useEffect(() => { listeners.add(setS); setS(status); return () => listeners.delete(setS); }, []);
  return s;
}
export const openPhoneSettings = () => Linking.openSettings().catch(() => {});

// Turns a technical error into a simple instruction.
export function explainPushError(raw) {
  const m = String(raw || "");
  if (/firebase|fcm|google-services|FirebaseApp|MISSING_INSTANCEID|SERVICE_NOT_AVAILABLE|INVALID_SENDER/i.test(m))
    return { code: "firebase", message: "Is app build me Firebase ki key (google-services.json) nahi judi. Key jodkar app ka naya APK build karna padega (PUSH_SETUP.md dekho)." };
  if (/network|timeout|timed out|failed to fetch|abort|ENOTFOUND/i.test(m))
    return { code: "network", message: "Internet ya server tak nahi pahunch paye (server soya hua ho sakta hai). Thodi der baad dobara dabao." };
  if (/projectId/i.test(m))
    return { code: "no-project-id", message: "App me Expo projectId nahi mila. app.json me extra.eas.projectId hona chahiye, phir naya build banao." };
  return { code: "other", message: "Notification chalu nahi ho paya. Neeche likhi detail ka screenshot bhej do." };
}

async function postTokenWithRetry(token) {
  // the free Render server can be asleep for ~30-60 seconds, so try a few times
  const waits = [0, 4000, 9000, 15000];
  let last;
  for (const w of waits) {
    if (w) await new Promise((r) => setTimeout(r, w));
    try {
      await api("/notifications/push-token", { method: "POST", body: { token, platform: Platform.OS, device_name: Device.modelName || Device.deviceName || "" } });
      return;
    } catch (e) { last = e; if (/401|unauthor|invalid token/i.test(e.message)) break; }
  }
  throw last;
}

// ---- Expo Go on iPhone: local notifications ----
// Remote push does not work in Expo Go, but LOCAL notifications do. While the app is open, every new
// server notification is turned into a real phone notification here. (Real app: remote push is used.)
let NL = null;
function localNotif() {
  if (!inExpoGo || Platform.OS !== "ios") return null;
  if (!NL) {
    NL = require("expo-notifications");
    NL.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
  }
  return NL;
}
export async function enableExpoGoLocal() {
  try {
    const L = localNotif(); if (!L) return false;
    let { status } = await L.getPermissionsAsync();
    if (status !== "granted") ({ status } = await L.requestPermissionsAsync());
    return status === "granted";
  } catch (e) { console.warn("Local notifications:", e.message); return false; }
}
// Returns true if the phone notification was shown (so the in-app banner is not needed).
export async function showLocalNotification(n) {
  try {
    const L = localNotif(); if (!L) return false;
    const { status } = await L.getPermissionsAsync();
    if (status !== "granted") return false;
    await L.scheduleNotificationAsync({ content: { title: n.title || "Roadmate", body: n.message || "", data: { notification_id: n.id } }, trigger: null });
    return true;
  } catch (e) { console.warn("Local notification:", e.message); return false; }
}

export async function registerForPush() {
  const Notifications = notif();
  if (!Notifications) { setStatus({ state: "off", code: "expo-go", message: "Expo Go me phone notification nahi aati.", detail: "" }); return { ok: false, reason: "expo-go" }; }
  if (!Device.isDevice) { setStatus({ state: "off", code: "emulator", message: "Ye emulator hai. Asli phone par chalao.", detail: "" }); return { ok: false, reason: "not-a-device" }; }
  setStatus({ state: "working", code: "", message: "", detail: "" });
  try {
    if (Platform.OS === "android") {
      // A channel error must not stop the phone from registering.
      try {
        await Notifications.setNotificationChannelAsync("default", {
          name: "Roadmate alerts", importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250], lightColor: "#0B3D5C",
        });
      } catch (e) { console.warn("Notification channel:", e.message); }
    }
    let perm = await Notifications.getPermissionsAsync();
    if (perm.status !== "granted") perm = await Notifications.requestPermissionsAsync();
    if (perm.status !== "granted") {
      setStatus({ state: "off", code: "permission", message: "Phone me Roadmate ki notification band hai. Settings kholkar Notifications ON karo.", detail: "" });
      return { ok: false, reason: "permission-denied" };
    }
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) { const x = explainPushError("projectId"); setStatus({ state: "off", ...x, detail: "" }); return { ok: false, reason: "no-project-id" }; }
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await postTokenWithRetry(token);
    await SecureStore.setItemAsync("rm_push_token", token);
    setStatus({ state: "on", code: "", message: "", detail: "" });
    return { ok: true, token };
  } catch (e) {
    const x = explainPushError(e.message);
    setStatus({ state: "off", ...x, detail: String(e.message || e).slice(0, 300) });
    return { ok: false, reason: e.message };
  }
}

let inflight = null;
// Safe to call many times (app start, coming back to the app, button).
export function ensureRegistered(force = false) {
  if (inExpoGo) return Promise.resolve({ ok: false, reason: "expo-go" });
  if (!force && status.state === "on") return Promise.resolve({ ok: true });
  if (!inflight) inflight = registerForPush().finally(() => { inflight = null; });
  return inflight;
}

export async function unregisterPush() {
  try {
    const token = await SecureStore.getItemAsync("rm_push_token");
    if (token) {
      await api("/notifications/push-token", { method: "DELETE", body: { token } }).catch(() => {});
      await SecureStore.deleteItemAsync("rm_push_token");
    }
  } catch { /* ignore */ }
  setStatus({ state: "idle", code: "", message: "", detail: "" });
}

// Calls onTap() when the person taps a notification (also if the app was opened by it).
export function listenForTaps(onTap) {
  const Notifications = notif();
  if (!Notifications) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener(() => onTap());
  Notifications.getLastNotificationResponseAsync().then((r) => { if (r) onTap(); }).catch(() => {});
  return () => sub.remove();
}

// While the app is open, check for new unread notifications every 25 seconds
// (used in Expo Go, and as a back-up in the real app if phone push is not working).
export function startPolling(onNew) {
  let stopped = false, seen = null;
  const tick = async () => {
    try {
      const j = await api("/notifications", { query: { limit: 10 } });
      const list = Array.isArray(j.data) ? j.data : [];
      const unread = list.filter((n) => !n.is_read);
      if (seen === null) seen = new Set(unread.map((n) => n.id));
      else for (const n of unread) if (!seen.has(n.id)) { seen.add(n.id); onNew(n); }
    } catch { /* offline: try again next time */ }
  };
  tick();
  const id = setInterval(() => { if (!stopped) tick(); }, 25000);
  return () => { stopped = true; clearInterval(id); };
}
