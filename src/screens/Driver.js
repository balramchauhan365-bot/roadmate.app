import React, { useCallback, useEffect, useState } from "react";
import { Linking, Text, View, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { api, rows, fmtDateTime, money } from "../api";
import { useAuth } from "../auth";
import { Badge, Btn, Card, Empty, ListScreen, Meta, Page, Route, Spinner, Title, toast } from "../ui";
import { C } from "../theme";

const STEPS = ["ASSIGNED", "PICKUP_STARTED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"];
const LABEL = { ASSIGNED: "Assigned", PICKUP_STARTED: "Pickup", PICKED_UP: "Loaded", IN_TRANSIT: "Transit", DELIVERED: "Delivered" };
const NEXT = { ASSIGNED: ["PICKUP_STARTED", "Start pickup"], PICKUP_STARTED: ["PICKED_UP", "Mark picked up"], PICKED_UP: ["IN_TRANSIT", "Start transit"], IN_TRANSIT: ["DELIVERED", "Mark delivered"] };

const openMap = (city) => city && Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(city)}`);

export function TripCard({ t, onChange, canUpload = true }) {
  const [busy, setBusy] = useState(false);
  const idx = STEPS.indexOf(t.status);
  const next = NEXT[t.status];
  const toPickup = ["ASSIGNED", "PICKUP_STARTED"].includes(t.status);

  const act = async (fn, ok) => { setBusy(true); try { await fn(); toast(ok); onChange(); } catch (e) { toast(e.message); } setBusy(false); };

  const upload = async (file) => {
    const form = new FormData();
    form.append("pod", file);
    act(() => api(`/trips/${t.id}/pod`, { method: "POST", form }), "Proof of delivery upload ho gaya");
  };
  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return toast("Photo access allow karein");
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
    if (!r.canceled) { const a = r.assets[0]; upload({ uri: a.uri, name: a.fileName || "pod.jpg", type: a.mimeType || "image/jpeg" }); }
  };
  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return toast("Camera access allow karein");
    const r = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!r.canceled) { const a = r.assets[0]; upload({ uri: a.uri, name: a.fileName || "pod.jpg", type: a.mimeType || "image/jpeg" }); }
  };
  const pickPdf = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/*"], copyToCacheDirectory: true });
    if (!r.canceled) { const a = r.assets[0]; upload({ uri: a.uri, name: a.name, type: a.mimeType || "application/pdf" }); }
  };

  return (
    <Card>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
        <Text style={{ fontWeight: "700", color: C.muted }}>{t.freight_number}</Text><Badge value={t.status} />
      </View>
      <Route from={t.source_city} to={t.destination_city} />
      <Meta>{[t.goods_type, t.vehicle_number].filter(Boolean).join(" · ")}</Meta>
      {idx >= 0 && (
        <View style={{ flexDirection: "row", marginVertical: 12 }}>
          {STEPS.map((st, i) => (
            <View key={st} style={{ flex: 1, alignItems: "center" }}>
              <View style={{ height: 6, alignSelf: "stretch", backgroundColor: i <= idx ? C.good : C.line }} />
              <Text style={{ fontSize: 10, color: i <= idx ? C.ink : C.muted, marginTop: 4 }}>{LABEL[st]}</Text>
            </View>
          ))}
        </View>
      )}
      {next && canUpload && <Btn title={next[1]} disabled={busy} onPress={() => act(() => api(`/trips/${t.id}/status`, { method: "PATCH", body: { status: next[0] } }), next[1] + " ho gaya")} />}
      {(toPickup ? t.source_city : t.destination_city) && <Btn kind="ghost" title={`Navigate to ${toPickup ? "pickup" : "drop"}`} onPress={() => openMap(toPickup ? t.source_city : t.destination_city)} />}
      {t.status === "DELIVERED" && canUpload && (
        <>
          <Btn kind="gold" title="Take photo of POD" disabled={busy} onPress={takePhoto} />
          <Btn kind="ghost" title="Choose photo from gallery" disabled={busy} onPress={pickPhoto} />
          <Btn kind="ghost" title="Choose PDF / file" disabled={busy} onPress={pickPdf} />
          <Meta>Delivery ke baad POD upload karein, phir transporter trip close karega.</Meta>
        </>
      )}
    </Card>
  );
}

function useDriverData() {
  const [d, setD] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const safe = (p) => api(p).then(rows).catch(() => []);
    const [me, open, asg, trips] = await Promise.all([api("/drivers/me").then((j) => rows(j)[0] || null).catch(() => null), safe("/assignments/matching/freights"), safe("/assignments"), safe("/trips")]);
    setD({ me, open, asg, trips });
  }, []);
  useEffect(() => { load(); }, [load]);
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  return [d, load, refresh, refreshing];
}

export function DriverHome({ navigation }) {
  const { user } = useAuth();
  const [d, reload, refresh, refreshing] = useDriverData();
  if (!d) return <Spinner />;
  const { me, open, asg, trips } = d;
  const active = trips.filter((t) => !["CLOSED", "CANCELLED"].includes(t.status));
  const offers = asg.filter((a) => ["OFFERED", "REQUESTED"].includes(a.status));
  const setAvail = async (st) => { try { await api(`/drivers/${me.id}/availability`, { method: "PATCH", body: { availability_status: st } }); reload(); } catch (e) { toast(e.message); } };
  return (
    <Page onRefresh={refresh} refreshing={refreshing}>
      <Title sub="Aaj ke loads aur trips">Hello, {user.first_name}!</Title>
      {(!me || me.verification_status !== "VERIFIED") && (
        <Card>
          <Text style={{ fontWeight: "800", color: C.ink, marginBottom: 6 }}>Getting started</Text>
          <Text style={{ color: C.muted }}>{!me ? `Apna mobile number (${user.mobile}) apne transporter ko dein. Wo aapko Drivers page se add karega.` : `Licence status: ${me.verification_status}. Admin verify karega tab offers milenge.`}</Text>
        </Card>
      )}
      {me && (
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
          {["AVAILABLE", "BUSY", "OFFLINE"].map((st) => (
            <Btn key={st} style={{ flex: 1 }} kind={me.availability_status === st ? "primary" : "ghost"} title={st.charAt(0) + st.slice(1).toLowerCase()} onPress={() => setAvail(st)} />
          ))}
        </View>
      )}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Card style={{ flex: 1 }} onPress={() => navigation.navigate("Loads")}><Text style={{ fontSize: 28, fontWeight: "900", color: C.ink }}>{open.length}</Text><Meta>Loads for you</Meta></Card>
        <Card style={{ flex: 1 }} onPress={() => navigation.navigate("Offers")}><Text style={{ fontSize: 28, fontWeight: "900", color: C.ink }}>{offers.length}</Text><Meta>New offers</Meta></Card>
      </View>
      <Text style={{ fontWeight: "800", fontSize: 16, color: C.ink, marginVertical: 8 }}>{active.length ? "Active trip" : "No active trip"}</Text>
      {active.slice(0, 1).map((t) => <TripCard key={t.id} t={t} onChange={reload} />)}
      {!active.length && <Empty title="Road par kuch nahi" text="Offer accept karein, trip yahan dikhega." />}
    </Page>
  );
}

export function DriverLoads() {
  return (
    <ListScreen path="/assignments/matching/freights" emptyTitle="Abhi koi matching load nahi" emptyText="Home par Available rahein, naye loads yahan aayenge."
      header={<Title sub="Aapke vehicle, capacity aur route se match karte loads">Loads for you</Title>}
      render={(f) => (
        <Card onPress={() => openMap(f.source_city)}>
          <Route from={f.source_city} to={f.destination_city} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
            <Text style={{ fontSize: 18, fontWeight: "900", color: C.good }}>{money(f.rate ?? f.fare)}</Text><Badge value="MATCH" />
          </View>
          <Meta>{[f.vehicle_type, f.required_capacity && `${f.required_capacity} ${f.capacity_unit || ""}`, f.goods_type].filter(Boolean).join(" · ")}</Meta>
          <Meta>Pickup {fmtDateTime(f.pickup_start)}  ·  {f.company_name || ""}</Meta>
          <Meta>Transporter aapko offer bhejega. Accept Offers tab me karein.</Meta>
        </Card>
      )} />
  );
}

export function DriverOffers() {
  const [d, reload, refresh, refreshing] = useDriverData();
  if (!d) return <Spinner />;
  const act = async (id, path, ok) => { try { await api(`/assignments/${id}/${path}`, { method: "PATCH" }); toast(ok); reload(); } catch (e) { toast(e.message); } };
  const pending = d.asg.filter((a) => ["OFFERED", "REQUESTED"].includes(a.status));
  const rest = d.asg.filter((a) => !pending.includes(a));
  const card = (a, actions) => (
    <Card key={a.id}>
      <Route from={a.source_city || a.freight_number} to={a.destination_city} />
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}><Text style={{ color: C.muted }}>{a.freight_number}</Text><Badge value={a.status} /></View>
      <Meta>{[a.vehicle_number, a.required_capacity && `${a.required_capacity} ${a.capacity_unit || ""}`, a.goods_type, a.company_name].filter(Boolean).join(" · ")}</Meta>
      {actions}
    </Card>
  );
  return (
    <Page onRefresh={refresh} refreshing={refreshing}>
      <Title sub="Transporter ne jo loads bheje">Offers</Title>
      {pending.length === 0 && <Empty title="Koi naya offer nahi" />}
      {pending.map((a) => card(a, <View style={{ flexDirection: "row", gap: 8 }}><Btn style={{ flex: 1 }} title="Accept" onPress={() => act(a.id, "accept", "Offer accept ho gaya")} /><Btn style={{ flex: 1 }} kind="ghost" title="Decline" onPress={() => act(a.id, "reject", "Offer decline kiya")} /></View>))}
      {rest.length > 0 && <Text style={{ fontWeight: "800", fontSize: 16, color: C.ink, marginVertical: 8 }}>History</Text>}
      {rest.map((a) => card(a))}
    </Page>
  );
}

export function DriverTrips() {
  const [d, reload, refresh, refreshing] = useDriverData();
  if (!d) return <Spinner />;
  const active = d.trips.filter((t) => !["CLOSED", "CANCELLED"].includes(t.status));
  const done = d.trips.filter((t) => ["CLOSED", "CANCELLED"].includes(t.status));
  return (
    <Page onRefresh={refresh} refreshing={refreshing}>
      <Title sub="Har step update karte jaiye">My trips</Title>
      {active.length === 0 && <Empty title="Koi active trip nahi" text="Accept kiye hue offers trip ban jaate hain." />}
      {active.map((t) => <TripCard key={t.id} t={t} onChange={reload} />)}
      {done.length > 0 && <Text style={{ fontWeight: "800", fontSize: 16, color: C.ink, marginVertical: 8 }}>Trip history</Text>}
      {done.map((t) => <Card key={t.id}><Route from={t.source_city || t.freight_number} to={t.destination_city} /><View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}><Meta>{fmtDateTime(t.delivered_at || t.created_at)}</Meta><Badge value={t.status} /></View></Card>)}
    </Page>
  );
}
