# Reggie Alerts app — version 1.1.13

The Android (and later iPhone) app for Reggie. Built with Expo. It talks to the
website through the app API added in plugin 4.0.0:
`https://reggiealerts.com.au/wp-json/reggie/v1/`

Member and business features only — staff and admin stay on the website.
Needs plugin 4.4.14 or later.

## What's in it

- **Find**: look up a plate, message the owner (with your location if you like), stolen vehicles and sightings, cars for sale, check a logbook certificate
- **Garage**: your cars, logbook (accept or decline business entries; type is multi-select; receipt photos), allow or remove businesses, reminders, fuel, sell, report stolen, rego renewal upload, logbook PDF
- **Messages**: one place for everything: About my cars, Car sales, Business enquiries, Reggie team, plus message safety (pause, unblock)
- **Services**: directory search, save, reviews, ask for a quote, claim a business
- **More**: My business (add a card / manage payment with Stripe, edit listing), Customer logbooks (businesses), prize draws, profile, notifications, contact, sign out, delete account

## Where things live

- `src/app/` — every file is a screen
- `src/lib/api.ts` — talks to the website (headers, token, errors)
- `src/lib/auth.tsx` — sign in, register, app/config, app/session
- `src/lib/push.ts` — phone notifications (Expo)
- `src/lib/theme.ts` — charcoal / red / white
- `assets/` — app icon, Android icon layers, notification icon and splash, all made from the Reggie logo
- `app.json` — app name, Android package `com.reggiealerts.app`, website address (`extra.apiBase`)

## Versions

Change `version` in both `app.json` and `package.json`, and bump `android.versionCode`
by 1, for every build you upload to Google Play.

## Building (on GitHub — nothing to install)

