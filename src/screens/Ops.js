import React, { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { api, rows, fmtDateTime, money } from "../api";
import { useAuth } from "../auth";
import { Badge, Btn, Card, ListScreen, Meta, Page, Route, Spinner, Title, confirm, toast } from "../ui";
import { TripCard } from "./Driver";
import { C } from "../theme";

const Kpi = ({ label, value, onPress }) => (
  <Card style={{ width: "48%" }} onPress={onPress}>
    <Text style={{ fontSize: 26, fontWeight: "900", color: C.ink }}>{value ?? "—"}</Text><Meta>{label}</Meta>
  </Card>
);

export function OpsHome({ navigation }) {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const safe = (p) => api(p, { query: { limit: 100 } }).then(rows).catch(() => []);
    if (user.role === "ADMIN") {
      const j = await api("/admin/dashboard").catch(() => ({ data: {} }));
      return setD({ admin: j.data || {} });
    }
    const [freights, trips, asg] = await Promise.all([safe("/freights"), safe("/trips"), safe("/assignments")]);
    setD({ freights, trips, asg });
  }, [user.role]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Spinner />;
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  const go = (n) => () => navigation.navigate(n);

  if (d.admin) {
    const a = d.admin;
    return (
      <Page onRefresh={refresh} refreshing={refreshing}>
        <Title sub="Platform overview">Hello, {user.first_name}!</Title>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
          <Kpi label="Users" value={a.total_users} /><Kpi label="Companies" value={a.total_companies} />
          <Kpi label="Drivers" value={a.total_drivers} /><Kpi label="Vehicles" value={a.total_vehicles} />
          <Kpi label="Freight" value={a.total_freights} onPress={go("Freight")} /><Kpi label="Trips" value={a.total_trips} onPress={go("Trips")} />
        </View>
        <Meta>Company / driver / vehicle verification ke liye website use karein.</Meta>
      </Page>
    );
  }
  const live = d.trips.filter((t) => !["CLOSED", "CANCELLED", "DELIVERED"].includes(t.status));
  return (
    <Page onRefresh={refresh} refreshing={refreshing}>
      <Title sub="Aapka kaam ek nazar me">Hello, {user.first_name}!</Title>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
        <Kpi label="Open freight" value={d.freights.filter((f) => ["DRAFT", "PUBLISHED"].includes(f.status)).length} onPress={go("Freight")} />
        <Kpi label="Live trips" value={live.length} onPress={go("Trips")} />
        <Kpi label="Pending offers" value={d.asg.filter((a) => ["OFFERED", "REQUESTED", "ACCEPTED"].includes(a.status)).length} onPress={go("Assignments")} />
        <Kpi label="Total freight" value={d.freights.length} onPress={go("Freight")} />
      </View>
    </Page>
  );
}

export function OpsFreight() {
  const [tick, setTick] = useState(0);
  const act = (fn, ok) => async () => { try { await fn(); toast(ok); setTick((t) => t + 1); } catch (e) { toast(e.message); } };
  return (
    <ListScreen key={tick} path="/freights" emptyTitle="Koi freight nahi" emptyText="Nayi freight website se banayein."
      header={<Title sub="Publish karein ya cancel karein">Freight</Title>}
      render={(r) => (
        <Card>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ color: C.muted, fontWeight: "700" }}>{r.freight_id}</Text><Badge value={r.status} /></View>
          <Route from={r.source_city} to={r.destination_city} />
          <Meta>{[r.goods_type, r.vehicle_type, r.required_capacity && `${r.required_capacity} ${r.capacity_unit || ""}`].filter(Boolean).join(" · ")}</Meta>
          <Meta>Pickup {fmtDateTime(r.pickup_start)}  ·  {money(r.rate ?? r.fare)}</Meta>
          {r.status === "DRAFT" && <Btn kind="gold" title="Publish to drivers" onPress={act(() => api(`/freights/${r.id}/publish`, { method: "PATCH" }), "Freight publish ho gayi")} />}
          {r.status === "DELIVERED" && <Btn title="Close" onPress={act(() => api(`/freights/${r.id}/status`, { method: "PATCH", body: { status: "CLOSED" } }), "Freight close ho gayi")} />}
          {!["CANCELLED", "CLOSED", "DELIVERED", "EXPIRED"].includes(r.status) && <Btn kind="ghost" title="Cancel" onPress={() => confirm("Ye freight cancel karein?", act(() => api(`/freights/${r.id}/cancel`, { method: "PATCH" }), "Freight cancel ho gayi"))} />}
        </Card>
      )} />
  );
}

