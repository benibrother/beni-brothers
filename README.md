# Beni Brother's – Shop Manager

Billing, stock and report app for All Natural Products. It runs on GitHub Pages. Entries are saved on the phone and, after login, in Firebase (Firestore).

## Files
| File | Purpose |
|---|---|
| `index.html` | The app |
| `cloud.js` | Firebase login and online sync |
| `firebase-config.js` | Your Firebase web config |
| `firestore.rules` | Security rules to publish in Firebase |
| `manifest.webmanifest`, `sw.js` | Add to Home Screen and offline use |
| `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `logo.svg` | Logo and icons |

## Firebase setup (one time)
1. In the Firebase Console, create a project.
2. Enable Authentication > Email/Password and add your user.
3. In Authentication > Settings, turn off sign-up under User actions and add your `github.io` domain under Authorized domains.
4. Create a Firestore database in production mode.
5. Paste `firestore.rules` into the Rules tab and publish.
6. Register a web app and copy its config into `firebase-config.js`.

## GitHub Pages
Upload all files to a public repository. In Settings > Pages, deploy from the `main` branch, `/ (root)`.

## Use
Open the app, go to More > Cloud Sync and log in. "Online saved" means the sync is complete. Take a backup regularly and do not clear the browser's site data.