- **Android:** every push to `main` runs *Build Android app* (Actions tab). When it finishes, the install file `Reggie-VERSION.apk` is on the **Releases** page. Open that page on your Android phone, tap the .apk, then Install.
- **iPhone:** every push runs *Build iPhone app*, which checks the iPhone app builds and saves a Simulator copy with the run. Installing on a real iPhone needs an Apple Developer account (Apple's rule); once there is one, the signing and TestFlight step gets added to `.github/workflows/build-ios.yml`.

## Changes
- 1.1.13: Confirm-your-email prompt (Garage and Profile) with "Send confirmation link"; sign-up explains safety records; drop-down lists show every choice on white with the selected one red; prize draws removed. Needs website plugin 4.4.21.
- 1.1.12: Free for life for the first 20 businesses: List your business and Claim show the launch offer and spots left, skip the payment choice, and My business shows "Free for life". Needs website plugin 4.4.20.
- 1.1.11: Same app as 1.1.10, rebuilt. The iPhone build now runs on GitHub's Intel Macs (macos-26-intel) because the Apple Silicon Macs were fully booked.
- 1.1.10: Contact us shows the team's email address (ecdi@mail.com, set on the website). No phone number.
- 1.1.9: No real names or phone numbers: sign up with a username, email and password; profile is just a username; visitors' name/contact fields, car profile name/phone switches and car sale phone removed; business listings and claims no longer ask for your name. Page titles shrink to fit beside the logo; bottom menu labels ignore the phone's text size so they always fit. Needs website plugin 4.4.17.
- 1.1.8: Bottom menu labels smaller so they fit on one line; state shown outside the rego plate; stolen vehicles search by state, city, suburb and surrounding distance; suburb/city/state on the stolen report form; marking a message as fake no longer blocks the sender unless the owner switches on "Also stop this sender messaging me". Needs website plugin 4.4.16.
- 1.1.7: "Show my name to the owner" switch when signed in (otherwise the owner sees "From a registered member"); red heading on car messages and black headings on car sale and business messages; Reggie Alerts logo always on the left of the header with the page title centred; fuel economy counts top-ups too. Needs website plugin 4.4.15.
- 1.1.6: Phone notifications without Expo: the app registers its own Firebase (Android) or Apple (iPhone) token as `fcm:…` / `apns:…`, refreshes it while signed in, and the website sends straight to Google/Apple. `google-services.json` (Firebase project reggie-alerts) is wired in through `android.googleServicesFile`.
- 1.1.5: Fix: tapping the bottom menu on the five main screens closed the app (the tab bar tried to use a `navigation` object this router version doesn't pass). The menu now always moves with `router.navigate`. Tested on a web build: every tab, from main and inner screens, with no errors.
- 1.1.4: Named Reggie Alerts. Fuel economy (km/L) and fuel price ($/L) graphs by day/week/month/year, current period red, previous grey (`src/lib/fuelStats.ts`, `src/components/LineChart.tsx`). Bottom menu on every screen (`src/components/BottomNav.tsx`). Cars for sale filters are compact drop-downs. Plates centred on search results and car pages, and always one line. Message sent screen: big centred tick, "Thanks for looking out for your community." Messages: red pills with the message type. Square corners everywhere except number plates.
- 1.1.3: Staff dashboard for admins and staff (More > Staff): the website's staff menu and pages inside the app, opened with a one-time sign-in link (`src/app/staff.tsx`). Stolen map switch also follows the website's answers (stolen list, plate search), and hides every map (owner's sightings, message location) when off. "Report a sighting" button shows just those words with a phone icon. Car action buttons use smaller one-line centred text.
- 1.1.2: Follows the website's stolen-map switch (`config.stolen`). When it's off: no map or sighting pins; the stolen list shows each car's details and police report number, and "Report a sighting" opens the phone's dialler with the police number ready (`src/lib/police.ts`). Same on plate search results for stolen cars.
- 1.1.1: Opening screen shows the whole logo on every phone (Android gets its own image sized for its round splash area). Plate box text smaller so 8 characters fit. Dates are typed and shown as DD-MM-YYYY (sent to the website as YYYY-MM-DD). All on/off switches are red/white/grey. "Get a Verified badge" removed. Car actions (Fuel, Sell, Report stolen, Edit) are buttons above the car card. Logbook PDFs (and PDF receipts) open inside the app with a Download button (`src/app/pdf.tsx`).
- 1.1.0: Business listing subscriptions through the App Store and Google Play (expo-iap, `src/lib/store.ts`); Stripe removed from the app (the website still uses it). Each purchase carries the listing's account ID and is checked by the website before it's finished. Restore purchase and Manage subscription buttons. Opening screen shows the logo with "Alerts" underneath. Every page heading has the Reggie logo to its left.
- 1.0.10: Services: the service choice is a red drop-down, and the "Run a car business?" box sits third, under the second listing.
- 1.0.9: State drop-down text centred. The plate box looks like a real number plate (double black border, like the website). Plate search shows exact matches only (same plate, same state). Message the owner: "What's happening?" is a red drop-down with the new choices, each filling in ready-to-send wording; the "Add where I am" button is gone. The app always uses the Reggie black, red and white colours, with no other themes or seasonal decorations.
- 1.0.8: Map pins: last seen is the Reggie eye (red ring, white ring, black centre); earlier sightings are small black dots on a dashed black line. "Last seen" / "Last known location" now open the Reggie map for that car with its list of sightings (no more Google Maps), and so do the owner's own stolen report and car messages. Colours are black, red and white only (success messages black instead of green, neutral greys).
- 1.0.7: State drop-down moved back under the plate box (still red, still starts on QLD). Stolen vehicles now has a map: where each car was last seen, earlier sightings and the dashed trail between them. Reporting a sighting shows a map: tap where you saw it or use your location, and drag the pin to adjust. Maps are OpenStreetMap, the same as the website (`src/components/Map.tsx`, needs react-native-webview).
- 1.0.6: Find screen: the state is a drop-down (red, starts on QLD) beside the plate box. Car photos show on search results and on the Message the owner screen when the owner has added one. The app re-reads the website's theme whenever it's opened, and redraws in the new colours if it changed.
- 1.0.5: Magenta replaced with the red from the Reggie logo (#D50000) everywhere in the app.
- 1.0.4: New Reggie logo as the app icon (black with the white car and red speed lines), Android round icon, themed-icon outline, notification icon and loading screen. iPhone build added on GitHub.

- 1.0.3: Seasonal decorations on the Find screen from the website's theme: holly and a Christmas tree, Easter eggs and the Easter bunny, New Year fireworks and a party popper.
- 1.0.2: Uses the website's colour theme (Reggie, Black red and gold, Christmas, Easter, New Year), read from app/config when the app starts.
- 1.0.1: Inbox is now Messages (all folders). Customer logbooks for businesses. Add a card / Manage payment for listings. Every screen checked against plugin 4.3.0's real fields (1.0.0 had guessed some). Location for sightings and messages. Logbook PDFs and receipts download and open in the share sheet.
- 1.0.0: First version.
