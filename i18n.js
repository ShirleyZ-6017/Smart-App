// French and English text for GivenAt.
//
// The English text in the pages and scripts is also the key, so English needs no
// list. T("Taken {when}", { when: ... }) returns the French text if French is on.
// Text from the medical record, such as medication names and doses, is never
// translated: a wrong translation could be dangerous.
//
// The French is for France and uses terms from ameli.fr (Assurance Maladie), such
// as "prise", "posologie", "aidant", "maladies", "antécédents", and "synthèse".
var I18n = (function () {
  var FR = {
    // ----- Pages -----
    "Medications, notes, and schedules, shared.": "Médicaments, notes et planning, en partage.",
    "Welcome": "Bienvenue",
    "For people who take several medications, and the family and caregivers who help them. Keep track of doses together, and share a health summary at a visit instead of filling in the same form again. Everyone should sign in to the same patient.": "Pour les personnes qui prennent plusieurs médicaments, leurs proches et leurs aidants. Suivez les prises ensemble et partagez une synthèse de santé lors d'un rendez-vous au lieu de remplir encore le même formulaire. Tout le monde doit se connecter au dossier du même patient.",
    "Sign in": "Se connecter",
    "Health check": "Vérification du site",
    "Loading the patient record…": "Chargement du dossier…",
    "Who are you?": "Qui êtes-vous\u00a0?",
    "Choose who you are to open the record. It is shown on everything you add.": "Indiquez qui vous êtes pour ouvrir le dossier. Votre choix s'affiche sur tout ce que vous ajoutez.",
    "I'm the patient": "Je suis le patient / la patiente",
    "I'm a caregiver": "Je suis aidant(e)",
    "Enter your name": "Entrez votre nom",
    "This is a public demo, so use a made-up name.": "Ceci est une démo publique\u00a0: utilisez un nom inventé.",
    "Continue": "Continuer",
    "Patient record": "Dossier du patient",
    "Demo only.": "Démo seulement.",
    "What you enter is saved on a public test server that anyone can read. Entries are deleted after 1 to 2 days, and reminder times after 7 days. Do not enter real names or health details.": "Ce que vous saisissez est enregistré sur un serveur de test public que tout le monde peut lire. Les saisies sont supprimées après 1 à 2 jours, et les heures de rappel après 7 jours. Ne saisissez pas de vrais noms ni de vraies informations de santé.",
    "You are": "Vous êtes",
    "Switch person": "Changer de personne",
    "You can only remove or change what you added.": "Vous pouvez seulement retirer ou modifier ce que vous avez ajouté.",
    "Refresh": "Actualiser",
    "Dismiss": "Fermer",
    "Going to a visit?": "Vous avez un rendez-vous\u00a0?",
    "Share my health summary": "Partager ma synthèse de santé",
    "Sections": "Rubriques",
    "Medications": "Médicaments",
    "Patient": "Patient",
    "Schedule": "Planning",
    "Notes": "Notes",
    "Patient information": "Informations du patient",
    "Name": "Nom",
    "Gender": "Sexe",
    "Date of birth": "Date de naissance",
    "Age": "Âge",
    "Not recorded": "Non indiqué",
    "Health conditions": "Maladies",
    "Loading conditions…": "Chargement des maladies…",
    "Past conditions": "Antécédents",
    "Recent results": "Résultats récents",
    "Recent observation results": "Résultats récents",
    "The sandbox patient has no matching observations.": "Aucun résultat correspondant pour ce patient.",
    "Height": "Taille",
    "Blood pressure": "Tension artérielle",
    "HDL": "Cholestérol HDL",
    "LDL": "Cholestérol LDL",
    "Share health summary": "Partager la synthèse de santé",
    "Going to a visit? Share your current medications, allergies and intolerances, health conditions, and recent results instead of writing them on a form again. The clinic scans a QR code to open them.": "Vous avez un rendez-vous\u00a0? Partagez vos médicaments, vos allergies et intolérances, vos maladies et vos résultats récents au lieu de les réécrire sur un formulaire. Le professionnel de santé scanne un QR code pour les ouvrir.",
    "Review what to share": "Vérifier ce qui sera partagé",
    "Check your summary": "Vérifiez votre synthèse",
    "This comes from the medical record. If something is wrong or missing, tell the clinic. Untick anything you do not want to share.": "Ces informations viennent du dossier médical. Si quelque chose est faux ou manque, signalez-le au professionnel de santé. Décochez ce que vous ne voulez pas partager.",
    "Notes, shifts, reminder times, and recorded doses are never shared.": "Les notes, les créneaux, les heures de rappel et les prises enregistrées ne sont jamais partagés.",
    "Create link and QR code": "Créer le lien et le QR code",
    "Show this to the clinic": "Montrez ceci au professionnel de santé",
    "Passcode:": "Code d'accès\u00a0:",
    "They need it to open the summary. Tell them only when you want them to.": "Il est nécessaire pour ouvrir la synthèse. Donnez-le seulement quand vous le souhaitez.",
    "QR code for the health summary": "QR code de la synthèse de santé",
    "Works until": "Fonctionne jusqu'au",
    "(3 days), or until you stop sharing. It stays on if you close this page. Come back here on this device to show it again or stop it.": "(3 jours), ou jusqu'à ce que vous arrêtiez le partage. Il reste actif si vous fermez cette page. Revenez ici sur cet appareil pour l'afficher de nouveau ou l'arrêter.",
    "See what the clinic sees": "Voir ce que voit le professionnel de santé",
    "Stop sharing": "Arrêter le partage",
    "Link": "Lien",
    "Today's doses": "Prises du jour",
    "Reminders": "Rappels",
    "While this page is open, due doses can appear at the top of the page.": "Quand cette page est ouverte, les prises à faire peuvent s'afficher en haut de la page.",
    "Turn on reminders": "Activer les rappels",
    "Turn off reminders": "Désactiver les rappels",
    "Add to your calendar": "Ajouter à votre agenda",
    "Calendar reminders also work when this page is closed. They do not name the medication or dose.": "Les rappels de l'agenda fonctionnent aussi quand cette page est fermée. Ils n'indiquent ni le médicament ni la dose.",
    "Google Calendar": "Google Agenda",
    "Download calendar file": "Télécharger le fichier d'agenda",
    "Choose each one, then press": "Choisissez chaque rappel, puis appuyez sur",
    "Save": "Enregistrer",
    "in Google Calendar. Google uses your usual notification time, which may be before the dose is due.": "dans Google Agenda. Google utilise votre délai de notification habituel, qui peut être avant l'heure de la prise.",
    "Adding one twice creates a duplicate. To stop or change a reminder, edit or delete it in Google Calendar.": "Ajouter un rappel deux fois crée un doublon. Pour arrêter ou changer un rappel, modifiez-le ou supprimez-le dans Google Agenda.",
    "Current medications": "Médicaments actuels",
    "Recently recorded doses": "Prises enregistrées récemment",
    "Who is caring for the patient": "Qui s'occupe du patient",
    "Sign up for a shift": "S'inscrire sur un créneau",
    "Caregiver name": "Nom de l'aidant(e)",
    "Date": "Date",
    "For an overnight shift, enter the end time on the next morning.": "Pour un créneau de nuit, entrez l'heure de fin du lendemain matin.",
    "Note (optional)": "Note (facultatif)",
    "Add shift": "Ajouter le créneau",
    "Caregiver notes": "Notes des aidants",
    "New note": "Nouvelle note",
    "Save note": "Enregistrer la note",
    "Finished?": "Terminé\u00a0?",
    "Signing out keeps everyone's entries. Come back on this device and choose who you are to change yours.": "La déconnexion conserve les saisies de tout le monde. Revenez sur cet appareil et indiquez qui vous êtes pour modifier les vôtres.",
    "Sign out": "Se déconnecter",
    "Reset demo": "Réinitialiser la démo",
    "Why was it skipped?": "Pourquoi le médicament n'a-t-il pas été pris\u00a0?",
    "Refused": "Refus",
    "Asleep": "Endormi(e)",
    "Unwell": "Ne se sent pas bien",
    "Not available": "Médicament non disponible",
    "Other": "Autre",
    "Reason": "Motif",
    "Skip this dose": "Enregistrer comme non prise",
    "Cancel": "Annuler",
    "When was it given?": "Quand a-t-il été donné\u00a0?",
    "Now": "Maintenant",
    "Given earlier": "Donné plus tôt",
    "Exact time": "Heure exacte",
    "Choose a patient": "Choisissez un patient",
    "These made-up patients from the SMART sandbox work well for a demo. After you choose one, the sandbox asks you to sign in as that patient. Select": "Ces patients fictifs du serveur de test SMART conviennent bien à une démo. Après votre choix, le serveur de test, en anglais, vous demande de vous connecter comme ce patient. Choisissez",
    "Login": "Login",
    "there; the password is already filled in.": "sur cette page\u00a0; le mot de passe est déjà rempli.",
    "Use the sandbox's own list": "Utiliser la liste du serveur de test",
    "Back to GivenAt": "Retour à GivenAt",
    "You are leaving this page for the SMART sandbox.": "Vous quittez cette page pour le serveur de test SMART.",
    "Starting sign-in…": "Connexion en cours…",
    "Could not start sign-in": "Impossible de commencer la connexion",

    // ----- Messages in index.html -----
    "We could not sign in or load the patient record. Please try signing in again.": "Impossible de se connecter ou de charger le dossier. Veuillez vous connecter de nouveau.",
    "Patient information loaded, but recent results could not be retrieved. Please try again later.": "Les informations du patient sont chargées, mais pas les résultats récents. Réessayez plus tard.",
    "Signing out…": "Déconnexion…",
    "Reset the demo? This clears EVERY caregiver's entries for this patient: all doses, reminder times, shifts, and notes, not just yours. It also turns off summary links made on this device and removes all names from the \"Who are you?\" list on this device. It cannot be undone.": "Réinitialiser la démo\u00a0? Cela efface les saisies de TOUS les aidants pour ce patient\u00a0: les prises, les heures de rappel, les créneaux et les notes, pas seulement les vôtres. Cela désactive aussi les liens de synthèse créés sur cet appareil et retire tous les noms de la liste «\u00a0Qui êtes-vous\u00a0?\u00a0» de cet appareil. C'est irréversible.",
    "Deleting every caregiver's entries…": "Suppression de toutes les saisies…",
    "Something could not be deleted or turned off, so you are still signed in. Check your connection and try Reset demo again, or sign out without deleting.": "Un élément n'a pas pu être supprimé ou désactivé\u00a0: vous êtes toujours connecté(e). Vérifiez votre connexion et réessayez, ou déconnectez-vous sans supprimer.",
    "Unnamed condition": "Maladie sans nom",
    "Status not recorded": "Statut non indiqué",
    "Showing the first 200 condition records.": "Les 200 premières maladies sont affichées.",
    "No current conditions are recorded.": "Aucune maladie actuelle n'est indiquée.",
    "Health conditions could not be loaded. Please try again later.": "Les maladies n'ont pas pu être chargées. Réessayez plus tard.",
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
    "the patient": "le patient / la patiente",
    "Remove": "Retirer",
    "Remove {name} from this device? Anything they added stays, but they will no longer be able to remove it.": "Retirer {name} de cet appareil\u00a0? Ses saisies restent, mais cette personne ne pourra plus les retirer.",
    "Remove {name} from this device": "Retirer {name} de cet appareil",
    "Someone else? Enter your name": "Une autre personne\u00a0? Entrez votre nom",
    "Enter your name to continue.": "Entrez votre nom pour continuer.",
    "hour": "heure", "minutes": "minutes", "AM or PM": "AM ou PM", "Hour": "Heure",
    "The server did not allow it. Sign out, sign in again, and retry.": "Le serveur a refusé. Déconnectez-vous, reconnectez-vous, puis réessayez.",
    "Check your connection and try again.": "Vérifiez votre connexion et réessayez.",
    "There are more dose records than the app can check.": "Il y a plus de prises enregistrées que l'application ne peut en vérifier.",
    "Unnamed medication": "Médicament sans nom",
    "dose(s)": "dose(s)",
    "As needed": "Si besoin",
    "Once every {period}": "Une fois par {period}",
    "{n} times every {period}": "{n} fois par {period}",
    "day": "jour", "week": "semaine", "month": "mois",
    "{n} hours": "{n} heures", "{n} days": "{n} jours", "{n} weeks": "{n} semaines", "{n} months": "{n} mois",
    "a caregiver": "un aidant",
    "not recorded": "non indiqué",
    "name not recorded": "nom non indiqué",
    "Name not recorded": "Nom non indiqué",
    "This dose of {med} was already recorded as skipped {when} by {who}. Reason: {reason}. Nothing was saved.": "{med}\u00a0: cette prise a déjà été enregistrée comme non prise {when} par {who}. Motif\u00a0: {reason}. Rien n'a été enregistré.",
    "To change it, undo the skip first.": "Pour la modifier, annulez d'abord cet enregistrement.",
    "Only they can undo it. If a dose was given after all, use Record a dose now.": "Seule cette personne peut l'annuler. Si une dose a finalement été donnée, utilisez Enregistrer une prise maintenant.",
    "{med} was already taken {when}, recorded by {who}. Do not give it again.": "{med}\u00a0: déjà pris {when}, enregistré par {who}. Ne le donnez pas une nouvelle fois.",
    "Loading doses…": "Chargement des prises…",
    "Today's doses could not be checked, so this list is hidden. Check with the other caregivers before giving a dose.": "Les prises du jour n'ont pas pu être vérifiées\u00a0: la liste est masquée. Vérifiez auprès des autres aidants avant de donner une dose.",
    "Taken": "Pris", "Skipped": "Non pris", "Overdue": "En retard", "Due now": "À prendre", "Upcoming": "À venir",
    "Yesterday": "Hier",
    "Reason: {reason} · recorded by {who} {when}": "Motif\u00a0: {reason} · enregistré par {who} {when}",
    "Taken {when} · recorded by {who}": "Pris {when} · enregistré par {who}",
    "Dose: {dose}": "Posologie\u00a0: {dose}",
    "Mark as taken": "Marquer comme pris",
    "Skip": "Marquer comme non pris",
    "Undo skip": "Annuler «\u00a0non pris\u00a0»",
    "{action}: {med}, {time}": "{action}\u00a0: {med}, {time}",
    "No doses scheduled today. Set times below to get reminders.": "Aucune prise prévue aujourd'hui. Réglez les heures ci-dessous pour recevoir des rappels.",
    "No current medications are recorded.": "Aucun médicament actuel n'est indiqué.",
    "{n} of {total} taken": "{n} prise(s) faite(s) sur {total}",
    "{n} skipped": "{n} non prise(s)", "{n} overdue": "{n} en retard", "{n} due now": "{n} à prendre",
    "Medications could not be loaded.": "Les médicaments n'ont pas pu être chargés.",
    "How often: {text}": "Fréquence des prises\u00a0: {text}",
    "When to take: {text}": "Heures de prise\u00a0: {text}",
    "{times} (set by {who})": "{times} (réglé par {who})",
    "{times} (from the record)": "{times} (selon le dossier)",
    "Reminders turned off by {who}": "Rappels désactivés par {who}",
    "No exact times set": "Aucune heure exacte réglée",
    "From an active prescription": "Selon une ordonnance active",
    "Change times": "Changer les heures",
    "Set times": "Régler les heures",
    "Change reminder times for {med}": "Changer les heures de rappel pour {med}",
    "Set reminder times for {med}": "Régler les heures de rappel pour {med}",
    "Only {who} can change these times.": "Seul(e) {who} peut changer ces heures.",
    "Record a dose now": "Enregistrer une prise maintenant",
    "Record a dose of {med} taken now": "Enregistrer une prise de {med} maintenant",
    "There are more medications than this page can show.": "Il y a plus de médicaments que cette page ne peut en afficher.",
    "Loading…": "Chargement…",
    "Recorded doses could not be loaded.": "Les prises enregistrées n'ont pas pu être chargées.",
    "No doses recorded in the last 24 hours.": "Aucune prise enregistrée au cours des dernières 24 heures.",
    "Medication": "Médicament",
    "Reason: {reason}": "Motif\u00a0: {reason}",
    "Undo": "Annuler",
    "Undo skipped dose of {med}": "Annuler «\u00a0non pris\u00a0» pour {med}",
    "Undo recorded dose of {med}": "Annuler la prise enregistrée de {med}",
    "Recent doses could not be checked, so it is not known whether this one was already recorded.": "Les prises récentes n'ont pas pu être vérifiées\u00a0: on ne sait pas si celle-ci a déjà été enregistrée.",
    "{med}, {time} dose, recorded as skipped. Reason: {reason}.": "{med}, prise de {time}\u00a0: enregistrée comme non prise. Motif\u00a0: {reason}.",
    "{med} recorded as taken.": "{med}\u00a0: prise enregistrée.",
    "{med} recorded as taken {when}.": "{med}\u00a0: prise enregistrée {when}.",
    "Saving…": "Enregistrement…",
    "The dose was not saved.": "La prise n'a pas été enregistrée.",
    "Skip the {slot} dose of {med}?": "{med}\u00a0: prise de {slot} non faite\u00a0?",
    "Choose a reason.": "Choisissez un motif.",
    "Write the reason.": "Indiquez le motif.",
    "Close": "Fermer",
    "The skip was not saved.": "L'enregistrement n'a pas été fait.",
    "Enter the date and time it was given.": "Entrez la date et l'heure auxquelles il a été donné.",
    "That time did not exist on that day because the clocks changed.": "Cette heure n'a pas existé ce jour-là à cause du changement d'heure.",
    "That time is in the future. Enter when it was really given.": "Cette heure est dans le futur. Entrez l'heure réelle.",
    "That is more than 24 hours ago. Only the last 24 hours can be recorded.": "C'était il y a plus de 24 heures. Seules les dernières 24 heures peuvent être enregistrées.",
    "Record a dose of {med}?": "Enregistrer une prise de {med}\u00a0?",
    "Checking recent doses…": "Vérification des prises récentes…",
    "Reminder times could not be checked, so it is not known whether a scheduled dose is due.": "Les heures de rappel n'ont pas pu être vérifiées\u00a0: on ne sait pas si une prise est prévue maintenant.",
    "Last recorded dose: {when}, recorded by {who}.": "Dernière prise enregistrée\u00a0: {when}, par {who}.",
    "Older doses are not shown here.": "Les prises plus anciennes ne sont pas affichées ici.",
    "The {slot} dose is due now.": "La prise de {slot} est à faire maintenant.",
    "The {slot} dose is overdue.": "La prise de {slot} est en retard.",
    "Count as the {slot} dose": "Compter comme la prise de {slot}",
    "Record as an extra dose": "Enregistrer comme prise supplémentaire",
    "Record this dose": "Enregistrer cette prise",
    "Nothing was saved, because the dose information just changed. Check it and choose again.": "Rien n'a été enregistré, car les informations viennent de changer. Vérifiez-les et choisissez de nouveau.",
    "{time} (yesterday)": "{time} (hier)",
    "The skip was undone.": "L'enregistrement «\u00a0non pris\u00a0» a été annulé.",
    "The recorded dose was removed.": "La prise enregistrée a été retirée.",
    "The skip was not undone.": "L'enregistrement n'a pas été annulé.",
    "The dose was not removed.": "La prise n'a pas été retirée.",
    "Everyone caring for this patient will see these times.": "Toutes les personnes qui s'occupent de ce patient verront ces heures.",
    "Check the label or ask the pharmacist. Any times filled in below are only suggestions.": "Consultez l'ordonnance ou la notice, ou demandez à votre pharmacien. Les heures déjà remplies ci-dessous ne sont que des suggestions.",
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
    "Reminders are on. Due doses appear at the top of this page.": "Les rappels sont activés. Les prises à faire s'affichent en haut de cette page.",
    "Reminders are off on this device.": "Les rappels sont désactivés sur cet appareil.",
    "Medication due: {list}": "Médicament à prendre\u00a0: {list}",
    "{med} at {time}": "{med} à {time}",
    "Medication due": "Médicament à prendre",
    "Medication reminder": "Rappel de médicament",
    "Open GivenAt to see what is due and whether it was already given.": "Ouvrez GivenAt pour voir ce qui est à prendre et si le médicament a déjà été donné.",
    "Medications are still loading. Try again in a moment.": "Les médicaments sont en cours de chargement. Réessayez dans un instant.",
    "Medication times could not be loaded. Press Refresh and try again.": "Les heures n'ont pas pu être chargées. Appuyez sur Actualiser et réessayez.",
    "There are no medication times to add yet. Use Set times on a medication below first.": "Il n'y a pas encore d'heures à ajouter. Utilisez d'abord Régler les heures pour un médicament ci-dessous.",
    "Add {times}: {meds}": "Ajouter {times}\u00a0: {meds}",
    "Calendar file downloaded. Open it to add the reminders. If the times change, delete the old events yourself and download it again.": "Fichier d'agenda téléchargé. Ouvrez-le pour ajouter les rappels. Si les heures changent, supprimez vous-même les anciens événements et téléchargez-le de nouveau.",
    "The schedule could not be loaded.": "Le planning n'a pas pu être chargé.",
    "Loading schedule…": "Chargement du planning…",
    "On duty now: {list}": "Présent(e) maintenant\u00a0: {list}",
    "{name} (until {time})": "{name} (jusqu'à {time})",
    "No one is signed up right now.": "Personne n'est inscrit en ce moment.",
    "No upcoming shifts yet.": "Aucun créneau à venir.",
    "{start} to {end}": "{start} à {end}",
    "Remove shift for {name}, {when}": "Retirer le créneau de {name}, {when}",
    "Fill in the name, date, start and end.": "Remplissez le nom, la date, le début et la fin.",
    "The start and end times must be different.": "Les heures de début et de fin doivent être différentes.",
    "That shift has already ended. Choose a later date or time.": "Ce créneau est déjà terminé. Choisissez une date ou une heure plus tardive.",
    "{name} is signed up for {when}.": "{name}\u00a0: inscription pour {when}.",
    "The shift was not saved.": "Le créneau n'a pas été enregistré.",
    "Remove this shift for {name}?": "Retirer ce créneau de {name}\u00a0?",
    "Shift removed.": "Créneau retiré.",
    "The shift was not removed.": "Le créneau n'a pas été retiré.",
    "Loading notes…": "Chargement des notes…",
    "Notes could not be loaded.": "Les notes n'ont pas pu être chargées.",
    "No notes yet.": "Aucune note.",
    "Remove your note": "Retirer votre note",
    "Write a note first.": "Écrivez d'abord une note.",
    "Note saved.": "Note enregistrée.",
    "The note was not saved.": "La note n'a pas été enregistrée.",
    "Remove this note?": "Retirer cette note\u00a0?",
    "Note removed.": "Note retirée.",
    "The note was not removed.": "La note n'a pas été retirée.",
    "Some information could not be updated. It may be out of date.": "Certaines informations n'ont pas pu être mises à jour. Elles peuvent être dépassées.",
    "Updated at {time}.": "Mis à jour à {time}.",
    "Start": "Début", "End": "Fin",

    // ----- share.js -----
    "Allergies and intolerances": "Allergies et intolérances",
    "allergy": "allergie", "intolerance": "intolérance",
    "{name} (dose: {dose})": "{name} (posologie\u00a0: {dose})",
    "reaction: {list}": "réaction\u00a0: {list}",
    "Systolic blood pressure": "Pression artérielle systolique",
    "Diastolic blood pressure": "Pression artérielle diastolique",
    "{label}: {value}": "{label}\u00a0: {value}",
    "You are sharing a summary. It shows the record as it was when you made the link.": "Vous partagez une synthèse. Elle montre le dossier tel qu'il était quand vous avez créé le lien.",
    "Loading your summary…": "Chargement de votre synthèse…",
    "{part} could not be loaded, so no summary was made. It would look complete when it is not. Please try again later.": "{part}\u00a0: chargement impossible, donc aucune synthèse n'a été créée. Elle semblerait complète sans l'être. Réessayez plus tard.",
    "Check the list below, then create your link.": "Vérifiez la liste ci-dessous, puis créez votre lien.",
    "Your current link stops working when you create a new one.": "Votre lien actuel cessera de fonctionner quand vous en créerez un nouveau.",
    "contact details": "coordonnées", "address": "adresse",
    "Always included: {list}.": "Toujours inclus\u00a0: {list}.",
    "None in this record": "Aucun élément dans ce dossier",
    "None in this record. This does not confirm that there are none.": "Aucun élément dans ce dossier. Cela ne confirme pas qu'il n'y en a pas.",
    "Not shared. The person sharing this summary chose to leave this section out.": "Non partagé. La personne qui partage cette synthèse a choisi d'exclure cette rubrique.",
    "Patient Health Summary": "Synthèse de santé du patient",
    "Choose at least one section to share.": "Choisissez au moins une rubrique à partager.",
    "Encrypting your summary…": "Chiffrement de votre synthèse…",
    "Uploading the encrypted copy…": "Envoi de la copie chiffrée…",
    "Your link is ready.": "Votre lien est prêt.",
    "The link was not created. Check your connection and try again.": "Le lien n'a pas été créé. Vérifiez votre connexion et réessayez.",
    "Turning the link off…": "Désactivation du lien…",
    "Sharing stopped. The link and QR code no longer work.": "Partage arrêté. Le lien et le QR code ne fonctionnent plus.",
    "The link could not be turned off, so it still works. Try again.": "Le lien n'a pas pu être désactivé\u00a0: il fonctionne encore. Réessayez."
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
    locale: french ? "fr-FR" : undefined
  };
})();
var T = I18n.T;
I18n.translatePage();
