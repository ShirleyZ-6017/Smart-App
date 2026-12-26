# GivenAt

GivenAt is a SMART on FHIR app for people who take several medications, and for the family and caregivers who help them. Medications, notes, and a shared schedule are in one place, so everyone can see whether this morning's medications were taken. At a visit, the patient can share a health summary with a QR code instead of filling in the same form again. It is a static site for GitHub Pages and signs in to the SMART Health IT R4 sandbox.

> **Demo only.** Caregiver entries are saved on a public test server that anyone can read and that may be cleared. Do not enter real names or health information, and do not rely on this app for real care.

## Launch instructions for reviewers

- **First URL to open:** https://shirleyz-6017.github.io/Smart-App/
- **Sandbox:** SMART Health IT R4 sandbox (https://launch.smarthealthit.org). The app connects to it automatically.
- **Launch mode:** Patient standalone launch.
- **Settings to enter:** None. The client ID (`my_web_app`), scopes, and FHIR server URL are already set in `launch.html`.

1. Open the first URL and select **Sign in**. GivenAt lists 12 suggested sandbox patients. Choose **Ms. Christin Stiedemann**, the first one. She has medications, allergies, conditions, and results.
2. On the sandbox sign-in page, she is already selected. Select **Login**. Keep the password the page fills in; if it is empty, any text works.
3. Approve the access request. The sandbox sends you back to the app.
4. On **Who are you?**, select **I'm the patient**. To try it as a caregiver, enter a made-up name and select **Continue**.

**A successful launch shows:** the Medications tab, with "You are the patient" (or your caregiver name) at the top and the message "Updated at [time]". The Patient tab shows the patient's name, conditions, and recent results.

The sandbox is public and its patients can change. If she is missing, choose anyone else on the list. Mr. Abdul Koepp has no allergies recorded.

If the patient has no scheduled doses, select **Set times** on a medication, save a time, and the dose appears under **Today's doses**.

## Requirement 1: Working app and clear purpose

GivenAt is for patients who manage several medications, and for the family members and other caregivers who share their care. When several people help, it is easy to lose track of whether a dose was already given. GivenAt puts medications, shifts, and notes in one shared place. Patients can record their own doses and share a health summary at a visit.

The starter app signed a patient in, listed parts of their record, and created a health link. I added:

- Today's doses, marked Upcoming, Due now, Overdue, Taken, or Skipped
- Recording a dose as taken, given earlier, or skipped with a reason, with a check for doses someone else already recorded
- Reminder times and calendar reminders
- A shared caregiver schedule and shared notes
- A choice of patient or caregiver name, so each entry shows who made it
- A health summary the patient reviews before sharing, with medications, allergies, and conditions, protected by a passcode and an expiry time
- English and French, following the browser's language, with a button to switch

## Requirement 2: FHIR data retrieval and use

The app connects to the SMART Health IT R4 sandbox. Each search uses the patient ID that came back from sign-in (`client.patient.id`), so it only asks for that patient's records.

| Resource | Example request | How the app uses it |
| --- | --- | --- |
| `Patient` | `client.patient.read()` | Name, gender, birth date, age |
| `Condition` | `Condition?patient={id}` | Current and past conditions |
| `Observation` | `Observation?patient={id}&code={LOINC codes}` | Newest height, blood pressure, HDL, LDL |
| `AllergyIntolerance` | `AllergyIntolerance?patient={id}` | Allergies and intolerances in the shared summary |
| `MedicationStatement` | `MedicationStatement?patient={id}&status=active` | Current medications and doses |
| `MedicationRequest` | `MedicationRequest?patient={id}&status=active` | Used only if there are no active statements |
| `Medication` | Included with the two searches above | Medication name |
| `MedicationAdministration` | `MedicationAdministration?patient={id}` | Doses taken or skipped |
| `Schedule` | `Schedule?actor=Patient/{id}` | Caregiver shifts |
| `Task` | `Task?patient={id}` | Reminder times, and who is signed in |
| `Communication` | `Communication?patient={id}` | Notes |

A `MedicationAdministration` created by the app points to the patient in `subject`, and to the medication record it belongs to in `request` or `supportingInformation`.

## Requirement 3: SMART workflow and settings

The app uses the `fhirclient` JavaScript library, version 3.0.1.

| Setting | Value in this app |
| --- | --- |
| Launch type | Standalone. The app starts the launch itself, and `launch/patient` asks the sandbox to supply the patient. |
| FHIR server (`iss`) | `https://launch.smarthealthit.org/v/r4/sim/{launch options}/fhir`, built in `launch.html` |
| Client ID | `my_web_app`. It is a public name for the app, not a secret. |
| Redirect URI | `https://shirleyz-6017.github.io/Smart-App/index.html` |

| Scope | Why it is requested |
| --- | --- |
| `launch/patient` | Asks the sandbox to supply the patient |
| `openid fhirUser` | Identifies the signed-in user |
| `patient/Patient.read`, `Condition.read`, `Observation.read` | Patient tab |
| `patient/MedicationStatement.read`, `MedicationRequest.read`, `Medication.read` | Medication list |
| `patient/MedicationAdministration.read` and `.write` | Doses taken or skipped |
| `patient/Schedule.read` and `.write` | Caregiver shifts |
| `patient/Task.read` and `.write` | Reminder times and sign-in records |
| `patient/Communication.read` and `.write` | Notes |
| `patient/AllergyIntolerance.read` | Allergies in the shared summary |
| `patient/Immunization.read` | Left from the starter app. Not used in this version. |

1. `launch.html` lists 12 suggested sandbox patients. The chosen patient's ID goes into the launch options, so the sandbox offers that patient on its sign-in page.
2. `launch.html` calls `FHIR.oauth2.authorize()`. The library reads the server's SMART configuration and sends the browser to the authorization server.
3. The user signs in and approves access. The server sends the browser back to `index.html` with a one-time authorization code.
4. `index.html` calls `FHIR.oauth2.ready()`. The library exchanges the code for an access token and returns a client.
5. The client sends the access token with each FHIR request.

The server may grant fewer scopes than the app asks for. If a request is refused, that part of the page shows an error message.

## Requirement 4: Accurate and understandable information

- A missing patient detail or result shows "Not recorded".
- "No current conditions are recorded" and "Health conditions could not be loaded" are separate messages, so a failed request does not look like an empty record.
- If medications, doses, or reminder times cannot be loaded, today's dose list is hidden and the app tells caregivers to check with each other first.
- Doses are shown exactly as recorded and are not rounded. Results such as height are rounded to at most 2 decimals, in the app and in the shared summary.
- If the record has no exact times, the app says "No exact times set" and does not guess.
- Allergies appear only when reviewing the shared summary. The app does not check medications against them, and it does not say whether another dose is safe.

## Requirement 5: Responsible development

- **Synthetic data:** All patient data comes from the SMART Health IT sandbox and is synthetic. Caregivers are told to use made-up names.
- **Secret protection:** The app is a public client, so there is no client secret. No tokens or passwords are in this repository. A shared summary link and its passcode are remembered in the browser that made them until the link expires or is stopped. The access token is kept in the browser's session storage and is cleared when the person signs out.
- **Limitations:** Caregivers choose a name without a password, so names are not verified. Entries are saved on a public test server. The shared summary is encrypted, but it is stored on a public demo service. Two people saving the same dose at the same moment could both be recorded. The app is a demo and is not for real care.

## Requirement 6: Kill the Clipboard

Patients are intended users of GivenAt. After sign-in they choose **I'm the patient**, record their own doses, and share a health summary at a visit with a QR code (a SMART Health Link).

**Try it**

1. Sign in, select **I'm the patient**, then **Share my health summary**.
2. Select **Review what to share**. Check the list and untick any section you want to leave out.
3. Select **Create link and QR code**. Note the 6-digit passcode.
4. Scan the QR code with a phone, or select **See what the clinic sees**. Enter the passcode.
5. Select **Stop sharing**. The link no longer opens. If you do not, it works for 3 days.

The viewer follows the language of the reader's browser, English or French. **EN** or **FR** at the top right switches it.

| The patient shows this | The clinic opens this |
| --- | --- |
| <img src="docs/share-screen.png" alt="GivenAt share screen with a passcode, QR code, expiry time, and Stop sharing button" width="300"> | <img src="docs/clinic-view.png" alt="Health summary in the viewer, with patient, medications, allergies, active problems, and results" width="480"> |

The pictures use a synthetic sandbox patient. The link in them has been turned off.

**What information it uses and shares**

| Shared | From |
| --- | --- |
| Name, gender, birth date, and contact details and address if recorded | `Patient` |
| Current medications and doses | `MedicationStatement`, or `MedicationRequest` if there are none |
| Current allergies and intolerances, with reactions | `AllergyIntolerance` |
| Current health conditions | `Condition` |
| Newest height, blood pressure, HDL, and LDL | `Observation` |

Record numbers, such as a social security number, are left out. Caregiver notes, shifts, reminder times, and recorded doses are never shared.

**How it works**

1. The app loads fresh data and lists it for the patient to check. If any part cannot be loaded, no summary is made, because it would look complete when it is not.
2. It builds a FHIR document `Bundle` with the section layout of an International Patient Summary. An empty section says "None in this record. This does not confirm that there are none." A section the patient left out says "Not shared". If GivenAt is in French, these notes appear in both languages.
3. The browser encrypts the document (AES-256-GCM) and uploads only the encrypted copy to the public [SHL demo API](https://api.vaxx.link). The key is in the link, not on that server.
4. The QR code opens a [viewer](https://viewer.tcpdev.org/), which asks for the passcode and decrypts the summary in the clinic's browser. The link expires after 3 days.

**How it reduces repeated information and manual entry**

The patient does not have to remember or rewrite medications, doses, allergies, and conditions on a form. The clinic can read the summary, save it as a PDF, or save it as FHIR data that a system can import instead of typing it in again.

**What works now**

- Review, choosing sections, the link and QR code, the passcode, the 3-day expiry, and Stop sharing
- Closing the page and coming back on the same device to show the QR code again or stop it
- Opening the summary in the viewer. This was tested by reading the QR code from the screen and opening its link in a separate browser, and by scanning it with a phone.

**Planned improvements**

- Check the document against the official International Patient Summary profiles. It uses the same sections but has not been validated.
- Add immunizations, and let patients add a correction or a reason for the visit.
- Test importing the summary into a clinic system. This has not been tried.
- Use a private hosting service. The current one is a public demo and is not for real health information.
- Let patients stop a link from another device. For now it can only be stopped on the device that made it, or it expires.

## What it does

| Tab | What caregivers see and do |
| --- | --- |
| Medications | Current medications, dose, and when to take them. Today's doses are marked Upcoming, Due now, Overdue, Taken, or Skipped. Caregivers can mark a dose as taken or skip it with a reason, undo that, and set reminder times. |
| Patient | Name, gender, birth date, age, health conditions with clinical status, and recent results. Results show at most 2 decimal places. A health summary can be shared by QR code, as described in [Requirement 6](#requirement-6-kill-the-clipboard). |
| Schedule | Who is on duty now and next. Caregivers sign up for a date and hours, including overnight. |
| Notes | Short notes shared between caregivers. |

The app opens on Medications. Who is on duty now is always shown above the tabs.

Caregivers see each other's entries when they sign in to **the same patient**. The page refreshes every minute, or when **Refresh** is pressed.

### English and French

GivenAt opens in French if the browser prefers French, and in English otherwise. The button in the header switches language, and the choice is remembered on that device. The clinic's viewer uses the same browser setting, but switching language in GivenAt does not change it.

Text from the medical record, such as medication names, doses, allergies, and conditions, stays as it was recorded. A wrong translation of those could be dangerous. Notes and names stay as typed. The sandbox's own sign-in pages are in English only. The French is written for Quebec. Health terms such as "prise", "posologie", "aidant", "maladies", and "synthèse" follow the French national health insurance site, [ameli.fr](https://www.ameli.fr/). It was not reviewed by a professional translator.

### Colors

Colors follow the "Harbor Calm" design sheet and are set as variables at the top of `index.html`, with a shorter copy in `launch.html`. The app follows the device's light or dark setting. Text has a contrast of at least 4.5:1, and every status has a symbol and a word, not just a color. Solid buttons mark the main action in each place.

### Who are you?

After sign-in, everyone must choose who they are before the patient's page opens. The patient selects **I'm the patient**; caregivers use a name. Names used before on that device are listed, like an account chooser, and new people can enter theirs. The list is stored only in that browser. **Switch person** goes back to this page without deleting anything, and **Remove** takes a name off the list.

There is no password: anyone using the device can pick any name on it.

### Removing entries

Caregivers can only undo, remove, or change what they added themselves: doses, reminder times, shifts, and notes. Everyone signs in as the same patient, so the app recognizes a caregiver by the name they chose **and** the device. The same name on another device counts as a different person. After removing a name, switching devices, or clearing browser data, earlier entries can no longer be removed.

This is a rule in the app, not security. The public test server itself lets anyone edit its data.

### Signing out, resetting, and cleanup

- **Sign out** keeps every entry. It removes only the record that this person was signed in. On the same device, they can sign in again, pick their name, and change their own entries.
- **Reset demo** asks first, then deletes **every** caregiver's doses, reminder times, shifts, and notes for this patient, turns off summary links made on that device, removes all names from its "Who are you?" list, and signs out. Lists on other devices are not changed. If something cannot be deleted, the person stays signed in and can try again. Other people who have the app open stay signed in and may see deleted entries for up to 2 minutes.
- **Automatic cleanup** runs after someone picks their name, before anything loads. It deletes notes and sign-in records last updated over 24 hours ago, doses last updated over 48 hours ago, shifts that ended over 24 hours ago, and reminder times last updated over 7 days ago. If it fails, sign-in continues.

The app shows the last 24 hours of doses. It keeps them for 48 hours so a dose recorded early for an evening slot still counts the next morning. Because of the cleanup, reminder times must be set again after 7 days without a change. Only records with this app's own identifier are ever deleted; the patient's original records are never touched. The public server may keep old versions of deleted records, and events already added to a calendar stay there.

### Medications and reminders

- The list uses `MedicationStatement`. If the patient has no active ones, it uses active `MedicationRequest` prescriptions and labels them.
- Doses are shown exactly as recorded and are never rounded.
- If the record has no exact times, the app says so and does not remind anyone until a caregiver sets times.
- Times are chosen in 10-minute steps. A time already in the record, such as 8:15, is kept.
- A dose is Due now from 30 minutes before its time and Overdue 1 hour after it.
- **Record a dose now** always asks first. It shows the last recorded dose of that medication with its time and caregiver, or says that none was recorded in the last 24 hours. If a scheduled dose is due or overdue, the caregiver chooses whether this counts as that dose or is an extra one. The app does not say whether another dose is safe.
- **Mark as taken** records the current time in one tap. **Given earlier**, beside it and in **Record a dose now**, records the date and exact time a dose was really given. Future times and times more than 24 hours ago are rejected. The time is saved in `effectiveDateTime`.
- **Skip** is offered on doses that are due or overdue and needs a reason: Refused, Asleep, Unwell, Not available, or Other with text. It is saved as a `MedicationAdministration` with status `not-done` and the reason in `statusReason`. A skipped dose is counted separately, stops reminders, and is never shown as given. Only the caregiver who skipped it can undo it. If someone already recorded that dose, nothing is saved and the app shows who did.
- Doses are reloaded from the server before anything is saved. If that fails, nothing is saved and the app says why.
- Before saving a scheduled dose, the app checks whether another caregiver already recorded it. Two people pressing the button at the same moment could still both save.
- Dose times follow each device's own time zone, so caregivers should be in the same time zone.
- **Turn on reminders** and **Turn off reminders** can be used at any time, and the choice is remembered on that device. Due doses appear at the top of the page while it is open, even if browser notifications are denied. Browser pop-ups are added when they are allowed. They name the medication only while the app is on screen; if it is in the background, they just say "Medication reminder". A website cannot ask again after notifications are denied, so that has to be changed in the browser settings. Chrome on Android does not allow pop-ups from this kind of page.
- **Google Calendar** lists a link for each reminder. Each link opens Google Calendar with a repeating event filled in, and the person presses **Save** there.
- **Download calendar file** gives an `.ics` file for other calendars. Some calendars use their own alert settings.
- **Calendar events never include medication names or doses.** They are titled "Medication reminder" and point back to GivenAt. Medications with the same time, days, and end date share one event. Names appear only inside the app.
- **Delete older calendar events yourself.** The app has no access to anyone's calendar, so it cannot change or remove events. If the times change, delete the old events and add them again.

## FHIR data

| Information | Resource | Access |
| --- | --- | --- |
| Patient details | `Patient` | Read |
| Health conditions | `Condition` | Read |
| Results | `Observation` | Read |
| Allergies and intolerances, for the shared summary | `AllergyIntolerance` | Read |
| Medications | `MedicationStatement`, `MedicationRequest`, `Medication` | Read |
| Caregiver shifts | `Schedule` (one per shift) | Read and write |
| Doses taken or skipped | `MedicationAdministration` | Read and write |
| Reminder times, and who is signed in | `Task` | Read and write |
| Notes | `Communication` | Read and write |

Removing a single entry marks it inactive or entered in error. **Reset demo** and the automatic cleanup delete entries.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App home and OAuth redirect target. Shows the Medications, Patient, Schedule, and Notes tabs. |
| `caregiver.js` | Medications, reminders, schedule, and notes. |
| `share.js` | Reviewing, creating, and stopping the shared health summary. |
| `docs/` | Pictures for this README. |
| `i18n.js` | French text and the language switch. The English text in the other files is the key. |
| `favicon.svg` | Browser tab icon, from the GivenAt logo. The full logo is in the header of `index.html`. |
| `launch.html` | Lists 12 suggested sandbox patients, then starts the patient standalone launch with `FHIR.oauth2.authorize()`. |
| `launch/launch.html` | Older sign-in page from the starter app that uses the sandbox's separate patient browser. |
| `health.html` | Static hosting smoke check. |
| `.nojekyll` | Serves the files as-is on GitHub Pages. |
| `prompts/` | Notes from the starter project. Not used by the app. |
| `README.md` | Reviewer instructions, requirements, and how the app works. |

## Publish and verify

1. Put these files, including `.nojekyll`, at the root of a GitHub project repository and push them to `main`.
2. In **Settings → Pages → Build and deployment**, select **Deploy from a branch**, then **main** and **/(root)**. Save.
3. After deployment, open `launch.html`, choose a patient, and sign in. Approve the access request, then choose who you are. The app opens `index.html` and shows the patient.

**After changing `caregiver.js`, `share.js`, or `i18n.js`**, update the value after `?v=` for that file in `index.html` (and in `launch.html` for `i18n.js`). Use the first 10 characters of `sha256sum` for the file. Otherwise browsers may run an old copy with the new page, and sign-in can fail.

| Page | Default GitHub Pages URL |
| --- | --- |
| App, after sign-in | `https://<owner>.github.io/<repo>/` |
| Health check | `https://<owner>.github.io/<repo>/health.html` |
| Patient sign-in | `https://<owner>.github.io/<repo>/launch.html` |

These URLs assume a project site with the default domain. A repository named `<owner>.github.io` publishes at `https://<owner>.github.io/`, with the file paths directly under that root. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Patient sign-in

`launch.html` lets the user choose a suggested sandbox patient, or use the sandbox's own list, then starts a standalone launch at the [SMART Health IT R4 sandbox](https://launch.smarthealthit.org/). The requested scopes cover the resources in [FHIR data](#fhir-data). After any scope change, sign out and sign in again, or the new requests may be rejected.

See also [HL7 SMART App Launch](https://hl7.org/fhir/smart-app-launch/app-launch.html) and [SMART Health Links](https://hl7.org/fhir/uv/smart-health-cards-and-links/links-specification.html).
