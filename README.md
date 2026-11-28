# Groundtruth: יומן ממצאים לגלאי מתכות

אפליקציית שטח לגלאי מתכות: מעקב GPS חי על מפה, "רצועת כיסוי" שמראה איפה הסליל כבר עבר, וממצאים ממוספרים עם תמונות, עומק ו־Signal ID. הכול נשמר על הטלפון עצמו (IndexedDB). אין שרת ואין חשבון.

זה **אתר סטטי לגמרי**: HTML, CSS ו־JS בלי build ובלי backend. אפשר לארח אותו בכל מקום שמגיש קבצים ב־**HTTPS**.

## מה יש בה

- **מעקב חי:** `Start tracking` מקליט את המסלול מה־GPS של הטלפון. נקודות עם דיוק גרוע מהסף (ברירת מחדל ±20 m) לא נכנסות. השהיה (`Pause`) יוצרת קטע חדש, כדי שלא יימתח קו מעל הפער.
- **רצועת כיסוי:** המסלול מצויר ברוחב הנפנוף שלך (Sweep width, ברירת מחדל 1 m), כך שרואים חורים בכיסוי. ציד נוכחי בירוק־ליים, ציידים קודמים באותו אזור בכחול.
- **סינון קפיצות:** `Kalman filter` קל שמותאם להליכה עם גלאי, וזורק מיקומים שדורשים מהירות לא הגיונית להליכה. אפשר לכבות ב־Settings.
- **מדדים:** מרחק הליכה, שטח מכוסה (m² או ha), **New ground**, כלומר כמה מהשטח לא כוסה באף ציד קודם, מספר ממצאים וזמן פעיל.
- **רישום ממצא:** כפתור `Log find`. ברירת המחדל למיקום היא **ממוצע** של מדידות ה־GPS בזמן שהטופס פתוח: עומדים במקום, ממלאים פרטים, וכל כמה שניות המיקום מתהדק (ממוצע משוקלל לפי הדיוק). אפשר גם מיקום מה־EXIF של התמונה, מהמסלול לפי שעה, קואורדינטות, או מיקום ידני על המפה עם כוונת.
- **מפה:** לוויין (Esri World Imagery) או מפת רחובות (OpenStreetMap, בגוון כהה ב־dark mode), עם זום עד רמה 22.
- **ייבוא וייצוא:** ייבוא GPX ממכשיר אחר, ייצוא GPX (מסלול + waypoints) ו־CSV, וגיבוי מלא ל־JSON כולל תמונות, עם שחזור.
- **שפות:** אנגלית, רוסית ועברית, עם החלפה מראש תפריט ה־⋯. בעברית הממשק עובר ל־RTL, ותאריכים, מספרים ויחידות מותאמים לשפה (שטחים גדולים בדונם). ברירת המחדל לפי שפת הטלפון. התרגומים נמצאים ב־`i18n.js`, ושפה חדשה מוסיפים על ידי העתקת הבלוק של `en`.
- **אופליין:** Service worker שומר את האפליקציה ואת אריחי המפה שכבר ראית (עד 2500 אריחים).

## אירוח

GPS, Service worker והתקנה למסך הבית עובדים רק ב־`https://` (או `localhost`).

### GitHub Pages

```bash
cd groundtruth-field
git init && git add . && git commit -m "Groundtruth field app"
gh repo create groundtruth --public --source=. --push
gh api -X POST repos/{owner}/groundtruth/pages -f "source[branch]=main" -f "source[path]=/"
```

אחרי דקה האפליקציה זמינה ב־`https://<user>.github.io/groundtruth/`.

### Cloudflare Pages / Netlify

גוררים את התיקייה ל־dashboard, או מריצים:

```bash
npx wrangler pages deploy . --project-name groundtruth
```

### Homelab (Docker + nginx)

```bash
docker build -t groundtruth .
docker run -d --name groundtruth -p 8080:80 --restart unless-stopped groundtruth
```

צריך reverse proxy עם TLS לפני הקונטיינר (Caddy, Traefik, nginx proxy manager), או Cloudflare Tunnel:

```bash
cloudflared tunnel --url http://localhost:8080
```

### בדיקה מקומית על המחשב

```bash
python3 -m http.server 8080
# http://localhost:8080
```

`localhost` נחשב מאובטח, אז זה עובד במחשב. בטלפון צריך כתובת HTTPS אמיתית.

## התקנה בטלפון

- **Android (Chrome):** פותחים את הכתובת, תפריט ⋮ ואז `Install app` (או מתפריט ה־⋯ באפליקציה).
- **iPhone (Safari):** כפתור Share ואז `Add to Home Screen`.

אפליקציה מותקנת נפתחת במסך מלא, ו־iOS לא מוחק את הנתונים שלה אחרי שבוע בלי שימוש, כמו שהוא עושה לאתרים רגילים.

## בשטח

