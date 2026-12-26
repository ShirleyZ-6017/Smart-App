// French and English text for GivenAt.
//
// The English text in the pages and scripts is also the key, so English needs no
// list. T("Taken {when}", { when: ... }) returns the French text if French is on.
// Text from the medical record, such as medication names and doses, is never
// translated: a wrong translation could be dangerous.
var I18n = (function () {
  var FR = {
    // ----- Pages -----
    "Medications, notes, and schedules, shared.": "Médicaments, notes et horaires, en partage.",
    "Welcome": "Bienvenue",
    "For people who take several medications, and the family and caregivers who help them. Keep track of doses together, and share a health summary at a visit instead of filling in the same form again. Everyone should sign in to the same patient.": "Pour les personnes qui prennent plusieurs médicaments, leur famille et les personnes aidantes. Suivez les doses ensemble et partagez un résumé de santé lors d'un rendez-vous au lieu de remplir encore le même formulaire. Tout le monde doit se connecter au dossier de la même personne.",
    "Sign in": "Se connecter",
    "Health check": "Vérification du site",
    "Loading the patient record…": "Chargement du dossier…",
    "Who are you?": "Qui êtes-vous?",
    "Choose who you are to open the record. It is shown on everything you add.": "Indiquez qui vous êtes pour ouvrir le dossier. Votre choix s'affiche sur tout ce que vous ajoutez.",
    "I'm the patient": "Je suis le patient ou la patiente",
    "I'm a caregiver": "Je suis une personne aidante",
    "Enter your name": "Entrez votre nom",
    "This is a public demo, so use a made-up name.": "Ceci est une démo publique : utilisez un nom inventé.",
    "Continue": "Continuer",
    "Patient record": "Dossier du patient",
    "Demo only.": "Démo seulement.",
    "What you enter is saved on a public test server that anyone can read. Entries are deleted after 1 to 2 days, and reminder times after 7 days. Do not enter real names or health details.": "Ce que vous entrez est enregistré sur un serveur de test public que tout le monde peut lire. Les entrées sont supprimées après 1 à 2 jours, et les heures de rappel après 7 jours. N'entrez pas de vrais noms ni de vrais renseignements de santé.",
    "You are": "Vous êtes",
    "Switch person": "Changer de personne",
    "You can only remove or change what you added.": "Vous pouvez seulement retirer ou modifier ce que vous avez ajouté.",
    "Refresh": "Actualiser",
    "Dismiss": "Fermer",
    "Going to a visit?": "Vous avez un rendez-vous?",
    "Share my health summary": "Partager mon résumé de santé",
    "Sections": "Sections",
    "Medications": "Médicaments",
    "Patient": "Patient",
    "Schedule": "Horaire",
    "Notes": "Notes",
    "Patient information": "Renseignements sur le patient",
    "Name": "Nom",
    "Gender": "Genre",
    "Date of birth": "Date de naissance",
    "Age": "Âge",
    "Not recorded": "Non indiqué",
    "Health conditions": "Problèmes de santé",
    "Loading conditions…": "Chargement des problèmes de santé…",
    "Past conditions": "Problèmes de santé passés",
    "Recent results": "Résultats récents",
    "Recent observation results": "Résultats récents",
    "The sandbox patient has no matching observations.": "Aucun résultat correspondant pour ce patient.",
    "Height": "Taille",
    "Blood pressure": "Tension artérielle",
    "HDL": "HDL",
    "LDL": "LDL",
    "Share health summary": "Partager le résumé de santé",
    "Going to a visit? Share your current medications, allergies and intolerances, health conditions, and recent results instead of writing them on a form again. The clinic scans a QR code to open them.": "Vous avez un rendez-vous? Partagez vos médicaments, allergies et intolérances, problèmes de santé et résultats récents au lieu de les réécrire sur un formulaire. La clinique lit un code QR pour les ouvrir.",
    "Review what to share": "Vérifier ce qui sera partagé",
    "Check your summary": "Vérifiez votre résumé",
    "This comes from the medical record. If something is wrong or missing, tell the clinic. Untick anything you do not want to share.": "Ces renseignements viennent du dossier médical. Si quelque chose est faux ou manquant, dites-le à la clinique. Décochez ce que vous ne voulez pas partager.",
    "Notes, shifts, reminder times, and recorded doses are never shared.": "Les notes, les quarts, les heures de rappel et les doses enregistrées ne sont jamais partagés.",
    "Create link and QR code": "Créer le lien et le code QR",
    "Show this to the clinic": "Montrez ceci à la clinique",
    "Passcode:": "Code d'accès :",
    "They need it to open the summary. Tell them only when you want them to.": "La clinique en a besoin pour ouvrir le résumé. Donnez-le seulement quand vous le voulez.",
    "QR code for the health summary": "Code QR du résumé de santé",
    "Works until": "Fonctionne jusqu'au",
    "(3 days), or until you stop sharing. It stays on if you close this page. Come back here on this device to show it again or stop it.": "(3 jours), ou jusqu'à ce que vous arrêtiez le partage. Il reste actif si vous fermez cette page. Revenez ici sur cet appareil pour l'afficher de nouveau ou l'arrêter.",
    "See what the clinic sees": "Voir ce que la clinique voit",
    "Stop sharing": "Arrêter le partage",
    "Link": "Lien",
    "Today's doses": "Doses d'aujourd'hui",
    "Reminders": "Rappels",
    "While this page is open, due doses can appear at the top of the page.": "Quand cette page est ouverte, les doses à donner peuvent s'afficher en haut de la page.",
    "Turn on reminders": "Activer les rappels",
    "Turn off reminders": "Désactiver les rappels",
    "Add to your calendar": "Ajouter à votre calendrier",
    "Calendar reminders also work when this page is closed. They do not name the medication or dose.": "Les rappels du calendrier fonctionnent aussi quand cette page est fermée. Ils n'indiquent ni le médicament ni la dose.",
    "Google Calendar": "Google Agenda",
    "Download calendar file": "Télécharger le fichier de calendrier",
    "Choose each one, then press": "Choisissez chaque rappel, puis appuyez sur",
    "Save": "Enregistrer",
    "in Google Calendar. Google uses your usual notification time, which may be before the dose is due.": "dans Google Agenda. Google utilise votre délai de notification habituel, qui peut être avant l'heure de la dose.",
    "Adding one twice creates a duplicate. To stop or change a reminder, edit or delete it in Google Calendar.": "Ajouter un rappel deux fois crée un doublon. Pour arrêter ou changer un rappel, modifiez-le ou supprimez-le dans Google Agenda.",
    "Current medications": "Médicaments actuels",
    "Recently recorded doses": "Doses enregistrées récemment",
    "Who is caring for the patient": "Qui s'occupe du patient",
    "Sign up for a shift": "S'inscrire pour un quart",
    "Caregiver name": "Nom de la personne aidante",
    "Date": "Date",
    "For an overnight shift, enter the end time on the next morning.": "Pour un quart de nuit, entrez l'heure de fin du lendemain matin.",
    "Note (optional)": "Note (facultatif)",
    "Add shift": "Ajouter le quart",
    "Caregiver notes": "Notes des personnes aidantes",
    "New note": "Nouvelle note",
    "Save note": "Enregistrer la note",
    "Finished?": "Terminé?",
    "Signing out keeps everyone's entries. Come back on this device and choose who you are to change yours.": "La déconnexion conserve les entrées de tout le monde. Revenez sur cet appareil et indiquez qui vous êtes pour modifier les vôtres.",
    "Sign out": "Se déconnecter",
    "Reset demo": "Réinitialiser la démo",
    "Why was it skipped?": "Pourquoi la dose est-elle sautée?",
    "Refused": "Refus",
    "Asleep": "Endormi(e)",
    "Unwell": "Malaise",
    "Not available": "Non disponible",
    "Other": "Autre",
    "Reason": "Raison",
    "Skip this dose": "Sauter cette dose",
    "Cancel": "Annuler",
    "When was it given?": "Quand a-t-elle été donnée?",
    "Now": "Maintenant",
    "Given earlier": "Donnée plus tôt",
    "Exact time": "Heure exacte",
    "Choose a patient": "Choisissez un patient",
    "These made-up patients from the SMART sandbox work well for a demo. After you choose one, the sandbox asks you to sign in as that patient. Select": "Ces patients fictifs du serveur de test SMART conviennent bien à une démo. Après votre choix, le serveur de test, en anglais, vous demande de vous connecter comme ce patient. Choisissez",
    "Login": "Login",
    "there; the password is already filled in.": "sur cette page; le mot de passe est déjà rempli.",
    "Use the sandbox's own list": "Utiliser la liste du serveur de test",
    "Back to GivenAt": "Retour à GivenAt",
    "You are leaving this page for the SMART sandbox.": "Vous quittez cette page pour le serveur de test SMART.",
    "Starting sign-in…": "Connexion en cours…",
    "Could not start sign-in": "Impossible de commencer la connexion",

    // ----- Messages in index.html -----
    "We could not sign in or load the patient record. Please try signing in again.": "Impossible de se connecter ou de charger le dossier. Veuillez vous connecter de nouveau.",
    "Patient information loaded, but recent results could not be retrieved. Please try again later.": "Les renseignements sont chargés, mais pas les résultats récents. Réessayez plus tard.",
    "Signing out…": "Déconnexion…",
    "Reset the demo? This clears EVERY caregiver's entries for this patient: all doses, reminder times, shifts, and notes, not just yours. It also turns off summary links made on this device and removes all names from the \"Who are you?\" list on this device. It cannot be undone.": "Réinitialiser la démo? Cela efface les entrées de TOUTES les personnes aidantes pour ce patient : les doses, les heures de rappel, les quarts et les notes, pas seulement les vôtres. Cela désactive aussi les liens de résumé créés sur cet appareil et retire tous les noms de la liste « Qui êtes-vous? » de cet appareil. C'est irréversible.",
    "Deleting every caregiver's entries…": "Suppression de toutes les entrées…",
    "Something could not be deleted or turned off, so you are still signed in. Check your connection and try Reset demo again, or sign out without deleting.": "Un élément n'a pas pu être supprimé ou désactivé : vous êtes toujours connecté. Vérifiez votre connexion et réessayez, ou déconnectez-vous sans supprimer.",
    "Unnamed condition": "Problème de santé sans nom",
    "Status not recorded": "Statut non indiqué",
    "Showing the first 200 condition records.": "Les 200 premiers problèmes de santé sont affichés.",
    "No current conditions are recorded.": "Aucun problème de santé actuel n'est indiqué.",
    "Health conditions could not be loaded. Please try again later.": "Les problèmes de santé n'ont pas pu être chargés. Réessayez plus tard.",
    "Active": "Actif", "Recurrence": "Récurrence", "Relapse": "Rechute",
    "Inactive": "Inactif", "Remission": "Rémission", "Resolved": "Résolu",
    "male": "Homme", "female": "Femme", "other": "Autre", "unknown": "Inconnu",
    "Recorded {date}": "Mesuré le {date}",
    "{n} years": "{n} ans",

    // ----- caregiver.js -----
    "Sun": "dim.", "Mon": "lun.", "Tue": "mar.", "Wed": "mer.", "Thu": "jeu.", "Fri": "ven.", "Sat": "sam.",
    "Today, {day}": "Aujourd'hui, {day}",
    "Tomorrow, {day}": "Demain, {day}",
    "{day} at {time}": "{day} à {time}",
    "at {time}": "à {time}",
    "Patient (self)": "Patient (soi-même)",
    "the patient": "le patient ou la patiente",
    "Remove": "Retirer",
    "Remove {name} from this device? Anything they added stays, but they will no longer be able to remove it.": "Retirer {name} de cet appareil? Ses entrées restent, mais cette personne ne pourra plus les retirer.",
    "Remove {name} from this device": "Retirer {name} de cet appareil",
    "Someone else? Enter your name": "Une autre personne? Entrez votre nom",
    "Enter your name to continue.": "Entrez votre nom pour continuer.",
    "hour": "heure", "minutes": "minutes", "AM or PM": "AM ou PM", "Hour": "Heure",
    "The server did not allow it. Sign out, sign in again, and retry.": "Le serveur a refusé. Déconnectez-vous, reconnectez-vous, puis réessayez.",
    "Check your connection and try again.": "Vérifiez votre connexion et réessayez.",
    "There are more dose records than the app can check.": "Il y a plus de doses enregistrées que l'application ne peut en vérifier.",
    "Unnamed medication": "Médicament sans nom",
    "dose(s)": "dose(s)",
    "As needed": "Au besoin",
    "Once every {period}": "Une fois par {period}",
    "{n} times every {period}": "{n} fois par {period}",
    "day": "jour", "week": "semaine", "month": "mois",
    "{n} hours": "{n} heures", "{n} days": "{n} jours", "{n} weeks": "{n} semaines", "{n} months": "{n} mois",
    "a caregiver": "une personne aidante",
    "not recorded": "non indiquée",
    "name not recorded": "nom non indiqué",
    "Name not recorded": "Nom non indiqué",
    "This dose of {med} was already recorded as skipped {when} by {who}. Reason: {reason}. Nothing was saved.": "Cette dose de {med} a déjà été enregistrée comme sautée {when} par {who}. Raison : {reason}. Rien n'a été enregistré.",
    "To change it, undo the skip first.": "Pour la modifier, annulez d'abord le saut.",
    "Only they can undo it. If a dose was given after all, use Record a dose now.": "Seule cette personne peut l'annuler. Si une dose a finalement été donnée, utilisez Enregistrer une dose maintenant.",
    "{med} was already taken {when}, recorded by {who}. Do not give it again.": "{med} : dose déjà prise {when}, enregistrée par {who}. Ne la donnez pas de nouveau.",
    "Loading doses…": "Chargement des doses…",
    "Today's doses could not be checked, so this list is hidden. Check with the other caregivers before giving a dose.": "Les doses d'aujourd'hui n'ont pas pu être vérifiées : la liste est masquée. Vérifiez auprès des autres personnes aidantes avant de donner une dose.",
    "Taken": "Prise", "Skipped": "Sautée", "Overdue": "En retard", "Due now": "À donner", "Upcoming": "À venir",
    "Yesterday": "Hier",
    "Reason: {reason} · recorded by {who} {when}": "Raison : {reason} · enregistré par {who} {when}",
    "Taken {when} · recorded by {who}": "Prise {when} · enregistrée par {who}",
    "Dose: {dose}": "Dose : {dose}",
    "Mark as taken": "Marquer comme prise",
    "Skip": "Sauter",
    "Undo skip": "Annuler le saut",
    "{action}: {med}, {time}": "{action} : {med}, {time}",
    "No doses scheduled today. Set times below to get reminders.": "Aucune dose prévue aujourd'hui. Réglez les heures ci-dessous pour recevoir des rappels.",
    "No current medications are recorded.": "Aucun médicament actuel n'est indiqué.",
    "{n} of {total} taken": "{n} sur {total} prises",
    "{n} skipped": "{n} sautées", "{n} overdue": "{n} en retard", "{n} due now": "{n} à donner",
    "Medications could not be loaded.": "Les médicaments n'ont pas pu être chargés.",
    "How often: {text}": "Fréquence : {text}",
    "When to take: {text}": "Quand la prendre : {text}",
    "{times} (set by {who})": "{times} (réglé par {who})",
    "{times} (from the record)": "{times} (selon le dossier)",
    "Reminders turned off by {who}": "Rappels désactivés par {who}",
    "No exact times set": "Aucune heure exacte",
    "From an active prescription": "Selon une ordonnance active",
    "Change times": "Changer les heures",
    "Set times": "Régler les heures",
    "Change reminder times for {med}": "Changer les heures de rappel pour {med}",
    "Set reminder times for {med}": "Régler les heures de rappel pour {med}",
    "Only {who} can change these times.": "Seul(e) {who} peut changer ces heures.",
    "Record a dose now": "Enregistrer une dose maintenant",
    "Record a dose of {med} taken now": "Enregistrer une dose de {med} prise maintenant",
    "There are more medications than this page can show.": "Il y a plus de médicaments que cette page ne peut en afficher.",
    "Loading…": "Chargement…",
    "Recorded doses could not be loaded.": "Les doses enregistrées n'ont pas pu être chargées.",
    "No doses recorded in the last 24 hours.": "Aucune dose enregistrée dans les dernières 24 heures.",
    "Medication": "Médicament",
    "Reason: {reason}": "Raison : {reason}",
    "Undo": "Annuler",
    "Undo skipped dose of {med}": "Annuler le saut de {med}",
    "Undo recorded dose of {med}": "Annuler la dose enregistrée de {med}",
    "Recent doses could not be checked, so it is not known whether this one was already recorded.": "Les doses récentes n'ont pas pu être vérifiées : on ne sait pas si celle-ci a déjà été enregistrée.",
    "{med}, {time} dose, recorded as skipped. Reason: {reason}.": "{med}, dose de {time} : enregistrée comme sautée. Raison : {reason}.",
    "{med} recorded as taken.": "{med} : dose enregistrée comme prise.",
    "{med} recorded as taken {when}.": "{med} : dose enregistrée comme prise {when}.",
    "Saving…": "Enregistrement…",
    "The dose was not saved.": "La dose n'a pas été enregistrée.",
    "Skip the {slot} dose of {med}?": "Sauter la dose de {slot} de {med}?",
    "Choose a reason.": "Choisissez une raison.",
    "Write the reason.": "Écrivez la raison.",
    "Close": "Fermer",
    "The skip was not saved.": "Le saut n'a pas été enregistré.",
    "Enter the date and time it was given.": "Entrez la date et l'heure où elle a été donnée.",
    "That time did not exist on that day because the clocks changed.": "Cette heure n'a pas existé ce jour-là à cause du changement d'heure.",
    "That time is in the future. Enter when it was really given.": "Cette heure est dans le futur. Entrez l'heure réelle.",
    "That is more than 24 hours ago. Only the last 24 hours can be recorded.": "C'était il y a plus de 24 heures. Seules les dernières 24 heures peuvent être enregistrées.",
    "Record a dose of {med}?": "Enregistrer une dose de {med}?",
    "Checking recent doses…": "Vérification des doses récentes…",
    "Reminder times could not be checked, so it is not known whether a scheduled dose is due.": "Les heures de rappel n'ont pas pu être vérifiées : on ne sait pas si une dose est prévue maintenant.",
    "Last recorded dose: {when}, recorded by {who}.": "Dernière dose enregistrée : {when}, par {who}.",
    "Older doses are not shown here.": "Les doses plus anciennes ne sont pas affichées ici.",
    "The {slot} dose is due now.": "La dose de {slot} est à donner maintenant.",
    "The {slot} dose is overdue.": "La dose de {slot} est en retard.",
    "Count as the {slot} dose": "Compter comme la dose de {slot}",
    "Record as an extra dose": "Enregistrer comme dose supplémentaire",
    "Record this dose": "Enregistrer cette dose",
    "Nothing was saved, because the dose information just changed. Check it and choose again.": "Rien n'a été enregistré, car les renseignements viennent de changer. Vérifiez-les et choisissez de nouveau.",
    "{time} (yesterday)": "{time} (hier)",
    "The skip was undone.": "Le saut a été annulé.",
    "The recorded dose was removed.": "La dose enregistrée a été retirée.",
    "The skip was not undone.": "Le saut n'a pas été annulé.",
    "The dose was not removed.": "La dose n'a pas été retirée.",
    "Everyone caring for this patient will see these times.": "Toutes les personnes qui s'occupent de ce patient verront ces heures.",
    "Check the label or ask the pharmacist. Any times filled in below are only suggestions.": "Vérifiez l'étiquette ou demandez au pharmacien. Les heures déjà remplies ci-dessous ne sont que des suggestions.",
    "Time {n}": "Heure {n}",
    "Add another time": "Ajouter une heure",
    "Days": "Jours",
    "Save times": "Enregistrer les heures",
    "Choose at least one time and one day.": "Choisissez au moins une heure et un jour.",
    "Someone else has already set times for {med}. Only they can change them.": "Une autre personne a déjà réglé les heures pour {med}. Elle seule peut les changer.",
    "Reminder times saved for {med}.": "Heures de rappel enregistrées pour {med}.",
    "Reminders turned off for {med}.": "Rappels désactivés pour {med}.",
    "The times were not saved.": "Les heures n'ont pas été enregistrées.",
    "Browser pop-ups are on too.": "Les notifications du navigateur sont aussi activées.",
    "Browser pop-ups are blocked. To get them as well, allow notifications for this site in your browser settings.": "Les notifications du navigateur sont bloquées. Pour les recevoir aussi, autorisez-les pour ce site dans les paramètres du navigateur.",
    "Allow notifications if your browser asks, to get pop-ups as well.": "Autorisez les notifications si votre navigateur le demande, pour les recevoir aussi.",
    "This browser cannot show pop-ups from this page.": "Ce navigateur ne peut pas afficher de notifications pour cette page.",
    "Reminders are on. Due doses appear at the top of this page.": "Les rappels sont activés. Les doses à donner s'affichent en haut de cette page.",
    "Reminders are off on this device.": "Les rappels sont désactivés sur cet appareil.",
    "Medication due: {list}": "Médicament à donner : {list}",
    "{med} at {time}": "{med} à {time}",
    "Medication due": "Médicament à donner",
    "Medication reminder": "Rappel de médicament",
    "Open GivenAt to see what is due and whether it was already given.": "Ouvrez GivenAt pour voir ce qui est à donner et si la dose a déjà été donnée.",
    "Medications are still loading. Try again in a moment.": "Les médicaments sont en cours de chargement. Réessayez dans un instant.",
    "Medication times could not be loaded. Press Refresh and try again.": "Les heures n'ont pas pu être chargées. Appuyez sur Actualiser et réessayez.",
    "There are no medication times to add yet. Use Set times on a medication below first.": "Il n'y a pas encore d'heures à ajouter. Utilisez d'abord Régler les heures pour un médicament ci-dessous.",
    "Add {times}: {meds}": "Ajouter {times} : {meds}",
    "Calendar file downloaded. Open it to add the reminders. If the times change, delete the old events yourself and download it again.": "Fichier de calendrier téléchargé. Ouvrez-le pour ajouter les rappels. Si les heures changent, supprimez vous-même les anciens événements et téléchargez-le de nouveau.",
    "The schedule could not be loaded.": "L'horaire n'a pas pu être chargé.",
    "Loading schedule…": "Chargement de l'horaire…",
    "On duty now: {list}": "En service maintenant : {list}",
    "{name} (until {time})": "{name} (jusqu'à {time})",
    "No one is signed up right now.": "Personne n'est inscrit en ce moment.",
    "No upcoming shifts yet.": "Aucun quart à venir.",
    "{start} to {end}": "{start} à {end}",
    "Remove shift for {name}, {when}": "Retirer le quart de {name}, {when}",
    "Fill in the name, date, start and end.": "Remplissez le nom, la date, le début et la fin.",
    "The start and end times must be different.": "Les heures de début et de fin doivent être différentes.",
    "That shift has already ended. Choose a later date or time.": "Ce quart est déjà terminé. Choisissez une date ou une heure plus tardive.",
    "{name} is signed up for {when}.": "{name} : inscription pour {when}.",
    "The shift was not saved.": "Le quart n'a pas été enregistré.",
    "Remove this shift for {name}?": "Retirer ce quart de {name}?",
    "Shift removed.": "Quart retiré.",
    "The shift was not removed.": "Le quart n'a pas été retiré.",
    "Loading notes…": "Chargement des notes…",
    "Notes could not be loaded.": "Les notes n'ont pas pu être chargées.",
    "No notes yet.": "Aucune note.",
    "Remove your note": "Retirer votre note",
    "Write a note first.": "Écrivez d'abord une note.",
    "Note saved.": "Note enregistrée.",
    "The note was not saved.": "La note n'a pas été enregistrée.",
    "Remove this note?": "Retirer cette note?",
    "Note removed.": "Note retirée.",
    "The note was not removed.": "La note n'a pas été retirée.",
    "Some information could not be updated. It may be out of date.": "Certains renseignements n'ont pas pu être mis à jour. Ils peuvent être dépassés.",
    "Updated at {time}.": "Mis à jour à {time}.",
    "Start": "Début", "End": "Fin",

    // ----- share.js -----
    "Allergies and intolerances": "Allergies et intolérances",
    "allergy": "allergie", "intolerance": "intolérance",
    "{name} (dose: {dose})": "{name} (dose : {dose})",
    "reaction: {list}": "réaction : {list}",
    "Systolic blood pressure": "Tension systolique",
    "Diastolic blood pressure": "Tension diastolique",
    "{label}: {value}": "{label} : {value}",
    "You are sharing a summary. It shows the record as it was when you made the link.": "Vous partagez un résumé. Il montre le dossier tel qu'il était quand vous avez créé le lien.",
    "Loading your summary…": "Chargement de votre résumé…",
    "{part} could not be loaded, so no summary was made. It would look complete when it is not. Please try again later.": "{part} : chargement impossible, donc aucun résumé n'a été créé. Il semblerait complet sans l'être. Réessayez plus tard.",
    "Check the list below, then create your link.": "Vérifiez la liste ci-dessous, puis créez votre lien.",
    "Your current link stops working when you create a new one.": "Votre lien actuel cessera de fonctionner quand vous en créerez un nouveau.",
    "contact details": "coordonnées", "address": "adresse",
    "Always included: {list}.": "Toujours inclus : {list}.",
    "None in this record": "Aucun élément dans ce dossier",
    "None in this record. This does not confirm that there are none.": "Aucun élément dans ce dossier. Cela ne confirme pas qu'il n'y en a pas.",
    "Not shared. The person sharing this summary chose to leave this section out.": "Non partagé. La personne qui partage ce résumé a choisi d'exclure cette section.",
    "Patient Health Summary": "Résumé de santé du patient",
    "Choose at least one section to share.": "Choisissez au moins une section à partager.",
    "Encrypting your summary…": "Chiffrement de votre résumé…",
    "Uploading the encrypted copy…": "Envoi de la copie chiffrée…",
    "Your link is ready.": "Votre lien est prêt.",
    "The link was not created. Check your connection and try again.": "Le lien n'a pas été créé. Vérifiez votre connexion et réessayez.",
    "Turning the link off…": "Désactivation du lien…",
    "Sharing stopped. The link and QR code no longer work.": "Partage arrêté. Le lien et le code QR ne fonctionnent plus.",
    "The link could not be turned off, so it still works. Try again.": "Le lien n'a pas pu être désactivé : il fonctionne encore. Réessayez."
  };

  // A saved choice wins. Otherwise the first language of the browser that
  // GivenAt has, which is the same rule the clinic's viewer uses.
  function pickLanguage() {
    var saved = null;
    try { saved = localStorage.getItem("givenat-language"); } catch (error) {}
    if (saved === "fr" || saved === "en") return saved;
    var wanted = (navigator.languages || [navigator.language || "en"]).map(function (code) {
      return String(code).toLowerCase().split("-")[0];
    }).filter(function (code) { return code === "fr" || code === "en"; });
    return wanted[0] || "en";
  }

  var language = pickLanguage();
  var french = language === "fr";
  var missing = [];   // for tests: English text that has no French yet

  function T(text, values) {
    var out = text;
    if (french) {
      if (Object.prototype.hasOwnProperty.call(FR, text)) out = FR[text];
      else if (missing.indexOf(text) < 0) missing.push(text);
    }
    return out.replace(/\{(\w+)\}/g, function (whole, name) {
      return values && name in values ? values[name] : whole;
    });
  }

  // Translates the text already in the page. Spaces around it are kept.
  function translatePage() {
    document.documentElement.lang = language;
    if (french) {
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        if (/^(SCRIPT|STYLE)$/.test(node.parentNode.nodeName) || node.parentNode.closest("[lang]:not(html)")) continue;
        var text = node.nodeValue.replace(/\s+/g, " ").trim();
        if (!/[A-Za-z]/.test(text)) continue;
        node.nodeValue = (/^\s/.test(node.nodeValue) ? " " : "") + T(text) + (/\s$/.test(node.nodeValue) ? " " : "");
      }
      document.querySelectorAll("[aria-label]").forEach(function (element) {
        if (element.getAttribute("aria-label") !== "GivenAt") {
          element.setAttribute("aria-label", T(element.getAttribute("aria-label")));
        }
      });
    }
    var button = document.getElementById("language");
    if (!button) return;
    button.textContent = french ? "English" : "Français";
    button.lang = french ? "en" : "fr";
    button.addEventListener("click", function () {
      try { localStorage.setItem("givenat-language", french ? "en" : "fr"); } catch (error) {}
      location.reload();
    });
  }

  return {
    T: T, french: french, missing: missing, translatePage: translatePage,
    // undefined means the browser's own regional format.
    locale: french ? "fr-CA" : undefined
  };
})();
var T = I18n.T;
I18n.translatePage();
