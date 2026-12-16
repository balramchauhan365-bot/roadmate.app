import React, { useState } from "react";
import { Text, View } from "react-native";
import { api, fmtDateTime } from "../api";
import { ensureRegistered, inExpoGo, openPhoneSettings, usePushStatus } from "../push";
import { useAuth } from "../auth";
import { Btn, Card, ListScreen, Meta, Page, Title, confirm, toast } from "../ui";
import { C } from "../theme";

export function Notifications() {
  const [tick, setTick] = useState(0);
  return (
    <ListScreen key={tick} path="/notifications" emptyTitle="Koi notification nahi"
      header={<Btn kind="ghost" title="Mark all read" onPress={async () => { try { await api("/notifications/read-all", { method: "PATCH" }); setTick((t) => t + 1); } catch (e) { toast(e.message); } }} />}
      render={(n) => (
        <Card onPress={async () => { if (!n.is_read) { try { await api(`/notifications/${n.id}/read`, { method: "PATCH" }); setTick((t) => t + 1); } catch {} } }}>
          <Text style={{ fontWeight: n.is_read ? "500" : "800", color: C.ink }}>{n.title || "Notification"}</Text>
          {!!n.message && <Meta>{n.message}</Meta>}
          <Meta>{fmtDateTime(n.created_at)}</Meta>
        </Card>
      )} />
  );
}

function PhoneNotifications() {
  const ps = usePushStatus();
  const [busy, setBusy] = useState(false);

  const turnOn = async () => {
    setBusy(true);
    const r = await ensureRegistered(true);
    setBusy(false);
    toast(r.ok ? "Done. Is phone par notification chalu ho gayi." : "Abhi bhi chalu nahi hui. Upar likha karan dekho.");
  };

  const test = async () => {
    setBusy(true);
    try {
      const r = await api("/notifications/test-push", { method: "POST" });
      const d = r.data || {};
      const errs = d.receipts?.errors || [];
      if (!d.app_devices) { await ensureRegistered(true); toast("Server ko ye phone yaad nahi tha. Dobara register kiya, ab test dabao."); }
      else if (errs.some((e) => e.error === "InvalidCredentials")) toast("Phone registered hai, par Expo ke paas Firebase (FCM) key nahi hai. PUSH_SETUP.md ka step 3 karo.");
      else if (errs.some((e) => e.error === "DeviceNotRegistered")) { await ensureRegistered(true); toast("Phone ka token purana tha. Naya bana diya, dobara test dabao."); }
      else if (errs.length) toast("Google ne message roka: " + errs[0].error);
      else toast("Test bhej diya. Kuch second me phone ki screen par aana chahiye.");
    } catch (e) { toast(e.message); }
    setBusy(false);
  };

  if (inExpoGo) return (
    <Card>
      <Text style={{ fontWeight: "800", color: C.ink }}>Phone notifications</Text>
      <Meta>Aap Expo Go use kar rahe ho. Alert sirf tab dikhta hai jab app khula ho. Phone band/lock ho tab notification ke liye Roadmate ka APK install karo.</Meta>
    </Card>
  );

  const on = ps.state === "on";
  return (
    <Card>
      <Text style={{ fontWeight: "800", color: C.ink }}>Phone notifications: {on ? "ON" : ps.state === "working" ? "chalu ho raha hai..." : "OFF"}</Text>
      {on && <Meta>Trip, offer, cancel, approve, sab ki notification phone ki screen par aayegi, app band ho tab bhi.</Meta>}
      {ps.state === "off" && <Meta>{ps.message}</Meta>}
      {ps.state === "off" && !!ps.detail && <Meta>Detail: {ps.detail}</Meta>}
      {ps.state === "off" && ps.code === "permission" && <Btn kind="ghost" title="Phone settings kholo" onPress={openPhoneSettings} />}
      {!on && <Btn kind="ghost" title={busy || ps.state === "working" ? "Please wait..." : "Notification chalu karo"} disabled={busy || ps.state === "working"} onPress={turnOn} />}
      {on && <Btn kind="ghost" title={busy ? "Please wait..." : "Send test notification"} disabled={busy} onPress={test} />}
    </Card>
  );
}

export function More({ navigation }) {
  const { user, logout } = useAuth();
  return (
    <Page>
      <Title sub={user.role.toLowerCase()}>{user.first_name} {user.last_name || ""}</Title>
      <Card>
        <Meta>Mobile: {user.mobile}</Meta>
        {!!user.email && <Meta>Email: {user.email}</Meta>}
      </Card>
      <Btn kind="ghost" title="Notifications" onPress={() => navigation.navigate("Notifications")} />
      <PhoneNotifications />
      <Btn kind="danger" title="Sign out" onPress={() => confirm("Sign out karein?", logout)} />
      <Meta>Roadmate mobile app</Meta>
    </Page>
  );
}
