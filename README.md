# melding

Break the ice.

## Start here

- **Android** — Download melding.apk to a phone with Android 8 or later and a current Android System WebView. Open it in Files, approve installation from that source if prompted, then tap Install and Open. You can revoke that permission afterward. This is a development-signed build for personal installation. The embedded app works from the first launch in airplane mode. No network permission is requested.
- **Computer** — Save melding.html and open it in a current browser. It contains the fonts, application and questions. File previews may block scripts. Local storage for file URLs depends on the browser.
- **Installable web version** — Serve the contents of dist/ on an HTTPS site you control. This exposes the questions to anyone with access to that site. On Android, open the site in Chrome, let it load completely, then use the browser menu to install it on the home screen. Open once online, switch to airplane mode and reopen to check the cache. Clearing site data removes saved settings, session state and the offline cache. For desktop testing run `python -m http.server 8080 --directory dist` and visit http://localhost:8080/ on the same machine.

## Facilitate

Tap Start melding for 15 minutes with mixed topics, two minutes per question and five-second transitions. Tap a setting to change it. Collection supports multiple choices. Choose Infinite under Activity duration to advance by hand. Previous revisits the actual prompt. Change question replaces a timed prompt within its stage, or advances an untimed activity. The plus adds 30 seconds to both the question and the session. End offers a closing round or an immediate finish. Finish returns home.

The timer budgets for the closing round and the fades. Short sessions can skip the middle stage. A small remainder may lengthen the last conversation round. Backgrounding pauses timed sessions. Returning during a transition resumes at the next prompt, paused. Settings and session history stay in local storage. The app never asks for answers.

## Question bank

The English Questions tab of melding_questions is preserved in data/original-questions.csv. Its 7,968 rows include 249 openings, 7,619 regular prompts and 100 closings. See data/import-report.json for the source, counts and anomalies. The structural checks found none. Original wording is preserved, including any editorial errors. No translations are included. Another language can use the same seven columns in a separate export with localized interface labels and selection rules.

Column G marked Yes takes priority, then F marked Yes. Both flags are retained and any conflict is logged. Neither marked means regular. Category and tone never override these flags. Tone and collection apply to regular questions. Casual accepts Casual and Curious, Reflective accepts Reflective and Thoughtful, Playful uses humor and imagination categories or playful phrases, and Mixed uses all tones. When the tone has no matches, collection takes priority. data/collection-mapping.json maps source categories. Water keywords in the text or theme also add Rivers, seas and oceans. See web/app.js for the keyword lists.

Selection tracks used IDs and normalized text until the pool runs out. It compares the six most recent prompts by subject, structure, shared words, category and theme. Similarity is approximate. A narrow filter can produce related prompts.

## Build and update

The web app uses plain JavaScript and CSS. web/ holds the editable interface and locally bundled Syne and DM Sans fonts with licenses. worker.js supplies cache behavior. The Python builder generates icons, data.js, questions.json, the versioned dist/ web build and the single-file edition. The Android project wraps that exact file in a platform WebView.

Test environment — Debian 13, Python 3.12.16, Chromium 158.0.8127.0, OpenJDK 21.0.13.1, Android SDK platform 35 and Build Tools 35.0.0, Bash and zip. Android minimum API 26, target 35. Run from this folder.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install pillow==13.0.0 fonttools==4.61.1 brotli==1.2.1 playwright==1.62.0
python build.py
# With ANDROID_HOME pointing to the Android SDK
bash android/build.sh
python tests/verify.py
python -m playwright install chromium
python tests/browser.py
```

Set CHROME to an existing Chromium executable to skip the browser download. Tests overwrite the twelve PNGs in screenshots/. They use real fades and shorten waiting times for selected rounds. Verification checks the APK against the standalone file when present. For web-only changes move the previous APK outside the folder before verification.

To update prompts, export the Questions tab as UTF-8 CSV, preserve its header and replace data/original-questions.csv. Run the same build and checks. Review the import summary before distribution. Keep all three pools populated. Publish all dist files together or replace the standalone HTML. A changed bank clears incompatible session progress.

The Android script generates a local development key in ~/.android/melding-debug.jks on first use. The private key is excluded from the archive. Keep your own key for future upgrades. A rebuild with a different key requires uninstalling the old app first, which clears local settings. For distribution use your own protected release signing process and increment versionCode in android/AndroidManifest.xml. The APK was signature-checked and its contents verified. Physical Android installation was not tested.
