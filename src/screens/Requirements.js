// User posts a requirement; driver / transporter accepts it; both then see each other's number.
import React, { useState } from "react";
import { Linking, View } from "react-native";
import { api } from "../api";
import { useAuth } from "../auth";
import { Badge, Btn, Card, Empty, Field, Meta, Page, Route, Spinner, Title, confirm, toast, useList } from "../ui";

export default function Requirements() {
  const { user } = useAuth();
  const isUser = user.role === "USER";
  const [data, reload, refresh, refreshing, err] = useList("/requirements");
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  const input = (k, label, extra) => <Field label={label} value={f[k] || ""} onChangeText={(t) => setF((o) => ({ ...o, [k]: t }))} {...extra} />;

  const send = async (path, body, ok, after) => {
    setBusy(true);
    try { await api(path, { method: "POST", body }); after?.(); toast(ok); } catch (e) { toast(e.message); }
    await reload(); setBusy(false);
  };

  if (!data) return <Spinner />;
  return (
    <Page onRefresh={refresh} refreshing={refreshing}>
      <Title sub={isUser ? "Requirement daalein, driver accept karega" : "Users ki requirements"}>{isUser ? "Meri requirement" : "Requests"}</Title>
      {isUser && <Card>
        {input("from_city", "Kahan se", { placeholder: "Jaipur" })}
        {input("to_city", "Kahan tak", { placeholder: "Delhi" })}
        {input("goods_type", "Maal", { placeholder: "Marble" })}
        {input("weight_kg", "Wazan (kg)", { keyboardType: "number-pad" })}
        {input("needed_on", "Kab chahiye (optional)", { placeholder: "Kal subah" })}
        <Btn title="Requirement post karein" disabled={busy} onPress={() => send("/requirements", f, "Requirement post ho gayi", () => setF({}))} />
      </Card>}
      {!!err && <Meta>{err}</Meta>}
      {data.length === 0 && <Empty title="Abhi koi requirement nahi" text="Niche kheench kar refresh karein." />}
      {data.map((r) => (
        <Card key={r.id}>
          <Route from={r.from_city} to={r.to_city} />
          <Meta>{r.weight_kg} kg {r.goods_type}{r.needed_on ? ` - ${r.needed_on}` : ""}</Meta>
          {!isUser && <Meta>User: {r.user_name}</Meta>}
          {isUser && r.status === "ACCEPTED" && <Meta>{r.accepted_by_role === "DRIVER" ? "Driver" : "Transporter"}: {r.accepted_by_name}</Meta>}
          <View style={{ alignItems: "flex-start", marginTop: 6 }}><Badge value={r.status} /></View>
          {!!r.phone && <Btn title={`Call ${r.phone}`} onPress={() => Linking.openURL(`tel:${r.phone}`)} />}
          {!isUser && r.status === "OPEN" && <Btn kind="gold" title="Accept" disabled={busy}
            onPress={() => confirm("Ye request accept karein?", () => send(`/requirements/${r.id}/accept`, {}, "Accept ho gaya. Ab call kar sakte hain."))} />}
        </Card>
      ))}
    </Page>
  );
}
