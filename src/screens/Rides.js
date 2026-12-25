// Truck space sharing: post spare capacity, or search and book it.
import React, { useEffect, useState } from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { api } from "../api";
import { useAuth } from "../auth";
import RouteMap from "../RouteMap";
import { Badge, Btn, Card, Empty, Field, Meta, Page, Route, confirm, money } from "../ui";

const toast = (m) => Alert.alert("Roadmate", m); // shows long messages fully

const Section = ({ icon, title, open, onPress }) => (
  <Card onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
    <Ionicons name={icon} size={22} color={C.primary} />
    <Text style={{ flex: 1, fontWeight: "800", fontSize: 16, color: C.ink }}>{title}</Text>
    <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color={C.muted} />
  </Card>
);

export default function Rides() {
  const { user } = useAuth();
  const canBook = user.role !== "DRIVER", canPost = ["DRIVER", "TRANSPORTER"].includes(user.role);
  const [open, setOpen] = useState("");
  const [route, setRoute] = useState([]);
  const [f, setF] = useState({});
  const [found, setFound] = useState(null);
  const [mine, setMine] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState(null);
  const [why, setWhy] = useState([]);
  const show = (cities) => setRoute(cities.map((c) => String(c || "").trim()).filter(Boolean));
  const input = (k, label, extra) => <Field label={label} value={f[k] || ""} onChangeText={(t) => setF((o) => ({ ...o, [k]: t }))} {...extra} />;
  const run = (fn) => async () => { try { await fn(); } catch (e) { toast(e.message); } };
  const load = async (t = open) => {
    if (t === "mine") setMine((await api("/rides/mine")).data);
    if (t === "bookings") setBookings((await api("/rides/bookings")).data);
    if (t === "post") {
      setVehicles((await api("/rides/vehicles")).data);
      setWhy((await api("/rides/vehicle-status").catch(() => ({ data: [] }))).data);
    }
  };
  useEffect(() => { run(() => load())(); }, [open]);
  const toggle = (k) => () => setOpen(open === k ? "" : k);

  const search = run(async () => {
    if (!f.from || !f.to) return toast("Kahan se aur kahan tak, dono bharein.");
    show([f.from, f.to]);
    setFound((await api("/rides/search", { query: { from: f.from, to: f.to, kg: f.kg } })).data);
  });
  const book = (r) => run(async () => {
    const { data } = await api(`/rides/${r.id}/book`, { method: "POST", body: { pickup_city: f.from, drop_city: f.to, weight_kg: f.kg, goods_type: f.goods } });
    toast(`Request bhej di. Kiraya ${money(data.amount)}`);
  });
  const post = run(async () => {
    if (!f.vehicle) return toast("Pehle upar se apna vehicle chunein.");
    await api("/rides", { method: "POST", body: { vehicle_id: f.vehicle, cities: (f.cities || "").split(","), departure_at: f.when, available_kg: f.space, price_per_ton: f.price } });
    show((f.cities || "").split(",")); setF({}); toast("Ride post ho gayi");
  });
  const act = (path, label) => <Btn title={label} kind="ghost" onPress={() => confirm(`${label}?`, run(async () => { await api(path, { method: "POST", body: {} }); await load(); }))} />;

  return (
    <View style={{ flex: 1 }}>
    <RouteMap cities={route} />
    <Page onRefresh={run(() => load())}>
      {canBook && <Card>
        {input("from", "Kahan se", { placeholder: "Jaipur" })}{input("to", "Kahan tak", { placeholder: "Delhi" })}
        {input("kg", "Wazan (kg)", { keyboardType: "number-pad" })}{input("goods", "Maal", { placeholder: "Marble" })}
        <Btn title="Truck dhoondein" onPress={search} />
      </Card>}
      {found?.length === 0 && <Empty title="Is route par koi truck nahi" text="Paas ka shehar try karein." />}
      {canBook && found?.map((r) => <Card key={r.id} onPress={() => show(r.route)}>
        <Route from={r.route[0]} to={r.route[r.route.length - 1]} />
        <Meta>{r.route.join(" → ")}{"\n"}{r.departs} · {r.vehicle_number} · {r.company_name}{"\n"}{r.available_kg} kg khali · {money(r.price_per_ton)} per ton</Meta>
        <Btn title="Map par route dekhein" kind="ghost" onPress={() => show(r.route)} />
        <Btn title="Jagah maangein" kind="gold" onPress={book(r)} />
      </Card>)}
      {canPost && <Section icon="add-circle" title="Ride post karein" open={open === "post"} onPress={toggle("post")} />}
      {open === "post" && <>
        {vehicles?.length === 0 && <Card>
          <Text style={{ fontWeight: "800", color: C.bad }}>Abhi ride post nahi kar sakte</Text>
          {why.length === 0 && <Meta>Aapke naam par koi vehicle nahi mila. Transporter se vehicle add karke aapko assign karwayein.</Meta>}
          {why.map((v) => <Meta key={v.vehicle_number}>{v.vehicle_number}: {v.problems.join(", ") || "Refresh karein"}</Meta>)}
        </Card>}
        {vehicles?.map((v) => <Btn key={v.id} title={`${v.vehicle_number} (${v.capacity} ${v.capacity_unit})`} kind={f.vehicle === v.id ? "gold" : "ghost"} onPress={() => setF((o) => ({ ...o, vehicle: v.id }))} style={{ marginBottom: 6 }} />)}
        {input("cities", "Route (comma se alag)", { placeholder: "Jaipur, Gurugram, Delhi", autoCapitalize: "words" })}
        {input("when", "Nikalne ka time", { placeholder: "2026-12-25 18:00" })}
        {input("space", "Khali jagah (kg)", { keyboardType: "number-pad" })}
        {input("price", "Rate per ton (₹)", { keyboardType: "number-pad" })}
        <Btn title="Map par route dekhein" kind="ghost" onPress={() => show((f.cities || "").split(","))} />
        <Btn title="Ride post karein" onPress={post} />
      </>}
      {canPost && <Section icon="car" title="Meri rides" open={open === "mine"} onPress={toggle("mine")} />}
      {open === "mine" && mine.length === 0 && <Empty title="Abhi koi ride nahi" />}
      {open === "mine" && mine.map((r) => <Card key={r.id} onPress={() => show(r.route)}>
        <Route from={r.route[0]} to={r.route[r.route.length - 1]} />
        <Meta>{r.departs} · {r.vehicle_number} · {r.available_kg} kg khali</Meta>
        <Badge value={r.status} />
        {r.status === "OPEN" && <>{act(`/rides/${r.id}/depart`, "Start ride")}{act(`/rides/${r.id}/cancel`, "Cancel ride")}</>}
        {r.status === "DEPARTED" && act(`/rides/${r.id}/complete`, "Complete ride")}
      </Card>)}
      <Section icon="receipt" title="Bookings" open={open === "bookings"} onPress={toggle("bookings")} />
      {open === "bookings" && bookings.length === 0 && <Empty title="Abhi koi booking nahi" />}
      {open === "bookings" && bookings.map((b) => <Card key={b.id} onPress={() => show([b.pickup_city, b.drop_city])}>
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
    </View>
  );
}