export function OpsAssignments() {
  const [tick, setTick] = useState(0);
  const act = (fn, ok) => async () => { try { await fn(); toast(ok); setTick((t) => t + 1); } catch (e) { toast(e.message); } };
  return (
    <ListScreen key={tick} path="/assignments" emptyTitle="Koi assignment nahi" emptyText="Matching website se driver + vehicle chun kar offer bhejein."
      header={<Title sub="Kaun sa driver kaun sa load le ja raha hai">Assignments</Title>}
      render={(r) => (
        <Card>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ color: C.muted, fontWeight: "700" }}>{r.freight_number}</Text><Badge value={r.status} /></View>
          <Route from={r.source_city} to={r.destination_city} />
          <Meta>{[[r.driver_first_name, r.driver_last_name].filter(Boolean).join(" "), r.vehicle_number].filter(Boolean).join(" · ")}</Meta>
          {r.status === "ACCEPTED" && <Btn kind="gold" title="Confirm" onPress={act(() => api(`/assignments/${r.id}/status`, { method: "PATCH", body: { status: "ASSIGNED" } }), "Assignment confirm ho gaya")} />}
          {r.status === "ASSIGNED" && <Btn kind="gold" title="Start trip" onPress={act(() => api("/trips", { method: "POST", body: { assignment_id: r.id } }), "Trip ban gayi")} />}
          {!["CANCELLED", "REJECTED", "COMPLETED"].includes(r.status) && <Btn kind="ghost" title="Cancel" onPress={() => confirm("Ye assignment cancel karein?", act(() => api(`/assignments/${r.id}/cancel`, { method: "PATCH" }), "Cancel ho gaya"))} />}
        </Card>
      )} />
  );
}

const OPS_NEXT = { ASSIGNED: ["PICKUP_STARTED", "Start pickup"], PICKUP_STARTED: ["PICKED_UP", "Picked up"], PICKED_UP: ["IN_TRANSIT", "In transit"], IN_TRANSIT: ["DELIVERED", "Mark delivered"], DELIVERED: ["CLOSED", "Close trip"] };

export function OpsTrips() {
  const [tick, setTick] = useState(0);
  const act = (fn, ok) => async () => { try { await fn(); toast(ok); setTick((t) => t + 1); } catch (e) { toast(e.message); } };
  return (
    <ListScreen key={tick} path="/trips" emptyTitle="Koi trip nahi"
      header={<Title sub="Pickup se delivery tak">Trips</Title>}
      render={(r) => {
        const nx = OPS_NEXT[r.status];
        return (
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ color: C.muted, fontWeight: "700" }}>{r.freight_number}</Text><Badge value={r.status} /></View>
            <Route from={r.source_city} to={r.destination_city} />
            <Meta>{[[r.driver_first_name, r.driver_last_name].filter(Boolean).join(" "), r.vehicle_number].filter(Boolean).join(" · ")}</Meta>
            {!!r.delivered_at && <Meta>Delivered {fmtDateTime(r.delivered_at)}</Meta>}
            {nx && <Btn kind="gold" title={nx[1]} onPress={act(() => api(`/trips/${r.id}/status`, { method: "PATCH", body: { status: nx[0] } }), nx[1] + " ho gaya")} />}
            {["ASSIGNED", "PICKUP_STARTED", "PICKED_UP"].includes(r.status) && <Btn kind="ghost" title="Cancel trip" onPress={() => confirm("Ye trip cancel karein?", act(() => api(`/trips/${r.id}/cancel`, { method: "PATCH" }), "Trip cancel ho gayi"))} />}
          </Card>
        );
      }} />
  );
}