- **המסך צריך להישאר דלוק.** דפדפנים עוצרים את ה־GPS כשהטלפון ננעל או כשהאפליקציה ברקע. האפליקציה מבקשת `Wake Lock` כדי שהמסך לא יכבה בזמן מעקב. אם המסך כבה, המעקב ממשיך כשחוזרים, והפער נשמר כקטע נפרד.
- **סוללה:** GPS ומסך דלוק צורכים הרבה. כדאי לקחת power bank לציד ארוך.
- **Sweep width** הוא רוחב הנפנוף בפועל, לא קוטר הסליל. מכיילים בהגדרות.
- **דיוק:** GPS של טלפון נותן בדרך כלל ±3–8 m בשטח פתוח. הרצועה מראה מגמה, לא סנטימטרים.
- **גיבוי:** הנתונים קיימים רק במכשיר. "Back up all data" מהתפריט מדי פעם, ובמיוחד לפני ניקוי נתוני דפדפן או החלפת טלפון.

## דיוק מיקום ומקלט חיצוני

GPS של טלפון נותן בדרך כלל ±5–10 m וקופץ. הסינון והמיצוע באפליקציה מקטינים את הרעש, אבל לא מתקנים סטייה קבועה. לדיוק של פחות ממטר, או של סנטימטרים, צריך מקלט GNSS חיצוני ב־Bluetooth. האפליקציה לא צריכה שום שינוי: ברגע שהטלפון משתמש במקלט כמקור המיקום, הדפדפן מקבל ממנו את המיקום.

**iPhone:** רק מקלט עם הסמכת MFi שהאפליקציה שלו מזינה את ה־Location Services של iOS, למשל Bad Elf Flex. לוחות בלי MFi (ArduSimple, SparkFun) לא יכולים להזין אפליקציות ב־iPhone.

**Android:** כל מקלט Bluetooth שמוציא NMEA, יחד עם אפליקציית mock location (GNSS Master, Bluetooth GNSS או Lefebure NTRIP Client):

1. מפעילים Developer options בטלפון.
2. ב־`Developer options → Select mock location app` בוחרים את האפליקציה.
3. באפליקציה מחברים את המקלט, ואם יש שירות תיקונים, מגדירים NTRIP.

**תיקוני RTK בישראל (לדיוק סנטימטרים):** המרכז למיפוי ישראל מפעיל שירות RTK בתשלום (הרשמה ב־gov.il). יש גם שירותים בינלאומיים חינמיים כמו RTK2go, אבל הם דורשים תחנת בסיס קרובה, בערך עד 10 ק"מ.

אחרי שהמקלט מחובר, ב־Settings מורידים את "Ignore GPS worse than" ל־±1 m, או ל־±0.5 m כדי להקליט רק נקודות עם RTK fix. ליד הדיוק יופיע `sub-meter` או `RTK`.

אם הדיוק מעל 500 m, כנראה ש־Precise Location כבוי. ב־iPhone: `Settings → Privacy & Security → Location Services → Safari Websites → Precise Location`.

## קיצורי מקלדת (דסקטופ)

`N` רישום ממצא · `T` התחלה או השהיה של מעקב · `L` מעקב אחרי המיקום · `B` רצועות כיסוי · `H` ציידים קודמים · `F` התאמת המפה לציד · `Esc` סגירה

## מקורות מפה

- לוויין: Esri World Imagery, לשימוש אישי בהיקף קטן. לשימוש כבד או מסחרי צריך מפתח ArcGIS.
- מפת רחובות: אריחי OpenStreetMap, לשימוש אישי קל בלבד לפי מדיניות האריחים שלהם. לשימוש כבד צריך ספק אריחים אחר.

להחלפת ספק, עורכים את `tiles` ב־`app.js` ואת `TILE_HOSTS` ב־`sw.js`.

## מבנה

```
index.html            app shell
i18n.js               UI strings: English, Russian, Hebrew
app.css               Klyro design tokens + layout
app.js                map, GPS tracking, coverage, finds, IndexedDB, import/export
sw.js                 offline cache (app shell + map tiles)
manifest.webmanifest  PWA install
vendor/               Leaflet 1.9.4, exifr 7.1.3 (with licenses)
fonts/                Instrument Sans, Instrument Sans Condensed, JetBrains Mono
icons/                app icons
Dockerfile, nginx.conf  homelab hosting
```

## עדכון גרסה

אחרי שינוי קבצים, מעלים את המספר ב־`SHELL_CACHE` ב־`sw.js` (למשל `gt-shell-v2`), כדי שטלפונים יורידו את הגרסה החדשה.

## מבנה הנתונים

נקודת מסלול: `[lat, lon, unixSeconds, accuracyM, segmentBreak]`. ממצא: `{id, hunt, title, cat, at, depth, vdi, notes, lat, lon, src, acc, photos: [{t, f}]}`. התמונות נשמרות כ־Blob ב־store נפרד (`photos`).
