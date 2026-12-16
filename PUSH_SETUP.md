# Phone par Instagram jaisi notification (Roadmate)

## Pehle samjho: "This phone is not registered yet" kyu aaya?
Backend bilkul theek hai (offer, accept, reject, cancel, trip status, POD, verification sab par notification banti hai).
Dikkat phone ki taraf thi: phone apna "push token" server ko bhej nahi paya, aur app wajah chhupa leta tha.
Sabse bada karan: **APK me Firebase (Google FCM) ki key judi nahi thi**. Bina uske Android phone ko Google se token milta hi nahi.

Ab app khud batata hai: More (ya Me) tab -> "Phone notifications: ON / OFF" aur OFF ho to saaf karan + button.

## Kya badla (sirf 5 file)
APP:     App.js, src/push.js, src/screens/Common.js
BACKEND: src/utils/push.js, src/routes/extraRoutes.js   (test button ab Google ka jawab bhi check karta hai)

## STEP 1. Firebase key lo (ek baar)
1. https://console.firebase.google.com -> Add project (naam: roadmate).
2. Project ke andar Android icon -> Package name: `com.roadmate.app` (app.json me jo android.package hai wahi) -> Register.
3. `google-services.json` download karo -> roadmate-app folder me rakho (package.json ke bagal me).

## STEP 2. Expo ko Google ki permission do (ek baar)
1. Firebase -> Project settings (gear) -> Service accounts -> "Generate new private key" -> JSON file download.
2. PowerShell me roadmate-app folder me:
   eas credentials
   Android -> preview -> "Google Service Account" -> "Manage your Google Service Account Key for Push Notifications (FCM V1)"
   -> upload ye JSON.   (menu ke naam thode alag ho sakte hain, FCM V1 wala option chuno)

## STEP 3. Naya APK banao
   cd roadmate-app
   npm install
   eas build -p android --profile preview
Build khatam hone par link milega -> phone me APK install karo (purana app upar se install ho jayega).

## STEP 4. Phone me check
1. App kholo, login karo, jab "Allow notifications" puche to **Allow** dabao.
2. More (Me) tab -> "Phone notifications: ON" dikhna chahiye.
3. "Send test notification" dabao -> kuch second me phone ki screen par notification aani chahiye.
4. Ab app band karke kisi dusre phone/website se trip cancel ya approve karo -> yahan notification aayegi.

Agar OFF dikhe to jo line likhi hai wahi karo:
- "Firebase ki key nahi judi"  -> Step 1 aur 3 dobara (google-services.json folder me hai? phir naya build).
- "notification band hai"       -> "Phone settings kholo" dabao -> Notifications ON.
- "server tak nahi pahunch"     -> Render server so raha hai, 1 minute baad "Notification chalu karo" dabao.
Test dabane par "Expo ke paas Firebase key nahi" aaye -> Step 2 dobara.

## Backend GitHub par daalna (apne PC se)
PowerShell me backend folder me (jahan server.js hai):
   git status
   git add src/utils/push.js src/routes/extraRoutes.js
   git commit -m "Test push now checks Google receipt"
   git push
Agar repo abhi connect nahi hai:
   git init
   git remote add origin https://github.com/balramchauhan365-bot/roadmate.backend.git
   git add .
   git commit -m "Roadmate backend with phone push"
   git branch -M main
   git push -u origin main
(.env file .gitignore me hai, wo GitHub par nahi jayegi - sahi hai.)
Render GitHub se auto-deploy karta hai; nahi karta to Render dashboard me "Manual Deploy" dabao.
