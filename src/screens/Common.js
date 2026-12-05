import React, { useState } from "react";
import { Text, View } from "react-native";
import { api, fmtDateTime } from "../api";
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
      <Btn kind="danger" title="Sign out" onPress={() => confirm("Sign out karein?", logout)} />
      <Meta>Roadmate mobile app</Meta>
    </Page>
  );
}
