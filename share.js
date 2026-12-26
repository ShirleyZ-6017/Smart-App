// "Share health summary": lets the patient review what is in their record,
// choose what to share, and create a link and QR code for a clinic.
//
//   1. review()  loads fresh data and lists it with a checkbox per section.
//   2. create()  builds a FHIR document laid out like an International Patient
//                Summary, encrypts it here in the browser, and uploads only the
//                encrypted copy. The key is in the link, not on the server.
//   3. stop()    turns the link off. It also expires by itself.
//
// The link is remembered in this browser, for the person who made it, so they
// can show it again or stop it after closing the page.
//
// Uses helpers defined in index.html (formatName, formatQuantity, and others).
var ShareApp = (function () {
  var API = "https://api.vaxx.link/api/shl";
  var VIEWER = "https://viewer.tcpdev.org/#";
  var JOSE = "https://cdn.jsdelivr.net/npm/jose@4.15.5/+esm";
  var LINK_HOURS = 72;

  var client = null;
  var patient = null;
  var sections = null;   // what the last review found
  var active = null;     // the link that is on: { id, token, url, passcode, expires }

  function byId(id) { return document.getElementById(id); }

  function say(message, isError) {
    byId("share-status").textContent = message;
    byId("share-status").classList.toggle("problem", !!isError);
  }

  // ---------- Loading ----------

  // Fails if the list is cut off: a summary must not leave things out silently.
  function searchAll(query, type) {
    return client.request({ url: query, cache: "no-store" }).then(function (bundle) {
      if (((bundle && bundle.link) || []).some(function (link) { return link.relation === "next"; })) {
        throw new Error("Too many records");
      }
      return ((bundle && bundle.entry) || []).map(function (entry) { return entry.resource; })
        .filter(function (item) { return item && item.resourceType === type; });
    });
  }

  function isCurrent(item) {
    return ["resolved", "inactive", "remission"].indexOf(codeOf(item.clinicalStatus)) < 0 &&
      ["entered-in-error", "refuted"].indexOf(codeOf(item.verificationStatus)) < 0;
  }

  function nameOf(concept) {
    return (concept && (concept.text || (concept.coding || []).map(function (coding) {
      return coding.display;
    }).filter(Boolean)[0])) || T("Name not recorded");
  }

  // Lists the same thing once, even if the record repeats it.
  function once(items) {
    var seen = {};
    return items.filter(function (item) {
      var key = item.text.toLowerCase();
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }

  function loadMedications() {
    return CareApp.currentMedications().then(function (meds) {
      if (meds.incomplete) throw new Error("Too many records");
      return once(meds.map(function (med) {
        var resource = Object.assign({}, med.resource);
        // The name travels with the entry, so the reader needs no second lookup.
        if (!resource.medicationCodeableConcept) resource.medicationCodeableConcept = { text: med.name };
        delete resource.medicationReference;
        return { text: T("{name} (dose: {dose})", { name: med.name, dose: med.dose }), resource: resource };
      }));
    });
  }

  function loadAllergies(patientId) {
    return searchAll("AllergyIntolerance?patient=" + patientId + "&_count=200", "AllergyIntolerance")
      .then(function (list) {
        return once(list.filter(isCurrent).map(function (item) {
          var reactions = [];
          (item.reaction || []).forEach(function (reaction) {
            (reaction.manifestation || []).forEach(function (sign) { reactions.push(nameOf(sign)); });
          });
          var about = [item.type ? T(item.type) : "", reactions.length ? T("reaction: {list}", { list: reactions.join(", ") }) : ""].filter(Boolean);
          return {
            text: nameOf(item.code) + (about.length ? " (" + about.join("; ") + ")" : ""),
            resource: item
          };
        }));
      });
  }

  function loadConditionsToShare(patientId) {
    return searchAll("Condition?patient=" + patientId + "&_count=200", "Condition").then(function (list) {
      return once(list.filter(isCurrent).map(function (item) {
        return { text: nameOf(item.code), resource: item };
      }));
    });
  }

  // Results are shared with at most 2 decimals, like the app shows them.
  function rounded(observation) {
    var copy = JSON.parse(JSON.stringify(observation));
    [copy].concat(copy.component || []).forEach(function (part) {
      var quantity = part.valueQuantity;
      if (quantity && typeof quantity.value === "number") quantity.value = Number(quantity.value.toFixed(2));
    });
    return copy;
  }

  // The newest of each result shown on the Patient tab.
  function loadResults() {
    return searchPatientObservations(client, client.patient.id).then(function (observations) {
      var results = [];
      function add(label, code) {
        var item = newestObservation(observations, code);
        var quantity = quantityFromObservation(item);
        if (quantity) results.push({ text: T("{label}: {value}", { label: T(label), value: formatQuantity(quantity) + dated(item) }), resource: rounded(item) });
      }
      function dated(item) {
        var date = formatDate(item.effectiveDateTime || item.issued);
        return date ? " (" + date + ")" : "";
      }
      add("Height", "8302-2");
      var panel = newestObservation(observations, "85354-9");
      var systolic = panel && componentQuantity(panel, "8480-6");
      var diastolic = panel && componentQuantity(panel, "8462-4");
      if (systolic && diastolic) {
        results.push({
          text: T("{label}: {value}", { label: T("Blood pressure"), value: formatNumber(systolic.value) + "/" +
            formatNumber(diastolic.value) + " " + systolic.unit + dated(panel) }),
          resource: rounded(panel)
        });
      } else {
        add("Systolic blood pressure", "8480-6");
        add("Diastolic blood pressure", "8462-4");
      }
      add("HDL", "2085-9");
      add("LDL", "13457-7");
      return results;
    });
  }

  // ---------- Remembering the link ----------

  function storePrefix() { return "givenat-share:" + client.patient.id + ":"; }

  function remember(link) {
    active = link;
    try {
      if (link) localStorage.setItem(storePrefix() + CareApp.personTag(), JSON.stringify(link));
      else localStorage.removeItem(storePrefix() + CareApp.personTag());
    } catch (error) {}
  }

  // Shows this person's link again if it is still on.
  function restore() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(storePrefix() + CareApp.personTag())); } catch (error) {}
    if (!saved) return;
    if (!(saved.expires > Date.now())) { remember(null); return; }
    active = saved;
    showLink(saved);
    say(T("You are sharing a summary. It shows the record as it was when you made the link."));
  }

  // For "Reset demo": turns off every link made on this device for this patient.
  function stopAll() {
    var keys = [];
    try {
      keys = Object.keys(localStorage).filter(function (key) { return key.indexOf(storePrefix()) === 0; });
    } catch (error) {}
    return Promise.all(keys.map(function (key) {
      var link = null;
      try { link = JSON.parse(localStorage.getItem(key)); } catch (error) {}
      var off = link && link.expires > Date.now() ? turnOff(link) : Promise.resolve();
      return off.then(function () { localStorage.removeItem(key); });
    })).then(function () { active = null; });
  }

  // ---------- Step 1: review ----------

  function review() {
    var button = byId("share");
    button.disabled = true;
    byId("share-review").hidden = true;
    say(T("Loading your summary…"));
    var id = encodeURIComponent(client.patient.id);

    var parts = [
      { key: "medications", title: T("Medications"), code: "10160-0", load: loadMedications },
      { key: "allergies", title: T("Allergies and intolerances"), code: "48765-2", load: function () { return loadAllergies(id); } },
      { key: "conditions", title: T("Health conditions"), code: "11450-4", load: function () { return loadConditionsToShare(id); } },
      { key: "results", title: T("Recent results"), code: "30954-2", load: loadResults }
    ];

    return Promise.all(parts.map(function (part) {
      return part.load().then(function (items) { part.items = items; }, function () {
        throw new Error(T("{part} could not be loaded, so no summary was made. It would look complete when it is not. Please try again later.",
          { part: part.title }));
      });
    })).then(function () {
      sections = parts;
      drawReview();
      say(T("Check the list below, then create your link.") +
        (active ? " " + T("Your current link stops working when you create a new one.") : ""));
      byId("share-review-heading").focus();
    }).catch(function (error) {
      sections = null;
      say(error.message, true);
    }).then(function () { button.disabled = false; });
  }

  function sharedPatient() {
    // Record numbers, such as a social security number, are left out.
    var copy = { resourceType: "Patient" };
    ["name", "gender", "birthDate", "telecom", "address"].forEach(function (field) {
      if (patient[field]) copy[field] = patient[field];
    });
    return copy;
  }

  function drawReview() {
    var details = [formatName(patient), patient.gender && T(patient.gender), formatDate(patient.birthDate)];
    if ((patient.telecom || []).length) details.push(T("contact details"));
    if ((patient.address || []).length) details.push(T("address"));
    byId("share-details").textContent = T("Always included: {list}.", { list: details.filter(Boolean).join(", ") });

    var box = byId("share-sections");
    box.textContent = "";
    sections.forEach(function (section) {
      var group = document.createElement("div");
      var label = document.createElement("label");
      var input = document.createElement("input");
      input.type = "checkbox";
      input.checked = true;
      input.id = "share-" + section.key;
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + section.title + " (" + section.items.length + ")"));
      group.appendChild(label);
      var list = document.createElement("ul");
      (section.items.length ? section.items : [{ text: T("None in this record") }]).forEach(function (item) {
        var row = document.createElement("li");
        row.textContent = item.text;
        list.appendChild(row);
      });
      group.appendChild(list);
      box.appendChild(group);
    });
    byId("share-review").hidden = false;
  }

  // ---------- Step 2: create ----------

  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function narrative(html) {
    return { status: "generated", div: '<div xmlns="http://www.w3.org/1999/xhtml">' + html + "</div>" };
  }

  function entryFor(resource, patientUrl) {
    var copy = JSON.parse(JSON.stringify(resource));
    var id = crypto.randomUUID();
    // These point to records that are not in the document.
    ["encounter", "context", "recorder", "asserter", "performer", "requester", "informationSource",
      "derivedFrom", "basedOn", "partOf", "hasMember", "reasonReference", "specimen", "device",
      "dispenseRequest", "priorPrescription", "evidence", "stage", "meta", "identifier"
    ].forEach(function (field) { delete copy[field]; });
    copy.id = id;
    if (copy.subject) copy.subject = { reference: patientUrl };
    if (copy.patient) copy.patient = { reference: patientUrl };
    return { fullUrl: "urn:uuid:" + id, resource: copy };
  }

  function buildDocument(chosen) {
    var now = new Date().toISOString();
    var patientEntry = entryFor(sharedPatient(), null);
    var entries = [patientEntry];

    var documentSections = sections.map(function (section) {
      var out = {
        title: section.title,
        code: { coding: [{ system: "http://loinc.org", code: section.code }] }
      };
      var included = chosen.indexOf(section.key) >= 0;
      if (included && section.items.length) {
        var added = section.items.map(function (item) { return entryFor(item.resource, patientEntry.fullUrl); });
        entries = entries.concat(added);
        out.text = narrative("<ul>" + section.items.map(function (item) {
          return "<li>" + escapeHtml(item.text) + "</li>";
        }).join("") + "</ul>");
        out.entry = added.map(function (item) { return { reference: item.fullUrl }; });
      } else {
        // The reader must be able to tell "none" from "not shared".
        var reason = included
          ? "None in this record. This does not confirm that there are none."
          : "Not shared. The person sharing this summary chose to leave this section out.";
        // The clinic may not read French, so this safety note keeps the English too.
        out.text = narrative(escapeHtml(I18n.french ? T(reason) + " / " + reason : reason));
        out.emptyReason = { coding: [{
          system: "http://terminology.hl7.org/CodeSystem/list-empty-reason",
          code: included ? "unavailable" : "withheld"
        }] };
      }
      return out;
    });

    var composition = entryFor({
      resourceType: "Composition",
      status: "final",
      type: { coding: [{ system: "http://loinc.org", code: "60591-5", display: "Patient summary Document" }] },
      subject: {},
      date: now,
      author: [{ display: "GivenAt" }],
      title: T("Patient Health Summary"),
      section: documentSections
    }, patientEntry.fullUrl);

    return {
      resourceType: "Bundle",
      type: "document",
      identifier: { system: "urn:ietf:rfc:3986", value: "urn:uuid:" + crypto.randomUUID() },
      timestamp: now,
      entry: [composition].concat(entries)
    };
  }

  function newPasscode() {
    // Values past the last full million are skipped so every code is equally likely.
    var value = new Uint32Array(1);
    do { crypto.getRandomValues(value); } while (value[0] >= 4294000000);
    return String(value[0] % 1000000).padStart(6, "0");
  }

  async function send(url, options) {
    var response = await fetch(url, options);
    if (!response.ok) throw new Error("The sharing service did not accept the request.");
    return response;
  }

  async function create() {
    var button = byId("share-create");
    var chosen = sections.filter(function (section) {
      return byId("share-" + section.key).checked;
    }).map(function (section) { return section.key; });
    if (!chosen.length) { say(T("Choose at least one section to share."), true); return; }

    button.disabled = true;
    byId("share").disabled = true;
    say(T("Encrypting your summary…"));
    var made = null;
    try {
      if (active) await turnOff(active);   // only one link at a time
      remember(null);
      byId("share-result").hidden = true;

      var jose = await import(JOSE);
      var key = crypto.getRandomValues(new Uint8Array(32));
      var encrypted = await new jose.CompactEncrypt(
        new TextEncoder().encode(JSON.stringify(buildDocument(chosen)))
      ).setProtectedHeader({ alg: "dir", enc: "A256GCM", cty: "application/fhir+json" }).encrypt(key);

      say(T("Uploading the encrypted copy…"));
      var expires = Math.floor(Date.now() / 1000) + LINK_HOURS * 60 * 60;
      var passcode = newPasscode();
      var link = await (await send(API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ exp: expires, passcode: passcode })
      })).json();
      made = { id: link.id, token: link.managementToken };
      await send(API + "/" + encodeURIComponent(made.id) + "/file", {
        method: "POST",
        headers: { "content-type": "application/fhir+json", authorization: "Bearer " + made.token },
        body: encrypted
      });

      made.url = VIEWER + "shlink:/" + base64url(JSON.stringify({
        url: API + "/" + made.id,
        key: base64url(key),
        exp: expires,
        flag: "P",
        label: T("Patient Health Summary")
      }));
      made.passcode = passcode;
      made.expires = expires * 1000;
      remember(made);
      showLink(made);
      byId("share-result-heading").focus();
      say(T("Your link is ready."));
    } catch (error) {
      if (made && !active) turnOff(made).catch(function () {});
      say(T("The link was not created. Check your connection and try again."), true);
    } finally {
      button.disabled = false;
      byId("share").disabled = false;
    }
  }

  function showLink(link) {
    byId("share-review").hidden = true;
    byId("share-passcode").textContent = link.passcode;
    byId("share-expires").textContent = new Date(link.expires).toLocaleString(I18n.locale, {
      weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
    });
    byId("share-link").value = link.url;
    byId("share-open").href = link.url;
    var qr = byId("qr");
    qr.textContent = "";
    new QRCode(qr, { text: link.url, width: 264, height: 264, correctLevel: QRCode.CorrectLevel.L });
    byId("share-result").hidden = false;
  }

  // ---------- Step 3: stop ----------

  function turnOff(link) {
    return send(API + "/" + encodeURIComponent(link.id), {
      method: "DELETE",
      headers: { authorization: "Bearer " + link.token }
    });
  }

  function stop() {
    var button = byId("share-stop");
    if (!active) return;
    button.disabled = true;
    say(T("Turning the link off…"));
    turnOff(active).then(function () {
      remember(null);
      byId("share-result").hidden = true;
      byId("qr").textContent = "";
      byId("share-link").value = "";
      byId("share-open").removeAttribute("href");
      say(T("Sharing stopped. The link and QR code no longer work."));
      byId("share").focus();
    }, function () {
      say(T("The link could not be turned off, so it still works. Try again."), true);
    }).then(function () { button.disabled = false; });
  }

  function start(signedInClient, signedInPatient) {
    client = signedInClient;
    patient = signedInPatient;
    byId("share").addEventListener("click", review);
    byId("share-create").addEventListener("click", create);
    byId("share-stop").addEventListener("click", stop);
    restore();
  }

  return { start: start, stopAll: stopAll };
})();
