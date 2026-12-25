import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View, Pressable } from "react-native";
import { useAuth } from "../auth";
import { Btn, Field } from "../ui";
import { C } from "../theme";

const ROLES = [["TRANSPORTER", "Transporter", "Fleet, bilty aur trips manage karo"], ["BROKER", "Broker", "Loads post karo aur track karo"], ["DRIVER", "Driver", "Loads dhundo aur trip chalao"], ["USER", "User", "Apni requirement ya booking daalo"]];

export default function AuthScreen({ route, navigation }) {
  const isLogin = route.name === "Login";
  const { login, register } = useAuth();
  const [f, setF] = useState({ role: "TRANSPORTER" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF({ ...f, [k]: v });

  const submit = async () => {
    setBusy(true); setErr("");
    try {
      if (isLogin) await login(f.mobile, f.password);
      else await register(f);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.primary }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 20 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: "#fff", fontSize: 32, fontWeight: "900" }}>Roadmate</Text>
        <Text style={{ color: "#B9CFDE", marginBottom: 20 }}>Every load, every mile, on record.</Text>
        <View style={{ backgroundColor: "#fff", borderRadius: 18, padding: 18 }}>
          <Text style={{ fontSize: 22, fontWeight: "800", color: C.ink, marginBottom: 14 }}>{isLogin ? "Welcome back" : "Create your account"}</Text>
          {!isLogin && (
            <>
              {ROLES.map(([v, t, d]) => (
                <Pressable key={v} onPress={() => setF({ ...f, role: v })} style={{ borderWidth: 2, borderColor: f.role === v ? C.primary : C.line, borderRadius: 12, padding: 10, marginBottom: 8 }}>
                  <Text style={{ fontWeight: "800", color: C.ink }}>{t}</Text><Text style={{ color: C.muted }}>{d}</Text>
                </Pressable>
              ))}
              <Field label="First name *" value={f.first_name || ""} onChangeText={set("first_name")} autoCapitalize="words" />
              <Field label="Last name" value={f.last_name || ""} onChangeText={set("last_name")} autoCapitalize="words" />
              <Field label="Email" value={f.email || ""} onChangeText={set("email")} keyboardType="email-address" />
            </>
          )}
          <Field label="Mobile number *" value={f.mobile || ""} onChangeText={set("mobile")} keyboardType="phone-pad" />
          <Field label="Password *" value={f.password || ""} onChangeText={set("password")} secureTextEntry />
          {!!err && <Text style={{ color: C.bad, marginBottom: 8 }}>{err}</Text>}
          <Btn title={busy ? "Please wait…" : isLogin ? "Sign in" : "Create account"} onPress={submit} disabled={busy} />
          <Pressable onPress={() => navigation.navigate(isLogin ? "Register" : "Login")} style={{ marginTop: 14, alignItems: "center" }}>
            <Text style={{ color: C.primary, fontWeight: "700" }}>{isLogin ? "Naya account banao" : "Pehle se account hai? Sign in"}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
