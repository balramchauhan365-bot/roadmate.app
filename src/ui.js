import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C, statusTone } from "./theme";
import { api, rows } from "./api";

export const Btn = ({ title, onPress, kind = "primary", disabled, style }) => (
  <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [s.btn, kind === "primary" && { backgroundColor: C.primary }, kind === "gold" && { backgroundColor: C.gold }, kind === "ghost" && { backgroundColor: C.card, borderWidth: 1, borderColor: C.line }, kind === "danger" && { backgroundColor: C.bad }, (disabled || pressed) && { opacity: 0.6 }, style]}>
    <Text style={[s.btnT, kind === "ghost" && { color: C.ink }, kind === "gold" && { color: C.ink }]}>{title}</Text>
  </Pressable>
);

export const Badge = ({ value }) => (
  <View style={[s.badge, { backgroundColor: statusTone(value) + "22" }]}>
    <Text style={[s.badgeT, { color: statusTone(value) }]}>{String(value || "—").replace(/_/g, " ")}</Text>
  </View>
);

export const Card = ({ children, style, onPress }) =>
  onPress ? <Pressable onPress={onPress} style={[s.card, style]}>{children}</Pressable> : <View style={[s.card, style]}>{children}</View>;

export const Field = ({ label, ...p }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={s.label}>{label}</Text>
    <TextInput placeholderTextColor="#7C8694" autoCapitalize="none" style={s.input} {...p} />
  </View>
);

export const Empty = ({ title, text }) => (
  <View style={{ alignItems: "center", padding: 32 }}>
    <Text style={{ fontSize: 16, fontWeight: "700", color: C.ink }}>{title}</Text>
    {!!text && <Text style={{ color: C.muted, textAlign: "center", marginTop: 6 }}>{text}</Text>}
  </View>
);

// Home layout: greeting row + big headline + one hero card with a full-width blue button.
export const HomeHeader = ({ name, headline }) => (
  <View style={{ marginBottom: 20 }}>
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 22 }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.primary, alignItems: "center", justifyContent: "center", marginRight: 12 }}>
        <Ionicons name="navigate" size={20} color="#fff" />
      </View>
      <Text style={{ fontSize: 24, fontWeight: "800", color: C.ink }}>Hello, {name}!</Text>
    </View>
    <Text style={{ fontSize: 34, lineHeight: 40, fontWeight: "900", color: C.ink }}>{headline}</Text>
  </View>
);

const HeroCell = ({ item }) => {
  const inner = (<View><Text style={{ color: C.muted, fontSize: 16 }}>{item.label}</Text><Text style={{ color: C.ink, fontSize: 22, fontWeight: "700", marginTop: 2 }}>{item.value}</Text></View>);
  return item.onPress ? <Pressable style={{ flex: 1 }} onPress={item.onPress}>{inner}</Pressable> : <View style={{ flex: 1 }}>{inner}</View>;
};
// rows: [{label, value, onPress?}] or [[left, right], ...] for two columns
export const HeroCard = ({ rows, cta, onCta }) => (
  <View style={{ marginBottom: 18, borderRadius: 24, borderWidth: 2, borderColor: C.primary, backgroundColor: C.field, overflow: "hidden" }}>
    <View style={{ paddingHorizontal: 22 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: "row", paddingVertical: 16, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
          {Array.isArray(r) ? r.map((x, j) => (
            <View key={j} style={{ flex: 1, flexDirection: "row" }}>{j > 0 && <View style={{ width: 1, backgroundColor: C.line, marginRight: 18 }} />}<HeroCell item={x} /></View>
          )) : <HeroCell item={r} />}
        </View>
      ))}
    </View>
    <Pressable onPress={onCta} style={({ pressed }) => ({ backgroundColor: C.primary, paddingVertical: 18, alignItems: "center", opacity: pressed ? 0.8 : 1 })}>
      <Text style={{ color: "#fff", fontSize: 20, fontWeight: "800" }}>{cta}</Text>
    </Pressable>
  </View>
);

export const Spinner = () => <View style={{ padding: 40 }}><ActivityIndicator color={C.primary} size="large" /></View>;

export const Title = ({ children, sub }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={{ fontSize: 30, fontWeight: "800", color: C.ink }}>{children}</Text>
    {!!sub && <Text style={{ color: C.muted, marginTop: 2 }}>{sub}</Text>}
  </View>
);

export const Route = ({ from, to }) => (
  <Text style={{ fontSize: 17, fontWeight: "800", color: C.ink }}>{from || "Pickup"}  →  {to || "Drop"}</Text>
);

export const Meta = ({ children }) => <Text style={{ color: C.muted, marginTop: 3 }}>{children}</Text>;

// Safe-area friendly scroll screen with pull to refresh
export function Page({ children, onRefresh, refreshing }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}>
      {children}
    </ScrollView>
  );
}

// Loads a list endpoint; returns [data, reload, refreshing, error]
export function useList(path, query) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const key = JSON.stringify(query || {});
  const load = useCallback(async () => {
    try { setErr(""); setData(rows(await api(path, { query: query ? { limit: 100, ...query } : { limit: 100 } }))); }
    catch (e) { setErr(e.message); setData((d) => d || []); }
  }, [path, key]);
  useEffect(() => { load(); }, [load]);
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  return [data, load, refresh, refreshing, err];
}

export function ListScreen({ path, query, render, emptyTitle, emptyText, header }) {
  const [data, , refresh, refreshing, err] = useList(path, query);
  if (!data) return <Spinner />;
  return (
    <FlatList style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 120 }} data={data}
      keyExtractor={(i, n) => String(i.id ?? n)} refreshing={refreshing} onRefresh={refresh}
      ListHeaderComponent={<>{header}{!!err && <Text style={s.err}>{err}</Text>}</>}
      ListEmptyComponent={<Empty title={emptyTitle || "Nothing here yet"} text={emptyText} />}
      renderItem={({ item }) => render(item)} />
  );
}

export const confirm = (msg, yes) => Alert.alert("Confirm", msg, [{ text: "No", style: "cancel" }, { text: "Yes", onPress: yes }]);
export const toast = (msg) => Alert.alert(msg);

const s = StyleSheet.create({
  btn: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, alignItems: "center", marginTop: 8 },
  btnT: { color: "#fff", fontWeight: "700", fontSize: 15 },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 },
  badgeT: { fontSize: 11, fontWeight: "800" },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.line },
  label: { fontWeight: "600", color: C.ink, marginBottom: 5 },
  input: { backgroundColor: C.field, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 16, color: C.ink },
  err: { color: C.bad, backgroundColor: "#3B1C1F", padding: 10, borderRadius: 8, marginBottom: 10 },
});
