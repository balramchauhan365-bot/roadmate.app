// Truck space sharing: post spare capacity, or search and book it.
import React, { useEffect, useState } from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { api } from "../api";
import { useAuth } from "../auth";
import { Badge, Btn, Card, Empty, Field, Meta, Page, Route, confirm, money } from "../ui";

const toast = (m) => Alert.alert("Roadmate", m); // shows long messages fully

const Tile = ({ icon, title, text, onPress }) => (
  <Card onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
    <View style={{ backgroundColor: C.gold + "26", borderRadius: 99, padding: 12 }}><Ionicons name={icon} size={24} color={C.primary} /></View>
    <View style={{ flex: 1 }}><Text style={{ fontWeight: "800", fontSize: 16, color: C.ink }}>{title}</Text><Meta>{text}</Meta></View>
    <Ionicons name="chevron-forward" size={20} color={C.muted} />
  </Card>
);

export default function Rides() {
  const { user } = useAuth();
  const tabs = [user.role !== "DRIVER" && "Find", user.role !== "BROKER" && "Post", user.role !== "BROKER" && "My rides", "Bookings"].filter(Boolean);
  const [tab, setTab] = useState("Home");
  const [why, setWhy] = useState([]);
  const [f, setF] = useState({});
  const [list, setList] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const input = (k, label, extra) => <Field label={label} value={f[k] || ""} onChangeText={(t) => setF((o) => ({ ...o, [k]: t }))} {...extra} />;
  const run = (fn) => async () => { try { await fn(); } catch (e) { toast(e.message); } };
  const load = async (t = tab) => {
    if (t === "My rides") setList((await api("/rides/mine")).data);
    if (t === "Bookings") setList((await api("/rides/bookings")).data);
    if (t === "Post") {
      setVehicles((await api("/rides/vehicles")).data);
      setWhy((await api("/rides/vehicle-status").catch(() => ({ data: [] }))).data);
    }
  };
  useEffect(() => { setList(null); run(() => load())(); }, [tab]);

  const search = run(async () => setList((await api("/rides/search", { query: { from: f.from, to: f.to, kg: f.kg } })).data));
  const book = (r) => run(async () => {
    const { data } = await api(`/rides/${r.id}/book`, { method: "POST", body: { pickup_city: f.from, drop_city: f.to, weight_kg: f.kg, goods_type: f.goods } });
    toast(`Request bhej di. Kiraya ${money(data.amount)}`);
  });
  const post = run(async () => {
    if (!f.vehicle) return toast("Pehle upar se apna vehicle chunein.");
    await api("/rides", { method: "POST", body: { vehicle_id: f.vehicle, cities: (f.cities || "").split(","), departure_at: f.when, available_kg: f.space, price_per_ton: f.price } });
    setF({}); toast("Ride post ho gayi");
  });
  const act = (path, label) => <Btn title={label} kind="ghost" onPress={() => confirm(`${label}?`, run(async () => { await api(path, { method: "POST", body: {} }); await load(); }))} />;

  return (
    <Page onRefresh={run(() => load())}>
      {tab === "Home" ? <>
        <View style={{ backgroundColor: C.primary, borderRadius: 20, padding: 22, marginBottom: 14 }}>
          <Ionicons name="bus" size={40} color={C.gold} />
          <Text style={{ color: "#fff", fontSize: 26, fontWeight: "900", marginTop: 10 }}>Khali jagah bhejo, kamaai badhao</Text>
          <Text style={{ color: "#D5E3EE", marginTop: 6 }}>Ek hi raaste par jaane wale truck aur maal ko jodein.</Text>
        </View>
        {user.role !== "DRIVER" && <Tile icon="search" title="Truck dhoondein" text="Apne maal ke liye jagah book karein" onPress={() => setTab("Find")} />}
        {user.role !== "BROKER" && <Tile icon="add-circle" title="Ride post karein" text="Truck ki khali jagah bechein" onPress={() => setTab("Post")} />}
        {user.role !== "BROKER" && <Tile icon="car" title="Meri rides" text="Start, complete ya cancel karein" onPress={() => setTab("My rides")} />}
        <Tile icon="receipt" title="Bookings" text="Requests aur unka status" onPress={() => setTab("Bookings")} />
      </> : <Btn title="‹ Wapas" kind="ghost" onPress={() => setTab("Home")} style={{ alignSelf: "flex-start", marginTop: 0, marginBottom: 12 }} />}
      {tab === "Find" && <>
        {input("from", "Kahan se", { placeholder: "Jaipur" })}{input("to", "Kahan tak", { placeholder: "Delhi" })}
        {input("kg", "Wazan (kg)", { keyboardType: "number-pad" })}{input("goods", "Maal", { placeholder: "Marble" })}
        <Btn title="Truck dhoondo" onPress={search} style={{ marginBottom: 12 }} />
        {list?.length === 0 && <Empty title="Is route par koi truck nahi" text="Paas ka shehar try karein." />}
      </>}
      {tab === "Find" && list?.map((r) => r.route && <Card key={r.id}>
        <Route from={r.route[0]} to={r.route[r.route.length - 1]} />
        <Meta>{r.route.join(" → ")}{"\n"}{r.departs} · {r.vehicle_number} · {r.company_name}{"\n"}{r.available_kg} kg khali · {money(r.price_per_ton)} per ton</Meta>
        <Btn title="Jagah maangein" kind="gold" onPress={book(r)} />
      </Card>)}
      {tab === "Post" && <>
        {vehicles.length === 0 && <Card>
          <Text style={{ fontWeight: "800", color: C.bad }}>Abhi ride post nahi kar sakte</Text>
          {why.length === 0 && <Meta>Aapke naam par koi vehicle nahi mila. Transporter se vehicle add karke aapko assign karwayein.</Meta>}
          {why.map((v) => <Meta key={v.vehicle_number}>{v.vehicle_number}: {v.problems.join(", ") || "Refresh karein"}</Meta>)}
        </Card>}
        {vehicles.map((v) => <Btn key={v.id} title={`${v.vehicle_number} (${v.capacity} ${v.capacity_unit})`} kind={f.vehicle === v.id ? "gold" : "ghost"} onPress={() => setF((o) => ({ ...o, vehicle: v.id }))} style={{ marginBottom: 6 }} />)}
        {input("cities", "Route (comma se alag)", { placeholder: "Jaipur, Gurugram, Delhi", autoCapitalize: "words" })}
        {input("when", "Nikalne ka time", { placeholder: "2026-12-25 18:00" })}
        {input("space", "Khali jagah (kg)", { keyboardType: "number-pad" })}
        {input("price", "Rate per ton (₹)", { keyboardType: "number-pad" })}
        <Btn title="Ride post karein" onPress={post} />
      </>}
      {tab === "My rides" && list?.length === 0 && <Empty title="Abhi koi ride nahi" />}
      {tab === "My rides" && list?.map((r) => r.route && <Card key={r.id}>
        <Route from={r.route[0]} to={r.route[r.route.length - 1]} />
        <Meta>{r.departs} · {r.vehicle_number} · {r.available_kg} kg khali</Meta>
        <Badge value={r.status} />
        {r.status === "OPEN" && <>{act(`/rides/${r.id}/depart`, "Start ride")}{act(`/rides/${r.id}/cancel`, "Cancel ride")}</>}
        {r.status === "DEPARTED" && act(`/rides/${r.id}/complete`, "Complete ride")}
      </Card>)}
      {tab === "Bookings" && list?.length === 0 && <Empty title="Abhi koi booking nahi" />}
      {tab === "Bookings" && list?.map((b) => b.pickup_city && <Card key={b.id}>
        <Route from={b.pickup_city} to={b.drop_city} />
        <Meta>{b.weight_kg} kg {b.goods_type} · {money(b.amount)} · {b.vehicle_number}</Meta>
        <Badge value={b.status} />
        {!!b.phone && <Btn title={`Call ${b.phone}`} onPress={() => Linking.openURL(`tel:${b.phone}`)} />}
        {!!b.incoming && b.status === "REQUESTED" && <>{act(`/rides/bookings/${b.id}/accept`, "Accept")}{act(`/rides/bookings/${b.id}/reject`, "Reject")}</>}
        {!!b.incoming && b.status === "ACCEPTED" && act(`/rides/bookings/${b.id}/pickup`, "Maal utha liya")}
        {!!b.incoming && b.status === "PICKED_UP" && act(`/rides/bookings/${b.id}/deliver`, "Deliver ho gaya")}
        {!b.incoming && ["REQUESTED", "ACCEPTED"].includes(b.status) && act(`/rides/bookings/${b.id}/cancel`, "Cancel booking")}
      </Card>)}
    </Page>
  );
}
