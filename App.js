import React, { useEffect, useState } from "react";
import { AppState, Pressable, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AuthProvider, useAuth } from "./src/auth";
import { Spinner } from "./src/ui";
import { C } from "./src/theme";
import AuthScreen from "./src/screens/Auth";
import { DriverHome, DriverLoads, DriverOffers, DriverTrips } from "./src/screens/Driver";
import { OpsHome, OpsFreight, OpsAssignments, OpsTrips } from "./src/screens/Ops";
import Rides from "./src/screens/Rides";
import Requirements from "./src/screens/Requirements";
import { More, Notifications } from "./src/screens/Common";
import { enableExpoGoLocal, ensureRegistered, getPushStatus, inExpoGo, listenForTaps, showLocalNotification, startPolling } from "./src/push";

const Stack = createNativeStackNavigator();
const navRef = createNavigationContainerRef();
const Tab = createBottomTabNavigator();

const icon = (name) => ({ color, size }) => <Ionicons name={name} color={color} size={size} />;
const tabOpts = { headerStyle: { backgroundColor: C.primary }, headerTintColor: "#fff", tabBarActiveTintColor: C.primary };

function DriverTabs() {
  return (
    <Tab.Navigator screenOptions={tabOpts}>
      <Tab.Screen name="Home" component={DriverHome} options={{ tabBarIcon: icon("home") }} />
      <Tab.Screen name="Requests" component={Requirements} options={{ tabBarIcon: icon("call") }} />
      <Tab.Screen name="Loads" component={DriverLoads} options={{ tabBarIcon: icon("cube") }} />
      <Tab.Screen name="Offers" component={DriverOffers} options={{ tabBarIcon: icon("mail") }} />
      <Tab.Screen name="Share" component={Rides} options={{ tabBarIcon: icon("git-merge") }} />
      <Tab.Screen name="Trips" component={DriverTrips} options={{ tabBarIcon: icon("navigate") }} />
      <Tab.Screen name="Me" component={More} options={{ tabBarIcon: icon("person") }} />
    </Tab.Navigator>
  );
}
function OpsTabs() {
  return (
    <Tab.Navigator screenOptions={tabOpts}>
      <Tab.Screen name="Home" component={OpsHome} options={{ tabBarIcon: icon("home") }} />
      {useAuth().user?.role === "TRANSPORTER" && <Tab.Screen name="Requests" component={Requirements} options={{ tabBarIcon: icon("call") }} />}
      <Tab.Screen name="Freight" component={OpsFreight} options={{ tabBarIcon: icon("cube") }} />
      <Tab.Screen name="Assignments" component={OpsAssignments} options={{ tabBarIcon: icon("people") }} />
      {useAuth().user?.role !== "ADMIN" && <Tab.Screen name="Share" component={Rides} options={{ tabBarIcon: icon("git-merge") }} />}
      <Tab.Screen name="Trips" component={OpsTrips} options={{ tabBarIcon: icon("navigate") }} />
      <Tab.Screen name="More" component={More} options={{ tabBarIcon: icon("menu") }} />
    </Tab.Navigator>
  );
}

function UserTabs() {
  return (
    <Tab.Navigator screenOptions={tabOpts}>
      <Tab.Screen name="Requirement" component={Requirements} options={{ tabBarIcon: icon("add-circle") }} />
      <Tab.Screen name="Booking" component={Rides} options={{ tabBarIcon: icon("git-merge") }} />
      <Tab.Screen name="Me" component={More} options={{ tabBarIcon: icon("person") }} />
    </Tab.Navigator>
  );
}
function Root() {
  const { user, ready } = useAuth();
  if (!ready) return <Spinner />;
  return (
    <Stack.Navigator>
      {user ? (
        <>
          <Stack.Screen name="Main" component={user.role === "DRIVER" ? DriverTabs : user.role === "USER" ? UserTabs : OpsTabs} options={{ headerShown: false }} />
          <Stack.Screen name="Notifications" component={Notifications} options={{ headerStyle: { backgroundColor: C.primary }, headerTintColor: "#fff" }} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={AuthScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={AuthScreen} options={{ headerShown: false }} />
        </>
      )}
    </Stack.Navigator>
  );
}


// Registers this phone for push (real app) or shows in-app alerts (Expo Go).
function PushSetup() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [banner, setBanner] = useState(null);
  const openAlerts = () => { setBanner(null); if (navRef.isReady()) navRef.navigate("Notifications"); };

  useEffect(() => {
    if (!user) return undefined;
    const stops = [];
    // In-app banner: always on in Expo Go; in the real app it is only a back-up (when phone push is not working).
    const showBanner = (n) => { setBanner(n); setTimeout(() => setBanner((b) => (b && b.id === n.id ? null : b)), 7000); };
    if (inExpoGo) enableExpoGoLocal();
    stops.push(startPolling((n) => {
      if (!inExpoGo && getPushStatus().state === "on") return;
      // Expo Go on iPhone: real phone notification; if that is not possible, fall back to the in-app banner.
      if (inExpoGo) { showLocalNotification(n).then((shown) => { if (!shown) showBanner(n); }); return; }
      showBanner(n);
    }));
    if (!inExpoGo) {
      ensureRegistered();
      stops.push(listenForTaps(openAlerts));
      // coming back to the app: if the phone is not registered yet, try again
      const sub = AppState.addEventListener("change", (st) => { if (st === "active") ensureRegistered(); });
      stops.push(() => sub.remove());
    }
    return () => stops.forEach((s) => s());
  }, [user?.id]);

  if (!banner) return null;
  return (
    <Pressable onPress={openAlerts} style={{ position: "absolute", top: insets.top + 6, left: 12, right: 12, backgroundColor: C.primary, borderRadius: 12, padding: 12, elevation: 6, shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 8 }}>
      <Text style={{ color: "#fff", fontWeight: "800" }}>{banner.title || "Roadmate"}</Text>
      {!!banner.message && <Text style={{ color: "#D5E3EE", marginTop: 2 }}>{banner.message}</Text>}
    </Pressable>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer ref={navRef}>
          <StatusBar style="light" />
          <Root />
          <PushSetup />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
