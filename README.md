# GivenAt

GivenAt is a SMART on FHIR app that helps caregivers look after an elderly patient. Medications, notes, and a shared schedule are in one place, so everyone can see whether this morning's medications were taken. It is a static site for GitHub Pages and signs in to the SMART Health IT R4 sandbox.

> **Demo only.** Caregiver entries are saved on a public test server that anyone can read and that may be cleared. Do not enter real names or health information, and do not rely on this app for real care.

## What it does

| Tab | What caregivers see and do |
| --- | --- |
| Medications | Current medications, dose, and when to take them. Today's doses are marked Upcoming, Due now, Overdue, Taken, or Skipped. Caregivers can mark a dose as taken or skip it with a reason, undo that, and set reminder times. |
| Patient | Name, gender, birth date, age, health conditions with clinical status, and recent results. Results show at most 2 decimal places. A health summary can be shared by QR code. |
| Schedule | Who is on duty now and next. Caregivers sign up for a date and hours, including overnight. |
| Notes | Short notes shared between caregivers. |

The app opens on Medications. Who is on duty now is always shown above the tabs.

Caregivers see each other's entries when they sign in to **the same patient**. The page refreshes every minute, or when **Refresh** is pressed.

### Colors

Colors follow the "Harbor Calm" design sheet and are set once as variables at the top of `index.html`. The app follows the device's light or dark setting. Text has a contrast of at least 4.5:1, and every status has a symbol and a word, not just a color. Solid buttons mark the main action in each place.

### Who are you?

After sign-in, everyone must choose who they are before the patient's page opens. Names used before on that device are listed, like an account chooser, and new people can enter theirs. The list is stored only in that browser. **Switch person** goes back to this page without deleting anything, and **Remove** takes a name off the list.

There is no password: anyone using the device can pick any name on it.

### Removing entries

Caregivers can only undo, remove, or change what they added themselves: doses, reminder times, shifts, and notes. Everyone signs in as the same patient, so the app recognizes a caregiver by the name they chose **and** the device. The same name on another device counts as a different person. After removing a name, switching devices, or clearing browser data, earlier entries can no longer be removed. Entries made before this rule was added cannot be removed in the app, but older reminder times can still be changed.

This is a rule in the app, not security. The public test server itself lets anyone edit its data.

### Ending a shift, resetting, and cleanup

- **End my shift** signs out and keeps every entry. It removes only the record that this person was signed in. On the same device, they can sign in again, pick their name, and change their own entries.
- **Reset demo** asks first, then deletes **every** caregiver's doses, reminder times, shifts, and notes for this patient, removes all names from the "Who are you?" list on that device, and signs out. Lists on other devices are not changed. If something cannot be deleted, the person stays signed in and can try again. Other people who have the app open stay signed in and may see deleted entries for up to 2 minutes.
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
| `favicon.svg` | Browser tab icon, from the GivenAt logo. The full logo is in the header of `index.html`. |
| `launch.html` | Patient standalone launch. Calls `FHIR.oauth2.authorize()`. |
| `launch/launch.html` | Optional sign-in that lets you pick any sandbox patient. |
| `health.html` | Static hosting smoke check. |
| `.nojekyll` | Serves the files as-is on GitHub Pages. |
| `README.md` | Publishing instructions and how to sign in. |

## Publish and verify

1. Put these files, including `.nojekyll`, at the root of a GitHub project repository and push them to `main`.
2. In **Settings → Pages → Build and deployment**, select **Deploy from a branch**, then **main** and **/(root)**. Save.
3. After deployment, open `launch.html` and sign in as a patient. Approve the access request, then choose who you are. The app opens `index.html` and shows the patient. **Create QR code** encrypts the summary, hosts it on the public [SHL demo API](https://api.vaxx.link), and shows a QR code you can scan right away.

| Page | Default GitHub Pages URL |
| --- | --- |
| App, after sign-in | `https://<owner>.github.io/<repo>/` |
| Health check | `https://<owner>.github.io/<repo>/health.html` |
| Patient sign-in | `https://<owner>.github.io/<repo>/launch.html` |
| Pick any patient | `https://<owner>.github.io/<repo>/launch/launch.html` |

These URLs assume a project site with the default domain. A repository named `<owner>.github.io` publishes at `https://<owner>.github.io/`, with the file paths directly under that root. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Patient sign-in

`launch.html` starts a standalone launch at the [SMART Health IT R4 sandbox](https://launch.smarthealthit.org/). The requested scopes cover the resources in [FHIR data](#fhir-data). After any scope change, end your shift and sign in again, or the new requests may be rejected.

**Create QR code** builds a document from the patient's details and recent results, encrypts it in the browser, and hosts it on the public [SHL demo API](https://api.vaxx.link). The result is a [SMART Health Link](https://hl7.org/fhir/uv/smart-health-cards-and-links/links-specification.html) you can scan in the [viewer](https://viewer.tcpdev.org/). It does not include medications, conditions, shifts, or notes. [HL7 SMART App Launch](https://hl7.org/fhir/smart-app-launch/app-launch.html)
