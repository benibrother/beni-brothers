# Beni Brother's – Shop Manager

All Natural Products ka billing / stock / report app. Yeh GitHub Pages par live chalta hai aur har entry phone ke saath **Firebase (Firestore)** me bhi save hoti hai.

## Files
| File | Kaam |
|---|---|
| `index.html` | Poora app (logo same hai, koi change nahi) |
| `cloud.js` | Firebase login + online save/sync |
| `firebase-config.js` | **Yahan apni Firebase keys paste karni hain** |
| `firestore.rules` | Firebase me paste karne wale security rules |
| `manifest.webmanifest`, `sw.js` | "Add to Home Screen" + offline khulna |
| `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `logo.svg` | Wahi same logo |

## 1) Firebase setup (ek baar)
1. https://console.firebase.google.com > **Add project** (Analytics band rakh sakte ho).
2. **Build > Authentication > Get started > Sign-in method > Email/Password > Enable.**
3. **Authentication > Users > Add user**: apna email + password banao (yehi app me login hoga).
4. **Build > Firestore Database > Create database** (region: `asia-south1` Mumbai, *Production mode*).
5. Firestore > **Rules** tab: `firestore.rules` ka text paste karo > **Publish**.
6. **Project settings (gear) > Your apps > Web (`</>`)** > app register karo > `firebaseConfig` copy karo.
7. GitHub par `firebase-config.js` kholo, pencil (edit) dabao, values paste karo, **Commit**.
8. (Safe side) Authentication > Settings > **Authorized domains** me `USERNAME.github.io` add kar do.

## 2) GitHub par live karna
1. github.com > **New repository** (naam e.g. `beni-shop`, **Public**; free account me Pages ke liye public chahiye).
2. **Add file > Upload files**: is folder ki saari files (index.html, cloud.js, ... sab) drag karo > **Commit**.
3. **Settings > Pages > Source: Deploy from a branch > Branch: `main` / `(root)` > Save.**
4. 1-2 minute baad link: `https://USERNAME.github.io/beni-shop/`

> Repo me sirf code hai, aapka shop data nahi. Data Firebase me login ke peeche hai.

## 3) App me online save chalu karna
App kholo > **More** tab > **Cloud Sync (Firebase)** > Firebase wala email/password > **Login**.
Status `● Online saved` dikhe to har entry cloud me ja rahi hai. Doosre phone par bhi isi tarah login karo, data wahi dikhega.

## Dhyan rakhne wali baatein
- Pehle se phone me jo data hai wo pehli baar login par apne aap cloud me upload ho jaata hai.
- Net na ho to entry phone me save hoti hai aur net aate hi upload ho jaati hai.
- Ek hi item ko ek saath **do phone se** bechoge to stock mismatch ho sakta hai (last save jeet-ta hai). Billing ek phone se karo.
- Weekly Backup (More > Share Backup) abhi bhi lete raho.
- Firebase free plan (Spark) chhoti dukaan ke liye kaafi hai.
