# Roadmate Mobile App (Expo)

Same backend as the website: https://roadmate-backend-g1aa.onrender.com

## Run in Expo Go
```
npm install
npx expo start
```
Phone par Expo Go kholo aur QR scan karo (phone aur laptop same WiFi par ho).
Agar WiFi alag ho: `npx expo start --tunnel`

## Publish so it works from anywhere in Expo Go
```
npm install -g eas-cli
eas login
eas init
npx expo install expo-updates
eas update:configure
eas update --branch default --message "first release"
```

## Real APK (install without Expo Go)
```
eas build -p android --profile preview
```

## Backend URL
`.env` -> EXPO_PUBLIC_API_URL
