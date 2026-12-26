// Caregiver features: medications with reminders, a shared schedule, and notes.
//
// Everything caregivers enter is saved to the signed-in FHIR server, so anyone
// signed in to the same patient sees it. Nothing here changes the patient's
// existing medication or condition records.
//
//   Shift          -> Schedule                  (who covers which hours)
//   Dose taken     -> MedicationAdministration  (what was taken, when, who recorded it)
//   Dose skipped   -> MedicationAdministration  (status "not-done", with a reason)
//   Reminder times -> Task                      (times a caregiver chose)
//   Note           -> Communication
//   Signed in      -> Task                      (one per open sign-in)
var CareApp = (function () {
  // Marks records as ours. Keep it as it is, even if the app is renamed:
  // changing it would hide everything already saved.
  var ID_SYSTEM = "urn:smart-caregiver-app:";
  var DAY_CODES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  var DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(function (day) { return T(day); });
  var MINUTE = 60 * 1000;
  var HOUR = 60 * MINUTE;
  var DUE_EARLY = 30 * MINUTE;   // "Due now" starts this long before the time
  var OVERDUE_AFTER = HOUR;      // and turns into "Overdue" this long after it
  var EARLIEST_GIVEN = 24 * HOUR; // how far back T("Given earlier") may go
  var REFRESH_EVERY = MINUTE;
  var SESSION_TOUCH = 5 * MINUTE;   // how often "still signed in" is saved
  // Demo entries older than this are deleted at sign-in.
  var KEEP_ENTRIES = 24 * HOUR;      // notes, sign-ins; shifts after they end
  // Doses are kept longer: one recorded early in the day for a late evening
  // slot must still be there while that slot is listed the next morning.
  var KEEP_DOSES = 48 * HOUR;
  var KEEP_REMINDERS = 7 * 24 * HOUR; // reminder times, after their last update
  var RECENT_DOSES = 24 * HOUR;      // what "the last 24 hours" means for doses
  var SIGN_IN_WAIT = 10 * 1000;     // longest sign-in waits for that cleanup
  var SIGN_OUT_WAIT = 5 * 1000;     // longest "Sign out" waits for the server
  var PAGE_SIZE = 200;

  var client = null;
  var patientId = null;
  var editingKey = null;         // medication whose times form is open
  var notified = {};             // dose slots already shown as a browser pop-up
  var dismissed = {};            // dose slots whose on-page reminder was closed
  var remindersOn = false;       // the app's own on/off switch
  var popupsFailed = false;      // the browser refused to show a pop-up
  var googleOpen = false;        // the Google Calendar list is showing
  var recentSaves = {};          // our own saves, until the server's search has them

  var data = {
    meds: [], doses: [], reminders: [], shifts: [], notes: [],
    // null = not loaded yet, true = up to date, false = last load failed
    ok: { meds: null, doses: null, reminders: null, shifts: null, notes: null }
  };

  // ---------- Small helpers ----------

  function byId(id) { return document.getElementById(id); }

  // Builds an element. Text always goes in as text, never as HTML, because it
  // may have been typed by someone else.
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(text, id, onClick, label) {
    var node = el("button", "small", text);
    node.type = "button";
    node.id = id;
    if (label) node.setAttribute("aria-label", label);
    node.addEventListener("click", function () { onClick(node); });
    return node;
  }

  function pad(number) { return String(number).padStart(2, "0"); }

  function dateKey(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  // Reads a FHIR date as local time. A bare "2026-12-24" would otherwise be
  // read as UTC and could land on the day before.
  function parseDate(value, endOfDay) {
    if (!value) return null;
    var text = String(value);
    if (/^\d{4}(-\d{2}){0,2}$/.test(text)) {
      var part = text.split("-").map(Number);
      if (!endOfDay) return new Date(part[0], (part[1] || 1) - 1, part[2] || 1);
      if (part.length === 3) return new Date(part[0], part[1] - 1, part[2], 23, 59, 59);
      if (part.length === 2) return new Date(part[0], part[1], 0, 23, 59, 59);
      return new Date(part[0], 11, 31, 23, 59, 59);
    }
    var date = new Date(text);
    return isNaN(date.getTime()) ? null : date;
  }

  function atTime(day, time) {
    var part = time.split(":").map(Number);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), part[0], part[1]);
  }

  function showTime(date) {
    var text = date.toLocaleTimeString(I18n.locale, { hour: "numeric", minute: "2-digit" });
    // French writes "8 h 05". Non-breaking spaces keep that on one line.
    return I18n.french ? text.replace(/ /g, "\u00a0") : text;
  }

  function showDay(date) {
    var today = new Date();
    var tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    var text = date.toLocaleDateString(I18n.locale, { weekday: "short", month: "short", day: "numeric" });
    if (dateKey(date) === dateKey(today)) return T("Today, {day}", { day: text });
    if (dateKey(date) === dateKey(tomorrow)) return T("Tomorrow, {day}", { day: text });
    return text;
  }

  function showDateTime(date) { return T("{day} at {time}", { day: showDay(date), time: showTime(date) }); }

  function codeText(concept) {
    if (!concept) return "";
    if (concept.text) return concept.text;
    var coding = (concept.coding || []).filter(function (item) { return item.display; })[0];
    return coding ? coding.display : "";
  }

  function ourId(resource, kind) {
    var list = Array.isArray(resource.identifier)
      ? resource.identifier : (resource.identifier ? [resource.identifier] : []);
    var match = list.filter(function (item) { return item.system === ID_SYSTEM + kind; })[0];
    return match ? match.value : null;
  }

  function identifier(kind, value) {
    return [{ system: ID_SYSTEM + kind, value: value || crypto.randomUUID() }];
  }

  // ---------- Who added what ----------
  //
  // Everyone signs in as the same patient, so the server cannot tell caregivers
  // apart. Each person picks who they are before seeing the patient. Names are
  // kept on this device with a random tag, and every entry carries the tag of
  // the person who added it, so only they can change or remove it.
  // This is a check in the app, not security: there is no password, and the
  // test server accepts any edit.

  var person = null;       // { name, tag } of the person using this tab
  var peopleInMemory = []; // used if the browser does not allow storage

  function loadPeople() {
    try {
      var saved = JSON.parse(localStorage.getItem("caregiver-people"));
      if (Array.isArray(saved)) return saved;
    } catch (error) {}
    return peopleInMemory;
  }

  function savePeople(people) {
    peopleInMemory = people;
    try { localStorage.setItem("caregiver-people", JSON.stringify(people)); } catch (error) {}
  }

  // Shows the "Who are you?" page and resolves once someone is chosen. After a
  // reload the choice is kept, but every new sign-in asks again. Resolves to
  // true if someone just chose, or false if the earlier choice was kept.
  function choosePerson(askAgain) {
    var current = null;
    try {
      if (askAgain) sessionStorage.removeItem("caregiver-person");
      current = sessionStorage.getItem("caregiver-person");
    } catch (error) {}
    person = loadPeople().filter(function (item) { return item.tag === current; })[0] || null;
    if (person) return Promise.resolve(false);

    return new Promise(function (resolve) {
      var form = byId("person-form");
      var input = byId("person-new-name");

      function pick(chosen) {
        person = chosen;
        try { sessionStorage.setItem("caregiver-person", chosen.tag); } catch (error) {}
        byId("who").hidden = true;
        resolve(true);
      }

      // The patient is one choice, not a name in the list.
      byId("person-self").addEventListener("click", function () {
        var people = loadPeople();
        var self = people.filter(function (item) { return item.self; })[0];
        if (!self) {
          self = { name: "Patient (self)", tag: crypto.randomUUID(), self: true };
          savePeople(people.concat(self));
        }
        pick(self);
      });

      function draw() {
        var people = loadPeople().filter(function (item) { return !item.self; });
        var list = byId("person-list");
        list.textContent = "";
        people.forEach(function (item) {
          var row = el("li", "person-row");
          var choice = el("button", "person");
          choice.type = "button";
          var initial = el("span", "avatar", Array.from(item.name)[0].toUpperCase());
          initial.setAttribute("aria-hidden", "true");
          choice.appendChild(initial);
          choice.appendChild(el("span", "", item.name));
          choice.addEventListener("click", function () { pick(item); });
          row.appendChild(choice);
          row.appendChild(button(T("Remove"), "forget-" + item.tag, function () {
            if (!confirm(T("Remove {name} from this device? Anything they added stays, but they will no longer be able to remove it.",
              { name: item.name }))) return;
            savePeople(loadPeople().filter(function (other) { return other.tag !== item.tag; }));
            draw();
            byId("who-heading").focus();
          }, T("Remove {name} from this device", { name: item.name })));
          list.appendChild(row);
        });
        byId("person-new-label").textContent = people.length ? T("Someone else? Enter your name") : T("Enter your name");
      }

      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var name = input.value.trim();
        if (!name) {
          setStatus("person-status", T("Enter your name to continue."), true);
          input.focus();
          return;
        }
        var people = loadPeople();
        var match = people.filter(function (item) {
          return !item.self && item.name.toLowerCase() === name.toLowerCase();
        })[0];
        if (!match) {
          match = { name: name, tag: crypto.randomUUID() };
          savePeople(people.concat(match));
        }
        pick(match);
      });

      draw();
      byId("who").hidden = false;
      byId("who-heading").focus();
    });
  }

  // Back to "Who are you?" without deleting anything.
  function switchPerson() {
    try { sessionStorage.removeItem("caregiver-person"); } catch (error) {}
    location.reload();
  }

  function isMine(resource) {
    var owner = ourId(resource, "owner");
    return !!owner && !!person && owner === person.tag;
  }

  // Times saved before entries had owners can be taken over by anyone.
  // Otherwise nobody could ever correct them.
  function canChangeTimes(task) {
    return !task || !ourId(task, "owner") || isMine(task);
  }

  function owned(kind, value) {
    return identifier(kind, value).concat({ system: ID_SYSTEM + "owner", value: person.tag });
  }

  // Who recorded something. The patient is also linked to their own record.
  function personReference() {
    return person.self
      ? { reference: "Patient/" + patientId, display: person.name } : { display: person.name };
  }

  function patientReference() { return { reference: "Patient/" + patientId }; }

  // Hour, minute (every 10 minutes), and AM/PM menus. Browsers' own time boxes
  // are not used because some phones ignore a 10-minute step.
  // read() returns "HH:MM", or "" if no hour is chosen.
  function timePicker(label, value) {
    var node = el("fieldset", "time-picker");
    node.appendChild(el("legend", "", label));

    function menu(name, options, selected) {
      var select = el("select");
      select.setAttribute("aria-label", label + " " + T(name));
      options.forEach(function (option) {
        var item = el("option", "", option[1]);
        item.value = option[0];
        select.appendChild(item);
      });
      select.value = selected;
      node.appendChild(select);
      return select;
    }

    var part = value ? value.split(":").map(Number) : null;
    // French uses the 24-hour clock, so it has no AM/PM menu.
    var hours = [["", T("Hour")]];
    for (var i = I18n.french ? 0 : 1; i <= (I18n.french ? 23 : 12); i += 1) {
      hours.push([String(i), I18n.french ? i + " h" : String(i)]);
    }
    var minutes = ["00", "10", "20", "30", "40", "50"];
    // A time already in the record, such as 8:15, is kept rather than changed.
    if (part && minutes.indexOf(pad(part[1])) < 0) minutes = minutes.concat(pad(part[1])).sort();

    var hour = menu("hour", hours, !part ? "" : String(I18n.french ? part[0] : part[0] % 12 || 12));
    var minute = menu("minutes", minutes.map(function (item) { return [item, (I18n.french ? "" : ":") + item]; }),
      part ? pad(part[1]) : "00");
    var half = I18n.french ? null : menu("AM or PM", [["AM", "AM"], ["PM", "PM"]], part && part[0] >= 12 ? "PM" : "AM");

    return {
      node: node,
      focus: function () { hour.focus(); },
      read: function () {
        if (!hour.value) return "";
        if (!half) return pad(Number(hour.value)) + ":" + minute.value;
        return pad(Number(hour.value) % 12 + (half.value === "PM" ? 12 : 0)) + ":" + minute.value;
      }
    };
  }

  function setStatus(id, message, isError) {
    var node = byId(id);
    node.textContent = message;
    node.classList.toggle("problem", !!isError);
  }

  function errorText(error) {
    if (error && error.explanation) return error.explanation;
    var message = (error && error.message) || String(error);
    if (/\b(401|403)\b|unauthorized|forbidden/i.test(message)) {
      return T("The server did not allow it. Sign out, sign in again, and retry.");
    }
    return T("Check your connection and try again.");
  }

  // ---------- Reading and saving ----------

  function search(query) {
    return client.request({ url: query, cache: "no-store" }).then(function (bundle) {
      var entries = ((bundle && bundle.entry) || [])
        .map(function (entry) { return entry.resource; }).filter(Boolean);
      entries.incomplete = ((bundle && bundle.link) || []).some(function (link) {
        return link.relation === "next";
      });
      return entries;
    });
  }

  function save(resource) {
    var request = resource.id ? client.update(resource) : client.create(resource);
    return request.then(function (saved) {
      if (!saved || !saved.id) throw new Error("The server did not confirm the save.");
      recentSaves[saved.resourceType + "/" + saved.id] = { resource: saved, at: Date.now() };
      return saved;
    });
  }

  function version(resource) {
    return Number(resource.meta && resource.meta.versionId) || 0;
  }

  // A search just after a save can miss it, so our own latest saves are put
  // back in until the server returns the same version.
  function withRecentSaves(list, type) {
    var merged = list.slice();
    Object.keys(recentSaves).forEach(function (key) {
      var item = recentSaves[key];
      if (Date.now() - item.at > 2 * MINUTE) { delete recentSaves[key]; return; }
      if (item.resource.resourceType !== type) return;
      var index = merged.findIndex(function (other) { return other.id === item.resource.id; });
      if (index < 0) merged.push(item.resource);
      else if (version(merged[index]) < version(item.resource)) merged[index] = item.resource;
    });
    return merged;
  }

  function loadDoses() {
    // Reaches back further than the 24 hours shown, to cover every dose that is
    // kept. "Given earlier" can add another 24 hours. Losing a record here
    // would make a dose that was given look overdue again.
    // The exact time also differs on each call, so the server cannot answer
    // with an old search.
    var since = new Date(Date.now() - KEEP_DOSES - EARLIEST_GIVEN);
    return search("MedicationAdministration?patient=" + encodeURIComponent(patientId)
      + "&effective-time=" + encodeURIComponent("ge" + since.toISOString()) + "&_sort=-effective-time&_count=" + PAGE_SIZE)
      .then(function (list) {
        // A cut-off list could hide a recorded dose and lead to a double dose.
        if (list.incomplete) {
          var error = new Error("Too many dose records");
          error.explanation = T("There are more dose records than the app can check.");
          throw error;
        }
        // Taken doses from any app, and doses skipped in this one.
        return withRecentSaves(list, "MedicationAdministration").filter(function (item) {
          return item.resourceType === "MedicationAdministration" &&
            (item.status === "completed" || (isSkipped(item) && !!ourId(item, "dose")));
        });
      });
  }

  function loadShifts() {
    return search("Schedule?actor=" + encodeURIComponent("Patient/" + patientId)
      + "&_sort=-_lastUpdated&_count=" + PAGE_SIZE).then(function (list) {
      return withRecentSaves(list, "Schedule").filter(function (item) {
        return item.resourceType === "Schedule" && item.active !== false &&
          item.planningHorizon && item.planningHorizon.start && item.planningHorizon.end;
      });
    });
  }

  function loadReminders() {
    return search("Task?patient=" + encodeURIComponent(patientId)
      + "&_sort=-_lastUpdated&_count=" + PAGE_SIZE).then(function (list) {
      return withRecentSaves(list, "Task").filter(function (item) {
        return item.resourceType === "Task" && item.status === "requested" &&
          ourId(item, "reminder");
      });
    });
  }

  function loadNotes() {
    return search("Communication?patient=" + encodeURIComponent(patientId)
      + "&_sort=-_lastUpdated&_count=" + PAGE_SIZE).then(function (list) {
      return withRecentSaves(list, "Communication").filter(function (item) {
        return item.resourceType === "Communication" && item.status === "completed" &&
          ourId(item, "note");
      });
    });
  }

  // What the patient is taking (MedicationStatement). If none are current, the
  // active prescriptions (MedicationRequest) are used instead.
  function loadMeds() {
    return loadMedType("MedicationStatement").then(function (statements) {
      return statements.length ? statements : loadMedType("MedicationRequest");
    });
  }

  function loadMedType(type) {
    return search(type + "?patient=" + encodeURIComponent(patientId)
      + "&status=active&_include=" + type + ":medication&_count=" + PAGE_SIZE)
      .then(function (list) {
        var now = new Date();
        var meds = list.filter(function (item) {
          return item.resourceType === type && item.status === "active";
        }).map(function (item) { return toMed(item, list); }).filter(function (med) {
          return !med.end || med.end >= now;
        });
        meds.incomplete = list.incomplete;
        return meds;
      });
  }

  function toMed(resource, all) {
    var period = resource.effectivePeriod || {};
    var dosages = resource.dosage || resource.dosageInstruction || [];
    return {
      key: resource.resourceType + "/" + resource.id,
      resource: resource,
      type: resource.resourceType,
      name: medName(resource, all),
      concept: resource.medicationCodeableConcept,
      reference: resource.medicationReference,
      dosages: dosages,
      start: parseDate(period.start),
      end: parseDate(period.end, true)
    };
  }

  function medName(resource, all) {
    var direct = codeText(resource.medicationCodeableConcept);
    if (direct) return direct;
    var link = resource.medicationReference || {};
    var target = String(link.reference || "");
    var medication = target.charAt(0) === "#"
      ? (resource.contained || []).filter(function (item) { return "#" + item.id === target; })[0]
      : all.filter(function (item) {
        return item.resourceType === "Medication" && target.split("/").pop() === item.id;
      })[0];
    return codeText(medication && medication.code) || link.display || T("Unnamed medication");
  }

  // ---------- Dose text and times ----------

  // Doses are shown exactly as recorded. Rounding 0.125 mg would change the dose.
  function doseText(med) {
    return med.dosages.map(function (dosage) {
      var amount = (dosage.doseAndRate || []).map(function (item) {
        var quantity = item.doseQuantity;
        if (quantity && quantity.value != null) {
          return quantity.value + " " + (quantity.unit || quantity.code || T("dose(s)"));
        }
        var range = item.doseRange;
        if (range && range.low && range.high) {
          return range.low.value + "–" + range.high.value + " " + (range.high.unit || "");
        }
        return "";
      }).filter(Boolean).join(", ");
      return [amount, dosage.text].filter(Boolean).join(" · ");
    }).filter(Boolean).join("; ") || T("Not recorded");
  }

  function frequencyText(med) {
    var units = { h: "hour", d: "day", wk: "week", mo: "month" };
    return med.dosages.map(function (dosage) {
      if (dosage.asNeededBoolean || dosage.asNeededCodeableConcept) return T("As needed");
      var timing = dosage.timing || {};
      var repeat = timing.repeat || {};
      var unit = units[repeat.periodUnit];
      if (repeat.frequency && repeat.period && unit) {
        var period = repeat.period === 1 ? T(unit) : T("{n} " + unit + "s", { n: repeat.period });
        return repeat.frequency === 1 ? T("Once every {period}", { period: period })
          : T("{n} times every {period}", { n: repeat.frequency, period: period });
      }
      return codeText(timing.code);
    }).filter(Boolean).join("; ");
  }

  function reminderFor(med) {
    return data.reminders.filter(function (task) {
      return ourId(task, "reminder") === med.key;
    }).sort(function (a, b) {
      return (parseDate(b.lastModified) || 0) - (parseDate(a.lastModified) || 0);
    })[0] || null;
  }

  // Returns { rules: [{ time, days }], source, since }. Times come from the
  // caregivers if they set any, otherwise from the record. Times are never
  // guessed: a medication without exact times has no rules.
  function timesFor(med) {
    var task = reminderFor(med);
    if (task) {
      var input = (task.input || [])[0] || {};
      var repeat = (input.valueTiming && input.valueTiming.repeat) || {};
      return {
        rules: toRules(repeat),
        source: "caregiver",
        setBy: personText((task.requester || {}).display) || T("a caregiver"),
        since: parseDate(task.lastModified)
      };
    }

    var rules = [];
    med.dosages.forEach(function (dosage) {
      if (dosage.asNeededBoolean || dosage.asNeededCodeableConcept) return;
      var repeat = (dosage.timing && dosage.timing.repeat) || {};
      var daily = (repeat.period == null || repeat.period === 1) &&
        (repeat.periodUnit == null || repeat.periodUnit === "d");
      var weekly = repeat.period === 1 && repeat.periodUnit === "wk" &&
        (repeat.dayOfWeek || []).length > 0;
      if (daily || weekly) rules = rules.concat(toRules(repeat));
    });
    return { rules: rules, source: "record", since: null };
  }

  function toRules(repeat) {
    var days = (repeat.dayOfWeek || []).length ? repeat.dayOfWeek : DAY_CODES;
    return (repeat.timeOfDay || []).map(function (time) {
      return { time: String(time).slice(0, 5), days: days };
    });
  }

  // Starting point for the "set times" form. Not used until someone saves it.
  function suggestedTimes(med) {
    var usual = {
      1: ["08:00"], 2: ["08:00", "20:00"],
      3: ["08:00", "14:00", "20:00"], 4: ["08:00", "12:00", "16:00", "20:00"]
    };
    var dosage = med.dosages[0] || {};
    var repeat = (dosage.timing && dosage.timing.repeat) || {};
    var perDay = repeat.period === 1 && repeat.periodUnit === "d" ? repeat.frequency
      : repeat.periodUnit === "h" && repeat.period ? 24 / repeat.period : 0;
    return usual[perDay] || [];
  }

  function timesText(rules) {
    return rules.slice().sort(function (a, b) { return a.time < b.time ? -1 : 1; })
      .map(function (rule) {
        var text = showTime(atTime(new Date(), rule.time));
        if (rule.days.length === 7) return text;
        return text + " (" + DAY_CODES.filter(function (day) {
          return rule.days.indexOf(day) >= 0;
        }).map(function (day) { return DAY_NAMES[DAY_CODES.indexOf(day)]; }).join(", ") + ")";
      }).join(", ");
  }

  // Today's doses, plus any from the last 12 hours of yesterday, so a late
  // evening dose does not disappear at midnight.
  function doseSlots(now) {
    var slots = [];
    data.meds.forEach(function (med) {
      var times = timesFor(med);
      [-1, 0].forEach(function (offset) {
        var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
        times.rules.forEach(function (rule) {
          if (rule.days.indexOf(DAY_CODES[day.getDay()]) < 0) return;
          var at = atTime(day, rule.time);
          if (med.start && at < med.start) return;
          if (med.end && at > med.end) return;
          if (offset < 0 && (now - at > 12 * HOUR || (times.since && at < times.since))) return;
          var id = med.key + "@" + dateKey(day) + "T" + rule.time;
          if (slots.some(function (slot) { return slot.id === id; })) return;
          slots.push({ id: id, med: med, at: at, dose: doseForSlot(id) });
        });
      });
    });
    return slots.sort(function (a, b) {
      return a.at - b.at || (a.med.name < b.med.name ? -1 : 1);
    });
  }

  // data.doses holds taken and skipped doses. Anything that means "given" must
  // leave out the skipped ones.
  function isSkipped(dose) { return dose.status === "not-done"; }

  function skipReason(dose) {
    var reason = (dose.statusReason || [])[0];
    var ours = ((reason && reason.coding) || []).filter(function (coding) {
      return coding.system === ID_SYSTEM + "skip-reason" && coding.code !== "other";
    })[0];
    // The record keeps the English word; the screen shows the chosen language.
    return ours && SKIP_REASONS[ours.code] ? T(SKIP_REASONS[ours.code])
      : codeText(reason) || T("not recorded");
  }

  // Given (or recorded as skipped) within the last 24 hours.
  function isRecent(dose) {
    var at = doseTime(dose);
    return !!at && Date.now() - at.getTime() <= RECENT_DOSES;
  }

  // What was recorded for a scheduled dose, taken or skipped. If two people
  // saved at the same moment, taken wins: missing it could mean a double dose.
  function doseForSlot(slotId) {
    var records = data.doses.filter(function (dose) { return ourId(dose, "dose") === slotId; });
    return records.filter(function (dose) { return !isSkipped(dose); })[0] || records[0] || null;
  }

  function slotState(slot, now) {
    if (slot.dose) return isSkipped(slot.dose) ? "skipped" : "taken";
    if (now - slot.at > OVERDUE_AFTER) return "overdue";
    if (slot.at - now <= DUE_EARLY) return "due";
    return "upcoming";
  }

  function doseTime(dose) {
    return parseDate(dose.effectiveDateTime ||
      (dose.effectivePeriod && dose.effectivePeriod.start));
  }

  // When a dose was recorded as taken or skipped:
  // "at 8:05 AM", with the day added when it was not today.
  function takenWhen(dose) {
    var at = doseTime(dose);
    return dateKey(at) === dateKey(new Date()) ? T("at {time}", { time: showTime(at) }) : showDateTime(at);
  }

  function alreadyRecorded(med, dose) {
    if (isSkipped(dose)) {
      return T("This dose of {med} was already recorded as skipped {when} by {who}. Reason: {reason}. Nothing was saved.",
        { med: med.name, when: takenWhen(dose), who: doseRecorder(dose), reason: skipReason(dose) }) + " " +
        (isMine(dose) ? T("To change it, undo the skip first.")
          : T("Only they can undo it. If a dose was given after all, use Record a dose now."));
    }
    return T("{med} was already taken {when}, recorded by {who}. Do not give it again.",
      { med: med.name, when: takenWhen(dose), who: doseRecorder(dose) });
  }

  // Names are shown as typed. Only the patient's own label has a translation.
  function personText(name) { return name === "Patient (self)" ? T(name) : name; }

  function doseRecorder(dose) {
    var actor = ((dose.performer || [])[0] || {}).actor || {};
    return personText(actor.display) || T("name not recorded");
  }

  // ---------- Medications tab ----------

  function renderMeds() {
    keepFocus(function () {
      renderDoseList();
      if (!editingKey) renderMedList();
      renderRecentDoses();
      renderGoogleLinks();
      renderDueReminder();
    });
  }

  // Redrawing replaces buttons, so focus is put back for keyboard users.
  function keepFocus(draw) {
    var id = document.activeElement && document.activeElement.id;
    draw();
    var node = id && byId(id);
    if (node && node !== document.activeElement) node.focus();
  }

  function renderDoseList() {
    var list = byId("dose-list");
    var summary = byId("dose-summary");
    list.textContent = "";
    summary.className = "muted";

    var ok = data.ok;
    if (ok.meds === null || ok.doses === null || ok.reminders === null) {
      summary.textContent = T("Loading doses…");
      return;
    }
    // Without all three, "overdue" could be wrong and lead to a double dose.
    if (!ok.meds || !ok.doses || !ok.reminders) {
      summary.className = "problem";
      summary.textContent = T("Today's doses could not be checked, so this list is hidden. Check with the other caregivers before giving a dose.");
      return;
    }

    var now = new Date();
    var slots = doseSlots(now);
    var count = { taken: 0, skipped: 0, overdue: 0, due: 0, upcoming: 0 };
    var labels = {
      taken: T("Taken"), skipped: T("Skipped"), overdue: T("Overdue"), due: T("Due now"), upcoming: T("Upcoming")
    };

    slots.forEach(function (slot) {
      var state = slotState(slot, now);
      count[state] += 1;

      var row = el("li", "care-row " + state);
      var info = el("div");
      info.appendChild(el("span", "badge " + state, labels[state]));
      var yesterday = dateKey(slot.at) !== dateKey(now) ? T("Yesterday") + " " : "";
      info.appendChild(el("strong", "", " " + yesterday + showTime(slot.at) + " · " + slot.med.name));
      info.appendChild(el("span", "result-date", state === "skipped"
        ? T("Reason: {reason} · recorded by {who} {when}",
          { reason: skipReason(slot.dose), who: doseRecorder(slot.dose), when: takenWhen(slot.dose) })
        : slot.dose ? T("Taken {when} · recorded by {who}",
          { when: takenWhen(slot.dose), who: doseRecorder(slot.dose) })
        : T("Dose: {dose}", { dose: doseText(slot.med) })));
      row.appendChild(info);
      if (!slot.dose) {
        var actions = el("div", "row-actions");
        var take = button(T("Mark as taken"), "take-" + slot.id, function (node) {
          recordDose(slot.med, slot, node);
        }, T("{action}: {med}, {time}", { action: T("Mark as taken"), med: slot.med.name, time: showTime(slot.at) }));
        // Solid only when the dose is waiting, so those stand out.
        if (state === "due" || state === "overdue") take.classList.add("primary");
        actions.appendChild(take);
        actions.appendChild(button(T("Given earlier"), "earlier-" + slot.id, function () {
          openDoseDialog(slot.med, slot);
        }, T("{action}: {med}, {time}", { action: T("Given earlier"), med: slot.med.name, time: showTime(slot.at) })));
        if (state === "due" || state === "overdue") {
          actions.appendChild(button(T("Skip"), "skip-" + slot.id, function () {
            openSkipDialog(slot);
          }, T("{action}: {med}, {time}", { action: T("Skip"), med: slot.med.name, time: showTime(slot.at) })));
        }
        row.appendChild(actions);
      } else if (state === "skipped" && isMine(slot.dose)) {
        row.appendChild(button(T("Undo skip"), "undo-skip-" + slot.dose.id, function (node) {
          undoDose(slot.dose, node);
        }, T("{action}: {med}, {time}", { action: T("Undo skip"), med: slot.med.name, time: showTime(slot.at) })));
      }
      list.appendChild(row);
    });

    if (!slots.length) {
      summary.textContent = data.meds.length
        ? T("No doses scheduled today. Set times below to get reminders.")
        : T("No current medications are recorded.");
    } else {
      summary.textContent = T("{n} of {total} taken", { n: count.taken, total: slots.length })
        + (count.skipped ? " · " + T("{n} skipped", { n: count.skipped }) : "")
        + (count.overdue ? " · " + T("{n} overdue", { n: count.overdue }) : "")
        + (count.due ? " · " + T("{n} due now", { n: count.due }) : "");
      if (count.overdue) summary.className = "problem";
    }
  }

  function renderMedList() {
    var list = byId("med-list");
    list.textContent = "";
    if (data.ok.meds === null) return;
    if (!data.ok.meds && !data.meds.length) {
      list.appendChild(el("li", "problem", T("Medications could not be loaded.")));
      return;
    }
    if (!data.meds.length) {
      list.appendChild(el("li", "muted", T("No current medications are recorded.")));
      return;
    }

    data.meds.forEach(function (med) {
      var times = timesFor(med);
      var card = el("li", "med-card");
      card.appendChild(el("h3", "", med.name));
      card.appendChild(el("p", "", T("Dose: {dose}", { dose: doseText(med) })));

      var frequency = frequencyText(med);
      if (frequency) card.appendChild(el("p", "", T("How often: {text}", { text: frequency })));

      var when = times.rules.length
        ? T(times.source === "caregiver" ? "{times} (set by {who})" : "{times} (from the record)",
          { times: timesText(times.rules), who: times.setBy })
        : times.source === "caregiver"
          ? T("Reminders turned off by {who}", { who: times.setBy }) : T("No exact times set");
      card.appendChild(el("p", "", T("When to take: {text}", { text: when })));

      if (med.type === "MedicationRequest") {
        card.appendChild(el("span", "badge clinical", T("From an active prescription")));
      }

      var actions = el("div", "actions");
      var timesButton = button(times.rules.length ? T("Change times") : T("Set times"),
        "times-" + med.key, function () { openTimesForm(med, card); },
        T(times.rules.length ? "Change reminder times for {med}" : "Set reminder times for {med}", { med: med.name }));
      timesButton.disabled = !data.ok.reminders;
      if (canChangeTimes(reminderFor(med))) {
        actions.appendChild(timesButton);
      } else {
        card.appendChild(el("p", "result-date", T("Only {who} can change these times.", { who: times.setBy })));
      }
      actions.appendChild(button(T("Record a dose now"), "extra-" + med.key, function () {
        openDoseDialog(med);
      }, T("Record a dose of {med} taken now", { med: med.name })));
      card.appendChild(actions);
      list.appendChild(card);
    });

    if (data.meds.incomplete) {
      list.appendChild(el("li", "problem", T("There are more medications than this page can show.")));
    }
  }

  function renderRecentDoses() {
    var list = byId("recent-doses");
    list.textContent = "";
    if (!data.ok.doses) {
      list.appendChild(el("li", "muted", data.ok.doses === null
        ? T("Loading…") : T("Recorded doses could not be loaded.")));
      return;
    }
    var doses = data.doses.filter(isRecent).sort(function (a, b) {
      return doseTime(b) - doseTime(a);
    }).slice(0, 10);
    if (!doses.length) list.appendChild(el("li", "muted", T("No doses recorded in the last 24 hours.")));

    doses.forEach(function (dose) {
      var row = el("li", "care-row");
      var info = el("div");
      var name = codeText(dose.medicationCodeableConcept) ||
        (dose.medicationReference || {}).display || T("Medication");
      var skipped = isSkipped(dose);
      if (skipped) info.appendChild(el("span", "badge skipped", T("Skipped")));
      info.appendChild(el("strong", "", (skipped ? " " : "") + name));
      info.appendChild(el("span", "result-date", (skipped ? T("Reason: {reason}", { reason: skipReason(dose) }) + " · " : "") +
        showDateTime(doseTime(dose)) + " · " + doseRecorder(dose)));
      row.appendChild(info);
      if (ourId(dose, "dose") && isMine(dose)) {
        row.appendChild(button(T("Undo"), "undo-" + dose.id, function (node) {
          undoDose(dose, node);
        }, T(skipped ? "Undo skipped dose of {med}" : "Undo recorded dose of {med}", { med: name })));
      }
      list.appendChild(row);
    });
  }

  // Reloads recorded doses. Nothing may be saved if this fails, because the
  // dose could already have been given.
  function checkDoses() {
    return loadDoses().then(function (doses) {
      data.doses = doses;
      data.ok.doses = true;
    }, function (error) {
      var failure = new Error("Dose check failed");
      failure.explanation = T("Recent doses could not be checked, so it is not known whether this one was already recorded.") +
        " " + errorText(error);
      throw failure;
    });
  }

  // The one way a dose is saved, whichever button was used.
  // slot is the scheduled dose it counts as, or null for any other dose.
  // givenAt is when it was really given, or null for now.
  // changed() is asked after the reload; true means the person confirmed
  // against information that is now out of date, so nothing is saved.
  // reason is a CodeableConcept if the dose was skipped, not given.
  // Resolves to { saved, duplicate, changed, message }.
  function saveDose(med, slot, givenAt, changed, reason) {
    return checkDoses().then(function () {
      var existing = slot && doseForSlot(slot.id);
      if (existing) {
        return { duplicate: true, message: alreadyRecorded(med, existing) };
      }
      if (changed && changed()) return { changed: true };

      var resource = {
        resourceType: "MedicationAdministration",
        identifier: owned("dose", slot ? slot.id : null),
        status: reason ? "not-done" : "completed",
        subject: patientReference(),
        // FHIR requires a time here. For a skipped dose it is when that was
        // recorded, not when anything was given.
        effectiveDateTime: (givenAt || new Date()).toISOString(),
        performer: [{ actor: personReference() }]
      };
      if (reason) resource.statusReason = [reason];
      if (med.concept) {
        resource.medicationCodeableConcept = med.concept;
      } else if (med.reference && String(med.reference.reference || "").charAt(0) !== "#") {
        resource.medicationReference = Object.assign({}, med.reference, { display: med.name });
      } else {
        resource.medicationCodeableConcept = { text: med.name };
      }
      if (med.type === "MedicationRequest") resource.request = { reference: med.key };
      else resource.supportingInformation = [{ reference: med.key }];

      return save(resource).then(function (saved) {
        data.doses.push(saved);
        if (reason) {
          return { saved: true, message: T("{med}, {time} dose, recorded as skipped. Reason: {reason}.",
            { med: med.name, time: showTime(slot.at), reason: skipReason(saved) }) };
        }
        return { saved: true, message: givenAt
          ? T("{med} recorded as taken {when}.", { med: med.name, when: takenWhen(saved) })
          : T("{med} recorded as taken.", { med: med.name }) };
      });
    });
  }

  // "Mark as taken" on a scheduled dose.
  function recordDose(med, slot, node) {
    node.disabled = true;
    setStatus("med-status", T("Saving…"));
    saveDose(med, slot, null).then(function (result) {
      setStatus("med-status", result.message, !result.saved);
    }).catch(function (error) {
      setStatus("med-status", T("The dose was not saved.") + " " + errorText(error), true);
    }).then(function () {
      node.disabled = false;
      renderMeds();
    });
  }

  // ---------- "Skip" on a due or overdue dose ----------

  var SKIP_REASONS = {
    refused: "Refused", asleep: "Asleep", unwell: "Unwell",
    "not-available": "Not available", other: "Other"
  };
  var skippingSlot = null;   // the scheduled dose the skip form is open for

  function openSkipDialog(slot) {
    var dialog = byId("skip-dialog");
    if (dialog.open) return;
    skippingSlot = slot;
    byId("skip-form").reset();   // no reason is chosen in advance
    byId("skip-heading").textContent = T("Skip the {slot} dose of {med}?",
      { slot: slotName(slot, new Date()), med: slot.med.name });
    byId("skip-fields").hidden = false;
    byId("skip-save").hidden = false;
    byId("skip-cancel").textContent = T("Cancel");
    setStatus("skip-message", "");
    setSkipBusy(false);
    showSkipOther();
    dialog.showModal();
  }

  function showSkipOther() {
    byId("skip-other").hidden = !byId("skip-reason-other").checked;
  }

  function setSkipBusy(busy) {
    byId("skip-fields").disabled = busy;
    byId("skip-save").disabled = busy;
    byId("skip-cancel").disabled = busy;
  }

  // Returns the reason as a CodeableConcept, or null after saying what is missing.
  function readSkipReason() {
    var choice = document.querySelector("#skip-form input[name=skip-reason]:checked");
    if (!choice) {
      setStatus("skip-message", T("Choose a reason."), true);
      byId("skip-reason-refused").focus();
      return null;
    }
    var text = SKIP_REASONS[choice.value];
    if (choice.value === "other") {
      text = byId("skip-other-text").value.trim();
      if (!text) {
        setStatus("skip-message", T("Write the reason."), true);
        byId("skip-other-text").focus();
        return null;
      }
    }
    return {
      coding: [{ system: ID_SYSTEM + "skip-reason", code: choice.value, display: SKIP_REASONS[choice.value] }],
      text: text
    };
  }

  function submitSkip(event) {
    event.preventDefault();
    if (byId("skip-save").disabled || byId("skip-save").hidden) return;
    var reason = readSkipReason();
    if (!reason) return;

    var slot = skippingSlot;
    setSkipBusy(true);
    setStatus("skip-message", T("Saving…"));
    saveDose(slot.med, slot, null, null, reason).then(function (result) {
      setSkipBusy(false);
      if (result.saved) {
        setStatus("med-status", result.message);
        byId("skip-dialog").close();
        return;
      }
      // Someone already recorded this dose. Show who, with nothing left to save.
      byId("skip-fields").hidden = true;
      byId("skip-save").hidden = true;
      byId("skip-cancel").textContent = T("Close");
      byId("skip-cancel").focus();
      setStatus("skip-message", result.message, true);
    }).catch(function (error) {
      setSkipBusy(false);
      setStatus("skip-message", T("The skip was not saved.") + " " + errorText(error), true);
    });
  }

  function skipDialogClosed() {
    renderMeds();
    var opener = byId("skip-" + skippingSlot.id);
    if (opener) opener.focus();
  }

  // ---------- "Record a dose now" and "Given earlier" ----------

  // Reads the date and time boxes. Returns { at } or { error }.
  function readGivenTime() {
    var day = parseDate(byId("dose-date").value);
    var time = byId("dose-time").value;
    if (!day || !time) return { error: T("Enter the date and time it was given.") };
    var at = atTime(day, time);
    // When clocks move forward, an hour is skipped and the time would shift.
    if (pad(at.getHours()) + ":" + pad(at.getMinutes()) !== time.slice(0, 5)) {
      return { error: T("That time did not exist on that day because the clocks changed.") };
    }
    var ago = Date.now() - at.getTime();
    if (ago < 0) return { error: T("That time is in the future. Enter when it was really given.") };
    if (ago > EARLIEST_GIVEN) return { error: T("That is more than 24 hours ago. Only the last 24 hours can be recorded.") };
    return { at: at };
  }

  function showGivenFields() {
    byId("dose-when-fields").hidden = !byId("dose-earlier").checked;
  }

  // Taken doses of this medication in the last 24 hours, newest first, never skipped ones. Doses recorded by another
  // app may not point to this record, so the same name also counts.
  function dosesOf(med) {
    var name = med.name.trim().toLowerCase();
    return data.doses.filter(function (dose) {
      if (!isRecent(dose) || isSkipped(dose)) return false;
      var links = (dose.supportingInformation || []).concat(dose.request || []);
      var link = dose.medicationReference || {};
      return links.some(function (item) { return item.reference === med.key; }) ||
        (!!link.reference && !!med.reference && link.reference === med.reference.reference) ||
        (codeText(dose.medicationCodeableConcept) || link.display || "").trim().toLowerCase() === name;
    }).sort(function (a, b) { return doseTime(b) - doseTime(a); });
  }

  // Scheduled doses of this medication that are due or overdue, with nothing
  // recorded for them.
  function openSlots(med) {
    var now = new Date();
    return doseSlots(now).filter(function (slot) {
      var state = slotState(slot, now);
      return slot.med.key === med.key && (state === "due" || state === "overdue");
    });
  }

  // Everything the confirmation is based on, to notice if it changes.
  function doseFacts(med) {
    return dosesOf(med).map(function (dose) { return dose.id; })
      .concat(openSlots(med).map(function (slot) { return slot.id; })).join(" ");
  }

  // Always asks before saving: shows the last recorded dose, and if a scheduled
  // dose is waiting, asks whether this is that dose or an extra one. It gives
  // facts only; the app does not judge whether another dose is safe.
  // With onlySlot ("Given earlier" on a scheduled dose), it asks just for the
  // time and records that scheduled dose.
  function openDoseDialog(med, onlySlot) {
    var dialog = byId("dose-dialog");
    if (dialog.open) return;
    var saving = false;
    byId("dose-dialog-heading").textContent = T("Record a dose of {med}?", { med: med.name });
    show(T("Checking recent doses…"));

    var today = new Date();
    var yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    byId("dose-earlier").checked = !!onlySlot;
    byId("dose-now").checked = !onlySlot;
    byId("dose-when-options").hidden = !!onlySlot;
    byId("dose-date").min = dateKey(yesterday);
    byId("dose-date").max = dateKey(today);
    byId("dose-date").value = dateKey(onlySlot && onlySlot.at < today ? onlySlot.at : today);
    byId("dose-time").value = "";   // never guessed, so nobody confirms a wrong time
    showGivenFields();

    dialog.oncancel = function (event) { if (saving) event.preventDefault(); };
    dialog.onclose = function () {
      renderMeds();
      var opener = byId(onlySlot ? "earlier-" + onlySlot.id : "extra-" + med.key);
      if (opener) opener.focus();
    };
    dialog.showModal();

    // Reminder times decide which scheduled doses are waiting.
    Promise.all([checkDoses(), onlySlot ? null : loadReminders().then(function (reminders) {
      data.reminders = reminders;
      data.ok.reminders = true;
    }, function (error) {
      var failure = new Error("Reminder check failed");
      failure.explanation = T("Reminder times could not be checked, so it is not known whether a scheduled dose is due.") +
        " " + errorText(error);
      throw failure;
    })]).then(function () { ask(""); }, fail);

    function show(message, isError) {
      setStatus("dose-dialog-message", message, isError);
      byId("dose-dialog-facts").textContent = "";
      byId("dose-when").hidden = true;
      choices([]);
    }

    function fail(error) {
      saving = false;
      show(T("The dose was not saved.") + " " + errorText(error), true);
    }

    // Draws one button per choice, then Cancel (or Close if there is no choice).
    function choices(list) {
      var box = byId("dose-dialog-choices");
      box.textContent = "";
      list.forEach(function (choice, index) {
        var pick = button(choice.text, "dose-choice-" + index, choice.pick);
        if (choice.main) pick.classList.add("primary");
        box.appendChild(pick);
      });
      var cancel = button(list.length ? T("Cancel") : T("Close"), "dose-cancel", function () {
        dialog.close();
      });
      cancel.classList.add("quiet");
      cancel.disabled = saving;
      box.appendChild(cancel);
      if (dialog.open) cancel.focus();
    }

    function ask(notice) {
      saving = false;
      var recorded = onlySlot && doseForSlot(onlySlot.id);
      if (recorded) { show(alreadyRecorded(med, recorded), true); return; }
      setStatus("dose-dialog-message", notice, !!notice);
      var facts = byId("dose-dialog-facts");
      facts.textContent = "";
      var last = dosesOf(med)[0];
      facts.appendChild(el("p", "", last
        ? T("Last recorded dose: {when}, recorded by {who}.", { when: showDateTime(doseTime(last)), who: doseRecorder(last) })
        : T("No doses recorded in the last 24 hours.")));
      if (!last) facts.appendChild(el("p", "muted",
        T("Older doses are not shown here.")));

      var now = new Date();
      var waiting = onlySlot ? [onlySlot] : openSlots(med);
      openSlots(med).filter(function (slot) {
        return !onlySlot || slot.id === onlySlot.id;
      }).forEach(function (slot) {
        facts.appendChild(el("p", "", T(slotState(slot, now) === "due"
          ? "The {slot} dose is due now." : "The {slot} dose is overdue.", { slot: slotName(slot, now) })));
      });

      var based = doseFacts(med);
      var list = waiting.map(function (slot) {
        return { main: true, text: T("Count as the {slot} dose", { slot: slotName(slot, now) }), pick: function () { submit(slot, based); } };
      });
      if (!onlySlot) {
        list.push({
          main: !waiting.length,
          text: waiting.length ? T("Record as an extra dose") : T("Record this dose"),
          pick: function () { submit(null, based); }
        });
      }
      byId("dose-when").hidden = false;
      choices(list);
      if (onlySlot && dialog.open) byId("dose-time").focus();
    }

    function submit(slot, based) {
      var given = byId("dose-earlier").checked ? readGivenTime() : { at: null };
      if (given.error) {
        setStatus("dose-dialog-message", given.error, true);
        byId("dose-time").focus();
        return;
      }
      saving = true;
      show(T("Saving…"));
      saveDose(med, slot, given.at, function () { return doseFacts(med) !== based; }).then(function (result) {
        saving = false;
        if (result.changed) {
          ask(T("Nothing was saved, because the dose information just changed. Check it and choose again."));
        } else if (result.saved) {
          setStatus("med-status", result.message);
          dialog.close();
        } else {
          show(result.message, true);
        }
      }).catch(fail);
    }
  }

  function slotName(slot, now) {
    return dateKey(slot.at) !== dateKey(now)
      ? T("{time} (yesterday)", { time: showTime(slot.at) }) : showTime(slot.at);
  }

  function undoDose(dose, node) {
    if (!isMine(dose)) { renderMeds(); return; }
    node.disabled = true;
    save(Object.assign({}, dose, { status: "entered-in-error" })).then(function () {
      data.doses = data.doses.filter(function (item) { return item.id !== dose.id; });
      setStatus("med-status", isSkipped(dose)
        ? T("The skip was undone.") : T("The recorded dose was removed."));
    }).catch(function (error) {
      setStatus("med-status", T(isSkipped(dose) ? "The skip was not undone."
        : "The dose was not removed.") + " " + errorText(error), true);
    }).then(function () {
      node.disabled = false;
      renderMeds();
    });
  }

  function openTimesForm(med, card) {
    if (editingKey) closeTimesForm();
    // closeTimesForm redraws the list, so find this card again.
    var opener = byId("times-" + med.key);
    card = opener ? opener.closest(".med-card") : card;
    editingKey = med.key;

    var times = timesFor(med);
    var current = times.rules.map(function (rule) { return rule.time; });
    if (!current.length) current = suggestedTimes(med);
    var repeat = ((med.dosages[0] || {}).timing || {}).repeat || {};
    // Only pre-tick every day when the record does not say otherwise.
    var notDaily = repeat.periodUnit === "wk" || repeat.periodUnit === "mo" ||
      (repeat.periodUnit === "d" && repeat.period > 1);
    var days = times.rules.length ? times.rules[0].days : notDaily ? [] : DAY_CODES;

    var form = el("form", "times-form");
    form.appendChild(el("p", "muted", times.rules.length
      ? T("Everyone caring for this patient will see these times.")
      : T("Check the label or ask the pharmacist. Any times filled in below are only suggestions.")));

    var timeBox = el("div", "field-row");
    var pickers = [];
    function addTime(value) {
      var picker = timePicker(T("Time {n}", { n: pickers.length + 1 }), value);
      pickers.push(picker);
      timeBox.appendChild(picker.node);
      return picker;
    }
    (current.length ? current : [""]).forEach(function (time) { addTime(time); });
    form.appendChild(timeBox);
    form.appendChild(button(T("Add another time"), "add-time", function () { addTime("").focus(); }));

    var dayBox = el("fieldset");
    dayBox.appendChild(el("legend", "", T("Days")));
    DAY_CODES.forEach(function (code, index) {
      var label = el("label", "check");
      var input = el("input");
      input.type = "checkbox";
      input.value = code;
      input.checked = days.indexOf(code) >= 0;
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + DAY_NAMES[index]));
      dayBox.appendChild(label);
    });
    form.appendChild(dayBox);

    var message = el("p", "problem");
    message.setAttribute("role", "alert");
    form.appendChild(message);

    var actions = el("div", "actions");
    var submit = el("button", "small", T("Save times"));
    submit.type = "submit";
    actions.appendChild(submit);
    if (times.rules.length) {
      actions.appendChild(button(T("Turn off reminders"), "times-off", function () {
        saveTimes(med, [], [], submit, message);
      }));
    }
    actions.appendChild(button(T("Cancel"), "times-cancel", closeTimesForm));
    form.appendChild(actions);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var chosen = pickers.map(function (picker) { return picker.read(); })
        .filter(function (value, index, all) { return value && all.indexOf(value) === index; })
        .sort();
      var chosenDays = Array.from(dayBox.querySelectorAll("input:checked"))
        .map(function (input) { return input.value; });
      if (!chosen.length || !chosenDays.length) {
        message.textContent = T("Choose at least one time and one day.");
        return;
      }
      saveTimes(med, chosen, chosenDays, submit, message);
    });

    card.appendChild(form);
    pickers[0].focus();
  }

  function closeTimesForm() {
    var key = editingKey;
    editingKey = null;
    renderMeds();
    var opener = byId("times-" + key);
    if (opener) opener.focus();
  }

  // Saves reminder times as a Task. An empty list turns reminders off.
  function saveTimes(med, times, days, submit, message) {
    submit.disabled = true;
    message.textContent = "";

    // Check first whether someone else has set times since this page loaded.
    loadReminders().then(function (reminders) {
      data.reminders = reminders;
      var existing = reminderFor(med);
      if (!canChangeTimes(existing)) {
        setStatus("med-status", T("Someone else has already set times for {med}. Only they can change them.", { med: med.name }), true);
        closeTimesForm();
        return;
      }

      var now = new Date().toISOString();
      var input = { type: { text: "Reminder times" } };
      if (times.length) {
        input.valueTiming = { repeat: {
          dayOfWeek: days,
          timeOfDay: times.map(function (time) { return time + ":00"; })
        } };
      } else {
        input.valueString = "off";
      }

      return save(Object.assign({}, existing || {
        resourceType: "Task",
        status: "requested",
        intent: "plan",
        code: { text: "Medication reminder times" },
        focus: { reference: med.key },
        "for": patientReference(),
        authoredOn: now
      }, {
        identifier: owned("reminder", med.key),
        requester: { display: person.name },
        lastModified: now,
        input: [input]
      })).then(function (saved) {
        data.reminders = data.reminders.filter(function (item) { return item.id !== saved.id; });
        data.reminders.push(saved);
        setStatus("med-status", times.length
          ? T("Reminder times saved for {med}.", { med: med.name })
          : T("Reminders turned off for {med}.", { med: med.name }));
        closeTimesForm();
      });
    }).catch(function (error) {
      submit.disabled = false;
      message.textContent = T("The times were not saved.") + " " + errorText(error);
    });
  }

  // ---------- Reminders while the page is open ----------
  //
  // The switch belongs to the app, so it always works. When on, due doses show
  // at the top of the page. Browser pop-ups are an extra, if they are allowed.

  function popupPermission() {
    if (!("Notification" in window) || popupsFailed) return "unavailable";
    return Notification.permission;
  }

  function loadReminderChoice() {
    var saved = null;
    try { saved = localStorage.getItem("caregiver-reminders"); } catch (error) {}
    // People who allowed alerts before this switch existed keep them on.
    remindersOn = saved ? saved === "on" : popupPermission() === "granted";
  }

  function toggleReminders() {
    remindersOn = !remindersOn;
    try { localStorage.setItem("caregiver-reminders", remindersOn ? "on" : "off"); } catch (error) {}
    if (remindersOn) {
      // Turning reminders back on shows anything that is due right now.
      notified = {};
      dismissed = {};
      if (popupPermission() === "default") {
        Notification.requestPermission().then(showReminders, showReminders);
      }
    }
    showReminders();
  }

  function showReminders() {
    renderReminderSwitch();
    renderDueReminder();
    sendPopups();
  }

  function renderReminderSwitch() {
    byId("toggle-reminders").textContent = remindersOn ? T("Turn off reminders") : T("Turn on reminders");
    var extra = {
      granted: "Browser pop-ups are on too.",
      denied: "Browser pop-ups are blocked. To get them as well, allow notifications for this site in your browser settings.",
      "default": "Allow notifications if your browser asks, to get pop-ups as well.",
      unavailable: "This browser cannot show pop-ups from this page."
    };
    var message = remindersOn
      ? T("Reminders are on. Due doses appear at the top of this page.") + " " + T(extra[popupPermission()])
      : T("Reminders are off on this device.");
    // Only write changes, so screen readers do not repeat it every minute.
    if (byId("reminder-status").textContent !== message) setStatus("reminder-status", message);
  }

  // Doses to remind about now. Empty if we cannot tell what was already taken.
  function dueSlots() {
    if (!remindersOn || !data.ok.meds || !data.ok.doses || !data.ok.reminders) return [];
    var now = new Date();
    return doseSlots(now).filter(function (slot) {
      return !slot.dose && now >= slot.at && now - slot.at <= OVERDUE_AFTER;
    });
  }

  function renderDueReminder() {
    var slots = dueSlots().filter(function (slot) { return !dismissed[slot.id]; });
    var text = slots.length ? T("Medication due: {list}", { list: slots.map(function (slot) {
      return T("{med} at {time}", { med: slot.med.name, time: showTime(slot.at) });
    }).join(", ") }) : "";
    if (byId("due-text").textContent !== text) byId("due-text").textContent = text;
    byId("due-reminder").hidden = !slots.length;
  }

  function dismissReminder() {
    dueSlots().forEach(function (slot) { dismissed[slot.id] = true; });
    renderDueReminder();
  }

  var namedPopups = [];   // pop-ups on screen that name a medication

  function appOnScreen() {
    return document.visibilityState === "visible" && document.hasFocus();
  }

  // Pop-ups can appear over other apps, on a lock screen, or on a shared
  // display. They name the medication only while someone is looking at the app.
  // Otherwise one generic pop-up covers everything that is due.
  function sendPopups() {
    if (popupPermission() !== "granted") return;
    var waiting = dueSlots().filter(function (slot) { return !notified[slot.id]; });
    if (!waiting.length) return;
    waiting.forEach(function (slot) { notified[slot.id] = true; });
    try {
      if (appOnScreen()) {
        waiting.forEach(function (slot) {
          namedPopups.push(new Notification(T("Medication due"), {
            body: T("{med} at {time}", { med: slot.med.name, time: showTime(slot.at) }),
            tag: slot.id
          }));
        });
      } else {
        new Notification(EVENT_TITLE, { body: EVENT_DETAILS, tag: "givenat-" + Date.now() });
      }
    } catch (error) {
      // Chrome on Android refuses pop-ups from a plain page.
      popupsFailed = true;
      renderReminderSwitch();
    }
  }

  // Takes named pop-ups away when the person leaves the app, so the names do
  // not stay behind in the notification list.
  function closeNamedPopups() {
    if (appOnScreen()) return;
    namedPopups.forEach(function (popup) { if (popup.close) popup.close(); });
    namedPopups = [];
  }

  // ---------- Calendar ----------

  function icsText(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n")
      .replace(/;/g, "\\;").replace(/,/g, "\\,");
  }

  // Calendar lines may not be longer than 75 bytes; longer ones are folded.
  function icsFold(line) {
    var out = "", bytes = 0;
    Array.from(line).forEach(function (character) {
      var size = new TextEncoder().encode(character).length;
      if (bytes + size > 73) { out += "\r\n "; bytes = 1; }
      out += character;
      bytes += size;
    });
    return out;
  }

  function icsDate(date, utc) {
    return utc
      ? date.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"
      : dateKey(date).replace(/-/g, "") + "T" + pad(date.getHours()) + pad(date.getMinutes()) + "00";
  }

  // Also used for pop-ups when the app is not on screen.
  // Calendars are often shared and shown on lock screens, so events say nothing
  // about which medication or dose it is. Never add names, doses, or record ids
  // to anything that goes into an event.
  var EVENT_TITLE = T("Medication reminder");
  var EVENT_DETAILS = T("Open GivenAt to see what is due and whether it was already given.");

  // Repeating events in the device's local time, for both the calendar file and
  // the Google Calendar links. Medications with the same time, days, and end
  // date share one event. names is only for showing inside the app.
  function calendarEvents(now) {
    var events = [];
    data.meds.forEach(function (med) {
      timesFor(med).rules.forEach(function (rule) {
        var days = DAY_CODES.filter(function (code) { return rule.days.indexOf(code) >= 0; });
        var first = null;
        var from = med.start && med.start > now ? med.start : now;
        for (var i = 0; i < 8 && !first; i += 1) {
          var day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
          var at = atTime(day, rule.time);
          if (days.indexOf(DAY_CODES[day.getDay()]) >= 0 && at >= from) first = at;
        }
        if (!first || (med.end && first > med.end)) return;

        var id = rule.time.replace(":", "") + "-" + days.join("") +
          (med.end ? "-" + dateKey(med.end) : "");
        var event = events.filter(function (item) { return item.id === id; })[0];
        if (event) {
          if (event.names.indexOf(med.name) < 0) event.names.push(med.name);
          if (first < event.start) event.start = first;
          if (med.end > event.end) event.end = med.end;
          return;
        }
        events.push({
          id: id,
          names: [med.name],
          rule: { time: rule.time, days: days },
          start: first,
          end: med.end,
          repeat: days.length === 7 ? "FREQ=DAILY" : "FREQ=WEEKLY;BYDAY=" +
            days.map(function (code) { return code.slice(0, 2).toUpperCase(); }).join(",")
        });
      });
    });
    return events.sort(function (a, b) { return a.start - b.start; });
  }

  function buildCalendar(now) {
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GivenAt//EN", "CALSCALE:GREGORIAN"];
    calendarEvents(now).forEach(function (event) {
      lines.push("BEGIN:VEVENT",
        "UID:reminder-" + event.id + "@smart-caregiver-app",
        "DTSTAMP:" + icsDate(now, true),
        "DTSTART:" + icsDate(event.start),
        "DURATION:PT15M",
        "RRULE:" + event.repeat + (event.end ? ";UNTIL=" + icsDate(event.end) : ""),
        "SUMMARY:" + icsText(EVENT_TITLE),
        "DESCRIPTION:" + icsText(EVENT_DETAILS),
        "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M",
        "DESCRIPTION:" + icsText(EVENT_TITLE),
        "END:VALARM", "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.map(icsFold).join("\r\n") + "\r\n";
  }

  // Opens Google Calendar with the event filled in. The person checks it and
  // presses Save there, so this app never needs access to their calendar.
  function googleLink(event) {
    var params = new URLSearchParams({
      action: "TEMPLATE",
      text: EVENT_TITLE,
      details: EVENT_DETAILS,
      dates: icsDate(event.start) + "/" + icsDate(new Date(event.start.getTime() + 15 * MINUTE)),
      ctz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      recur: "RRULE:" + event.repeat + (event.end ? ";UNTIL=" + icsDate(event.end, true) : "")
    });
    return "https://calendar.google.com/calendar/render?" + params.toString();
  }

  function noEventsText() {
    if (data.ok.meds === null || data.ok.reminders === null) return T("Medications are still loading. Try again in a moment.");
    if (!data.ok.meds || !data.ok.reminders) return T("Medication times could not be loaded. Press Refresh and try again.");
    return T("There are no medication times to add yet. Use Set times on a medication below first.");
  }

  function calendarReady() {
    return !!data.ok.meds && !!data.ok.reminders && calendarEvents(new Date()).length > 0;
  }

  function toggleGoogle() {
    googleOpen = !googleOpen;
    renderGoogleLinks();
    setStatus("calendar-status", googleOpen && !calendarReady() ? noEventsText() : "");
  }

  function renderGoogleLinks() {
    byId("google-calendar").setAttribute("aria-expanded", String(googleOpen));
    var ready = googleOpen && calendarReady();
    byId("google-panel").hidden = !ready;
    var list = byId("google-links");
    list.textContent = "";
    if (!ready) return;
    calendarEvents(new Date()).forEach(function (event) {
      var row = el("li");
      var link = el("a", "", T("Add {times}: {meds}", { times: timesText([event.rule]), meds: event.names.join(", ") }));
      link.id = "google-" + event.id;
      link.href = googleLink(event);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      row.appendChild(link);
      list.appendChild(row);
    });
  }

  function downloadCalendar() {
    if (!calendarReady()) { setStatus("calendar-status", noEventsText(), true); return; }
    var url = URL.createObjectURL(new Blob([buildCalendar(new Date())], { type: "text/calendar" }));
    var link = el("a");
    link.href = url;
    link.download = "medication-reminders.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    setStatus("calendar-status", T("Calendar file downloaded. Open it to add the reminders. If the times change, delete the old events yourself and download it again."));
  }

  // ---------- Schedule tab ----------

  function shiftName(shift) {
    return (shift.actor || []).filter(function (actor) {
      return String(actor.reference || "").indexOf("Patient/") < 0;
    }).map(function (actor) { return actor.display; }).filter(Boolean).join(", ") ||
      T("Name not recorded");
  }

  function renderShifts() {
    var list = byId("shift-list");
    // Shown above the tabs. Only changes are written, so screen readers do not
    // repeat it every minute.
    function showOnDuty(message, isError) {
      if (byId("on-now").textContent !== message) setStatus("on-now", message, isError);
    }
    if (data.ok.shifts === null || (!data.ok.shifts && !data.shifts.length)) {
      var failed = data.ok.shifts === false;
      var message = failed ? T("The schedule could not be loaded.") : T("Loading schedule…");
      showOnDuty(message, failed);
      list.textContent = "";
      list.appendChild(el("li", failed ? "problem" : "muted", message));
      return;
    }

    var now = new Date();
    var shifts = data.shifts.map(function (item) {
      return {
        item: item,
        start: parseDate(item.planningHorizon.start),
        end: parseDate(item.planningHorizon.end, true)
      };
    }).filter(function (shift) {
      return shift.start && shift.end && shift.end > now;
    }).sort(function (a, b) { return a.start - b.start; });

    var current = shifts.filter(function (shift) { return shift.start <= now; });
    showOnDuty(current.length
      ? T("On duty now: {list}", { list: current.map(function (shift) {
        return T("{name} (until {time})", { name: shiftName(shift.item), time: dateKey(shift.end) === dateKey(now)
          ? showTime(shift.end) : showDateTime(shift.end) });
      }).join(", ") })
      : T("No one is signed up right now."));

    keepFocus(function () {
      list.textContent = "";
      if (!shifts.length) list.appendChild(el("li", "muted", T("No upcoming shifts yet.")));
      var lastDay = "";
      shifts.forEach(function (shift) {
        if (dateKey(shift.start) !== lastDay) {
          lastDay = dateKey(shift.start);
          list.appendChild(el("li", "day-heading", showDay(shift.start)));
        }
        var name = shiftName(shift.item);
        var row = el("li", "care-row");
        var info = el("div");
        info.appendChild(el("strong", "", name));
        info.appendChild(el("span", "result-date", T("{start} to {end}", {
          start: showTime(shift.start),
          end: dateKey(shift.start) === dateKey(shift.end) ? showTime(shift.end) : showDateTime(shift.end)
        })));
        if (shift.item.comment) info.appendChild(el("span", "note-text", shift.item.comment));
        row.appendChild(info);
        if (isMine(shift.item)) {
          row.appendChild(button(T("Remove"), "shift-" + shift.item.id, function (node) {
            removeShift(shift.item, node);
          }, T("Remove shift for {name}, {when}", { name: name, when: showDateTime(shift.start) })));
        }
        list.appendChild(row);
      });
    });
  }

  var shiftStart = null;
  var shiftEnd = null;

  function addShift(event) {
    event.preventDefault();
    var form = byId("shift-form");
    var name = byId("shift-name").value.trim();
    var day = parseDate(byId("shift-date").value);
    var from = shiftStart.read();
    var to = shiftEnd.read();
    if (!name || !day || !from || !to) {
      setStatus("shift-status", T("Fill in the name, date, start and end."), true);
      return;
    }
    if (from === to) {
      setStatus("shift-status", T("The start and end times must be different."), true);
      return;
    }
    var start = atTime(day, from);
    // An end time earlier than the start means the shift runs past midnight.
    if (to < from) day.setDate(day.getDate() + 1);
    var end = atTime(day, to);
    if (end <= new Date()) {
      setStatus("shift-status", T("That shift has already ended. Choose a later date or time."), true);
      return;
    }

    var submit = form.querySelector("button[type=submit]");
    submit.disabled = true;
    setStatus("shift-status", T("Saving…"));
    var resource = {
      resourceType: "Schedule",
      identifier: owned("shift"),
      active: true,
      serviceType: [{ text: "Caregiver shift" }],
      actor: [patientReference(), { display: name }],
      planningHorizon: { start: start.toISOString(), end: end.toISOString() }
    };
    var comment = byId("shift-note").value.trim();
    if (comment) resource.comment = comment;

    save(resource).then(function (saved) {
      data.shifts = data.shifts.concat(saved);
      data.ok.shifts = true;
      byId("shift-note").value = "";
      setStatus("shift-status", T("{name} is signed up for {when}.", { name: name, when: showDateTime(start) }));
      renderShifts();
    }).catch(function (error) {
      setStatus("shift-status", T("The shift was not saved.") + " " + errorText(error), true);
    }).then(function () { submit.disabled = false; });
  }

  function removeShift(shift, node) {
    if (!isMine(shift)) { renderShifts(); return; }
    if (!confirm(T("Remove this shift for {name}?", { name: shiftName(shift) }))) return;
    node.disabled = true;
    save(Object.assign({}, shift, { active: false })).then(function () {
      data.shifts = data.shifts.filter(function (item) { return item.id !== shift.id; });
      setStatus("shift-status", T("Shift removed."));
      renderShifts();
    }).catch(function (error) {
      node.disabled = false;
      setStatus("shift-status", T("The shift was not removed.") + " " + errorText(error), true);
    });
  }

  // ---------- Notes tab ----------

  function renderNotes() {
    keepFocus(function () {
      var list = byId("note-list");
      list.textContent = "";
      if (data.ok.notes === null) {
        list.appendChild(el("li", "muted", T("Loading notes…")));
        return;
      }
      if (!data.ok.notes && !data.notes.length) {
        list.appendChild(el("li", "problem", T("Notes could not be loaded.")));
        return;
      }
      if (!data.notes.length) list.appendChild(el("li", "muted", T("No notes yet.")));

      data.notes.slice().sort(function (a, b) {
        return (parseDate(b.sent) || 0) - (parseDate(a.sent) || 0);
      }).forEach(function (note) {
        var author = personText((note.sender || {}).display) || T("Name not recorded");
        var sent = parseDate(note.sent);
        var row = el("li", "care-row");
        var info = el("div");
        info.appendChild(el("span", "note-text", ((note.payload || [])[0] || {}).contentString || ""));
        info.appendChild(el("span", "result-date", author + (sent ? " · " + showDateTime(sent) : "")));
        row.appendChild(info);
        if (isMine(note)) {
          row.appendChild(button(T("Remove"), "note-" + note.id, function (node) {
            removeNote(note, node);
          }, T("Remove your note")));
        }
        list.appendChild(row);
      });
    });
  }

  function addNote(event) {
    event.preventDefault();
    var input = byId("note-text");
    var text = input.value.trim();
    if (!text) { setStatus("note-status", T("Write a note first."), true); return; }

    var submit = byId("note-form").querySelector("button[type=submit]");
    submit.disabled = true;
    setStatus("note-status", T("Saving…"));
    save({
      resourceType: "Communication",
      identifier: owned("note"),
      status: "completed",
      subject: patientReference(),
      sent: new Date().toISOString(),
      sender: personReference(),
      payload: [{ contentString: text }]
    }).then(function (saved) {
      data.notes = data.notes.concat(saved);
      data.ok.notes = true;
      input.value = "";
      setStatus("note-status", T("Note saved."));
      renderNotes();
    }).catch(function (error) {
      setStatus("note-status", T("The note was not saved.") + " " + errorText(error), true);
    }).then(function () { submit.disabled = false; });
  }

  function removeNote(note, node) {
    if (!isMine(note)) { renderNotes(); return; }
    if (!confirm(T("Remove this note?"))) return;
    node.disabled = true;
    save(Object.assign({}, note, { status: "entered-in-error" })).then(function () {
      data.notes = data.notes.filter(function (item) { return item.id !== note.id; });
      setStatus("note-status", T("Note removed."));
      renderNotes();
    }).catch(function (error) {
      node.disabled = false;
      setStatus("note-status", T("The note was not removed.") + " " + errorText(error), true);
    });
  }

  // ---------- Loading and refreshing ----------

  function renderAll() {
    renderMeds();
    renderShifts();
    renderNotes();
    showReminders();
  }

  var refreshing = false;
  var clearing = false;

  // Reloads everything so changes from other caregivers appear.
  function refresh() {
    if (refreshing || clearing) return Promise.resolve();
    refreshing = true;
    ensureSession().catch(function () {});   // tried again on the next refresh
    var loaders = {
      meds: loadMeds, doses: loadDoses, reminders: loadReminders,
      shifts: loadShifts, notes: loadNotes
    };
    var names = Object.keys(loaders);
    return Promise.all(names.map(function (name) {
      return loaders[name]().then(function (list) {
        data[name] = list;
        data.ok[name] = true;
      }).catch(function () { data.ok[name] = false; });
    })).then(function () {
      refreshing = false;
      var failed = names.some(function (name) { return !data.ok[name]; });
      setStatus("sync-status", failed
        ? T("Some information could not be updated. It may be out of date.")
        : T("Updated at {time}.", { time: showTime(new Date()) }), failed);
      renderAll();
    });
  }

  // ---------- Who is signed in ----------

  var session = null;          // this sign-in's Task on the server
  var sessionTouched = 0;
  var sessionRequest = null;   // a save on its way, so two never overlap

  function sessionKey() { return "caregiver-session:" + patientId; }

  function knownSession() {
    if (session) return session;
    try { return JSON.parse(sessionStorage.getItem(sessionKey())); } catch (error) { return null; }
  }

  // Marks this tab as signed in to this patient. The id is kept for the tab,
  // so reloading the page does not count as another person.
  function touchSession() {
    if (sessionRequest) return sessionRequest;
    var resource = Object.assign({
      resourceType: "Task",
      identifier: identifier("session"),
      status: "in-progress",
      intent: "plan",
      code: { text: "GivenAt sign-in" },
      "for": patientReference()
    }, knownSession(), { lastModified: new Date().toISOString() });

    sessionRequest = (resource.id ? client.update(resource) : client.create(resource))
      .then(function (saved) {
        if (!saved || !saved.id) throw new Error("The server did not confirm the sign-in.");
        session = saved;
        sessionTouched = Date.now();
        try { sessionStorage.setItem(sessionKey(), JSON.stringify(saved)); } catch (error) {}
      });
    var done = function () { sessionRequest = null; };
    sessionRequest.then(done, done);
    return sessionRequest;
  }

  function ensureSession() {
    return session && Date.now() - sessionTouched < SESSION_TOUCH
      ? Promise.resolve() : touchSession();
  }

  // ---------- Ending a shift, resetting, and cleaning up ----------
  //
  // Only records carrying this app's own identifier are ever deleted. The
  // patient's original records are never touched.

  // Resolves when the work is done, fails, or takes too long.
  function atMost(milliseconds, work) {
    return new Promise(function (resolve) {
      setTimeout(resolve, milliseconds);
      work.then(resolve, resolve);
    });
  }

  // Lets a session save on its way finish, so it cannot reappear afterwards.
  function settleSession() {
    clearing = true;
    return (sessionRequest || Promise.resolve()).catch(function () {});
  }

  // "Sign out": removes only this sign-in's Task and keeps every entry.
  // Never blocks leaving: a Task left behind is cleaned up after 24 hours.
  function endShift() {
    if (!client) return Promise.resolve();
    return atMost(SIGN_OUT_WAIT, settleSession().then(function () {
      var known = knownSession();
      return known && known.id ? removeRecord("Task", known.id) : null;
    }));
  }

  // "Reset demo": deletes everything this app saved for this patient, from
  // every caregiver, then the names on this device. If any entry is left, it
  // fails, the names stay, and the person stays in.
  function resetDemo() {
    if (!client) return Promise.reject(new Error("Not signed in."));
    var everything = function () { return true; };
    var problem = null;
    return settleSession().then(function () {
      // Let every kind finish before reporting a problem. Otherwise deletions
      // would still be running while the person carries on.
      return Promise.all(["dose", "reminder", "note", "shift", "session"].map(function (kind) {
        return clearRecords(kind, "", everything).catch(function (error) { problem = error; });
      }));
    }).then(function () {
      if (problem) throw problem;
    }).then(function () {
      peopleInMemory = [];
      try {
        localStorage.removeItem("caregiver-reminders");
        localStorage.removeItem("caregiver-people");
      } catch (error) {}
    }, function (error) {
      clearing = false;
      touchSession().catch(function () {});
      refresh();
      throw error;
    });
  }

  // Runs after someone picks their name and before any data loads. Deletes this
  // app's notes and sign-ins last updated over 24 hours ago, doses over 48 hours
  // ago, reminder times over 7 days ago, and shifts that ended over 24 hours ago. Problems are ignored: sign-in goes on, and the next one retries.
  function cleanUp(signedInClient) {
    client = signedInClient;
    patientId = client.patient.id;
    var cutoff = new Date(Date.now() - KEEP_ENTRIES);
    var doseCutoff = new Date(Date.now() - KEEP_DOSES);
    var reminderCutoff = new Date(Date.now() - KEEP_REMINDERS);
    function before(date) { return encodeURIComponent("lt" + date.toISOString()); }

    // The search narrows the list, but the record's own dates decide.
    function updatedBefore(date) {
      return function (item) {
        var updated = parseDate(item.meta && item.meta.lastUpdated);
        return !!updated && updated < date;
      };
    }
    function hasEnded(item) {
      var end = parseDate(item.planningHorizon && item.planningHorizon.end, true);
      return !!end && end < cutoff;
    }

    // One kind failing does not stop the others.
    return atMost(SIGN_IN_WAIT, Promise.all([
      clearRecords("dose", "&_lastUpdated=" + before(doseCutoff), updatedBefore(doseCutoff)),
      clearRecords("note", "&_lastUpdated=" + before(cutoff), updatedBefore(cutoff)),
      clearRecords("reminder", "&_lastUpdated=" + before(reminderCutoff), updatedBefore(reminderCutoff)),
      clearRecords("session", "&_lastUpdated=" + before(cutoff), updatedBefore(cutoff)),
      clearRecords("shift", "&date=" + before(cutoff), hasEnded)
    ].map(function (work) { return work.catch(function () {}); })));
  }

  function removeRecord(type, id) {
    return client["delete"](type + "/" + id).catch(function (error) {
      // Already deleted, for example by another caregiver resetting the demo.
      if (!/\b(404|410)\b/.test(String(error && error.message))) throw error;
    });
  }

  var KINDS = {
    dose: "MedicationAdministration", reminder: "Task", session: "Task",
    note: "Communication", shift: "Schedule"
  };

  // Deletes this app's records of one kind for this patient, if matches(record)
  // is true. filter is added to the search.
  function clearRecords(kind, filter, matches) {
    var type = KINDS[kind];
    var removed = {};
    var patientFilter = type === "Schedule"
      ? "actor=" + encodeURIComponent("Patient/" + patientId)
      : "patient=" + encodeURIComponent(patientId);

    function nextPage() {
      // The changing time keeps the server from answering with an old search.
      var until = new Date(Date.now() + 24 * HOUR).toISOString();
      return search(type + "?" + patientFilter +
        "&identifier=" + encodeURIComponent(ID_SYSTEM + kind + "|") + filter +
        "&_lastUpdated=" + encodeURIComponent("le" + until) + "&_count=" + PAGE_SIZE)
        .then(function (list) {
          var ours = withRecentSaves(list, type).filter(function (item) {
            return item.resourceType === type && ourId(item, kind) && !removed[item.id] &&
              matches(item);
          });
          if (!ours.length) return;
          return removeAll(ours).then(nextPage);
        });
    }

    // Ten at a time, to go easy on the shared server.
    function removeAll(items) {
      if (!items.length) return Promise.resolve();
      return Promise.all(items.slice(0, 10).map(function (item) {
        return removeRecord(type, item.id).then(function () {
          removed[item.id] = true;
          delete recentSaves[type + "/" + item.id];
        });
      })).then(function () { return removeAll(items.slice(10)); });
    }

    return nextPage();
  }

  function start(signedInClient) {
    client = signedInClient;
    patientId = client.patient.id;

    byId("person-name").textContent = person.self ? T("the patient") : person.name;
    byId("shift-name").value = person.self ? "" : person.name;
    byId("switch-person").addEventListener("click", switchPerson);
    shiftStart = timePicker(T("Start"));
    shiftEnd = timePicker(T("End"));
    byId("shift-times").appendChild(shiftStart.node);
    byId("shift-times").appendChild(shiftEnd.node);

    byId("shift-date").value = dateKey(new Date());
    byId("shift-date").min = dateKey(new Date());
    byId("shift-form").addEventListener("submit", addShift);
    byId("note-form").addEventListener("submit", addNote);
    byId("refresh").addEventListener("click", refresh);
    byId("download-calendar").addEventListener("click", downloadCalendar);
    byId("google-calendar").addEventListener("click", toggleGoogle);
    byId("toggle-reminders").addEventListener("click", toggleReminders);
    byId("skip-form").addEventListener("submit", submitSkip);
    byId("skip-form").addEventListener("change", showSkipOther);
    byId("skip-cancel").addEventListener("click", function () { byId("skip-dialog").close(); });
    byId("skip-dialog").addEventListener("close", skipDialogClosed);
    byId("skip-dialog").addEventListener("cancel", function (event) {
      if (byId("skip-cancel").disabled) event.preventDefault();   // still saving
    });
    byId("dose-now").addEventListener("change", showGivenFields);
    byId("dose-earlier").addEventListener("change", showGivenFields);
    byId("dismiss-reminder").addEventListener("click", dismissReminder);

    loadReminderChoice();
    renderAll();
    setInterval(refresh, REFRESH_EVERY);
    window.addEventListener("blur", closeNamedPopups);
    document.addEventListener("visibilitychange", function () {
      closeNamedPopups();
      if (!document.hidden) refresh();
    });
    return refresh();
  }

  // For the shared summary: a fresh list, with the dose as text.
  function currentMedications() {
    return loadMeds().then(function (meds) {
      meds.forEach(function (med) {
        med.dose = doseText(med);
        // Viewers often show only the dosage text and drop the amount, so the
        // text that is shared says both. The structured amount stays as it is.
        var field = med.resource.dosage ? "dosage" : "dosageInstruction";
        if (!med.dosages.length) return;
        med.resource = Object.assign({}, med.resource);
        med.resource[field] = med.dosages.map(function (dosage) {
          var one = { dosages: [dosage] };
          var parts = [doseText(one), dosage.text ? "" : frequencyText(one)].filter(function (part) {
            return part && part !== T("Not recorded");
          });
          return parts.length ? Object.assign({}, dosage, { text: parts.join(" · ") }) : dosage;
        });
      });
      return meds;
    });
  }

  function personTag() { return person ? person.tag : ""; }

  function isPatient() { return !!person && !!person.self; }

  return {
    currentMedications: currentMedications, isPatient: isPatient, personTag: personTag,
    choosePerson: choosePerson, cleanUp: cleanUp, start: start,
    endShift: endShift, resetDemo: resetDemo
  };
})();
