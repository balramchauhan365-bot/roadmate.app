import React from "react";
import { Text } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AuthProvider, useAuth } from "./src/auth";
import { Spinner } from "./src/ui";
import { C } from "./src/theme";
import AuthScreen from "./src/screens/Auth";
import { DriverHome, DriverLoads, DriverOffers, DriverTrips } from "./src/screens/Driver";
import { OpsHome, OpsFreight, OpsAssignments, OpsTrips } from "./src/screens/Ops";
import { More, Notifications } from "./src/screens/Common";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const icon = (name) => ({ color, size }) => <Ionicons name={name} color={color} size={size} />;
const tabOpts = { headerStyle: { backgroundColor: C.primary }, headerTintColor: "#fff", tabBarActiveTintColor: C.primary };

function DriverTabs() {
  return (
    <Tab.Navigator screenOptions={tabOpts}>
      <Tab.Screen name="Home" component={DriverHome} options={{ tabBarIcon: icon("home") }} />
      <Tab.Screen name="Loads" component={DriverLoads} options={{ tabBarIcon: icon("cube") }} />
      <Tab.Screen name="Offers" component={DriverOffers} options={{ tabBarIcon: icon("mail") }} />
      <Tab.Screen name="Trips" component={DriverTrips} options={{ tabBarIcon: icon("navigate") }} />
      <Tab.Screen name="Me" component={More} options={{ tabBarIcon: icon("person") }} />
    </Tab.Navigator>
  );
}
function OpsTabs() {
  return (
    <Tab.Navigator screenOptions={tabOpts}>
      <Tab.Screen name="Home" component={OpsHome} options={{ tabBarIcon: icon("home") }} />
      <Tab.Screen name="Freight" component={OpsFreight} options={{ tabBarIcon: icon("cube") }} />
      <Tab.Screen name="Assignments" component={OpsAssignments} options={{ tabBarIcon: icon("people") }} />
      <Tab.Screen name="Trips" component={OpsTrips} options={{ tabBarIcon: icon("navigate") }} />
      <Tab.Screen name="More" component={More} options={{ tabBarIcon: icon("menu") }} />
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
          <Stack.Screen name="Main" component={user.role === "DRIVER" ? DriverTabs : OpsTabs} options={{ headerShown: false }} />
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

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <Root />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
