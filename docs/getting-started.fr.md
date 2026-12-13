# Premiers pas avec Relance

Ce guide vous accompagne jusqu'à vos premiers e-mails de suivi. Comptez environ quinze minutes. Vous n'avez rien à installer.

*English version: [Getting started](getting-started.md)*

## Avant de commencer

- Un ordinateur avec un navigateur web récent : Chrome, Edge, Firefox ou Safari.
- Vos contacts dans un tableur (Excel, Numbers ou Google Sheets), si vous en avez un. Un export LinkedIn, Google Contacts ou Outlook, ou des fiches de contact (.vcf) de votre téléphone, conviennent aussi. Vous pouvez aussi ajouter les contacts un par un.
- Facultatif : une IA pour rédiger les brouillons. Le chat IA que vous utilisez déjà (Claude, ChatGPT ou un autre) convient, gratuitement. Pour des brouillons en un clic, ajoutez une clé API Anthropic : le guide [Obtenir une clé API](api-key.fr.md) explique comment faire. Vous pouvez commencer sans l'un ni l'autre.

## Partie 1 : Ouvrir Relance

1. Ouvrez votre navigateur web.
2. Allez sur **https://felariop-jpg.github.io/relance/**. La première fois, une courte page explique ce que fait Relance.
3. Cliquez sur **Ouvrir Relance**.
4. Ajoutez la page à vos favoris, pour la retrouver facilement.

   Ouvrez toujours Relance dans le même navigateur, sur le même ordinateur. Vos contacts sont enregistrés dans ce navigateur, pas en ligne.

5. Si l'écran est en anglais, cliquez sur **Français** sur l'écran d'accueil.

   ![Écran d'accueil](screenshots/fr-welcome.jpg)

## Partie 2 : Choisir comment commencer

En haut de l'écran d'accueil, Relance demande **À quoi vont servir vos relances ?** Choisissez le plus proche : **Clients et prospects**, **Réseau professionnel**, **Recherche d’emploi**, **Travail en indépendant** ou **Une association**. Ce choix nomme vos trois groupes de contacts (pour le réseau : proches, contacts et nouvelles relations) et ajoute les modèles adaptés. Vous pourrez le changer plus tard, ou renommer les groupes avec vos propres mots, dans **Réglages → À quoi sert Relance**.

En dessous, trois choix.

- **Pour essayer Relance d'abord :** cliquez sur **Me montrer avec des contacts d'exemple**. Relance ajoute douze personnes fictives, rédige trois brouillons d'exemple pour elles et ouvre la **Relecture**, pour que vous voyiez à quoi ressemble un brouillon. Quand vous êtes prêt à passer à vos propres contacts, cliquez sur **Effacer les contacts d’exemple** en haut à droite (sur un téléphone ou un petit écran, juste sous les onglets). Ce bouton retire les personnes fictives et leurs brouillons, garde tout ce qui est à vous, et reste affiché tant que des contacts d'exemple sont dans Relance.
- **Pour importer votre tableur :** cliquez sur **Utiliser mes propres contacts**, puis suivez les étapes de « Importer un tableur » ci-dessous.
- **Pour commencer avec une liste vide :** cliquez sur **Commencer avec une liste vide**, puis ajoutez les contacts un par un avec **Ajouter un contact**.

Pas besoin de clé API. Sans clé, Relance rédige des brouillons personnels avec le chat IA que vous utilisez déjà (voir « Écrire avec votre propre chat IA » dans la partie 5), et ses brouillons d'exemple montrent comment tout fonctionne. Avec une clé, enregistrée dans les **Réglages**, chaque série se fait en un clic : le guide [Obtenir une clé API](api-key.fr.md) explique comment.

### Se repérer

- Les onglets en haut sont **Vue d'ensemble**, **Contacts**, **Modèles**, **À relancer**, **Relecture** et **Réglages**. **Modèles** regroupe chaque type d'e-mail, quand il est à envoyer et à qui il s'adresse. Dès que vous avez des contacts, Relance s'ouvre sur la **Vue d'ensemble** : ce qu'il reste à configurer, combien de personnes sont à relancer ce mois-ci, quels brouillons attendent, et des boutons pour ce que vous faites le plus souvent.
- À côté du choix de langue, une petite étiquette indique **Brouillons d'exemple** (pas encore de clé API) ou **IA connectée** (une clé est enregistrée). Cliquez dessus pour ouvrir le réglage de la clé.
- Le bouton soleil ou lune passe de l'apparence sombre à l'apparence claire. Il ne change rien d'autre.
- Le bouton **?** en haut à droite ouvre le menu d'aide : **Visite guidée** lance la visite, et des liens mènent au guide et à la page sur la confidentialité.

## Partie 3 : Ajouter vos contacts

### Importer un tableur

1. Ouvrez votre tableur dans Excel, Numbers ou Google Sheets.
2. Enregistrez une copie au format CSV :
   - Dans Excel : **Fichier → Enregistrer sous**, puis choisissez **CSV UTF-8**.
   - Dans Numbers : **Fichier → Exporter vers → CSV**.
   - Dans Google Sheets : **Fichier → Télécharger → Valeurs séparées par des virgules (.csv)**.
   Vos contacts sont dans LinkedIn, Google Contacts ou Outlook ? Utilisez plutôt leur propre export : LinkedIn l'appelle **Obtenir une copie de vos données** (choisissez **Relations**), et Google Contacts et Outlook ont un bouton **Exporter**. Relance reconnaît ces fichiers tels quels, ainsi que les fiches de contact (.vcf) d'un téléphone ou d'un Mac.
3. De retour dans Relance, cliquez sur **Utiliser mes propres contacts** sur l’écran d’accueil, ou sur **Importer un tableur** dans la page **Contacts**.
4. Cliquez sur **Choisir un fichier** et sélectionnez le fichier CSV que vous venez d'enregistrer.
5. Si Relance reconnaît toutes les colonnes (par exemple un fichier exporté depuis Relance), il indique combien de contacts sont prêts et passe directement à l'étape 6. Cliquez sur **Ajuster les colonnes** si vous voulez quand même les vérifier.

   Sinon, Relance affiche chaque colonne de votre fichier avec quelques exemples. Vérifiez le choix **Mettre dans** de chaque colonne.
   - Relance propose un choix quand il reconnaît le nom d'une colonne. Vérifiez-les quand même.
   - Si une colonne contient les noms complets (« Anne Martin »), choisissez **Nom complet (séparé en prénom et nom)**.
   - Pour les colonnes inutiles, choisissez **Ne pas importer**.
   - Chaque contact doit avoir au moins un prénom.
   - Si certaines colonnes n'ont pas été reconnues et que vous avez une clé API, vous pouvez cliquer sur **Associer avec l'IA** pour les faire remplir. Cela coûte moins d'un centime. Seuls les noms des colonnes et le genre de valeurs de chaque colonne sont envoyés, jamais les informations de vos contacts : ouvrez **Ce qui sera envoyé à l'IA** pour voir exactement quoi. Les colonnes remplies ainsi sont marquées **Proposé par l'IA**. Vérifiez-les comme les autres. Si vous préférez, cliquez sur **Je m'en occupe**.
6. Cliquez sur **Importer**. Relance indique combien de contacts ont été ajoutés, et si certains ont été ignorés (par exemple, la même adresse e-mail deux fois).

### Importer à nouveau la même liste

Si votre propre liste de contacts donne un numéro ou un code à chaque personne, mettez cette colonne dans **Identifiant du contact**. Quand vous importerez plus tard une version plus récente de la liste, Relance mettra à jour les contacts qu'il connaît déjà au lieu de les ignorer. Une cellule vide n'efface jamais ce que Relance contient déjà (vos notes sont conservées), et la date de dernier contact la plus récente est gardée. Les contacts importés avant que vous utilisiez un identifiant sont reconnus par leur adresse e-mail la première fois.

Pour récupérer vos contacts, cliquez sur **Exporter les contacts (CSV)** dans la page Contacts. Le fichier s'ouvre dans n'importe quel tableur, et Relance reconnaît toutes ses colonnes si vous l'importez à nouveau.

## Partie 4 : Vérifier vos contacts

1. Cliquez sur **Contacts** en haut de la page.

   ![La liste des contacts](screenshots/fr-contacts.jpg)

2. Regardez la colonne **Notes**. Une étiquette jaune **Aucune note** signifie que l'IA n'aura rien de personnel à dire sur cette personne.
3. Cliquez sur le prénom d'un contact pour l'ouvrir.
4. Dans **Notes**, écrivez ce que vous voudriez vous rappeler avant de lui écrire : ce dont vous avez parlé, ce qu'elle vit en ce moment, ce qu'elle a mentionné. C'est ce qui rend chaque e-mail personnel.
5. Pour les personnes à relancer un jour (une question restée sans réponse, une proposition en attente), renseignez **Resté en suspens**, par exemple « en attente de leur décision budgétaire » ou « doivent revenir vers nous au printemps ». C'est autour de cela que l'e-mail « Reprendre contact » est construit. S'il est vide, Relance laisse un passage entre [CROCHETS] à compléter vous-même plutôt que d'inventer.
6. Si quelqu'un a demandé une pause, ou ne doit plus recevoir ces e-mails, utilisez **Mettre en pause ou arrêter** : **Ne pas proposer avant le** l'écarte de **À relancer** jusqu'à cette date, et **Ne plus écrire** l'écarte définitivement. Une étiquette à côté de son nom l'indique.
7. Cliquez sur **Enregistrer**.

   La colonne **Langue** indique la langue de chaque personne : anglais, français, allemand, espagnol, italien, portugais ou néerlandais. « (auto) » signifie que Relance l'a choisie d'après le pays. Pour la changer, choisissez une autre langue dans cette colonne. Pour donner la même langue à tout un pays, ajoutez une règle dans **Réglages → Langue des e-mails**.

## Partie 5 : Voir qui relancer

1. Cliquez sur **À relancer** en haut de la page.
2. Lisez la liste. Relance affiche les personnes concernées ce mois-ci par chaque modèle. Tout le monde est coché au départ. Si personne n'est concerné, la page l'indique et montre ce qui arrive dans les prochains mois.
3. Décochez les personnes à qui vous ne voulez pas écrire cette fois-ci.

   Pour écrire à quelqu'un d'autre, quel que soit le calendrier, utilisez **Écrire à quelqu'un d'autre** : cliquez sur **Choisir les contacts vous-même**, cochez les personnes voulues et choisissez n'importe quel modèle. À droite (en dessous sur un téléphone), **À venir** montre une carte par modèle pour les mois suivants, avec le nombre de personnes concernées et un bouton **Écrire ces e-mails** si vous voulez les écrire en avance. **Ajouter ces dates à mon agenda**, sous À venir, télécharge un fichier avec un rappel le premier jour de chaque mois où une série est prévue. Ouvrez-le pour ajouter les dates à Outlook, Google ou Apple Agenda.

4. Cliquez sur **Rédiger les brouillons**.
5. Choisissez comment écrire les e-mails :
   - **Écrire des e-mails personnels avec l'IA** : utilise vos notes et votre clé API. La fenêtre indique le coût approximatif.
   - **Les écrire dans mon propre chat IA (gratuit)** : utilise vos notes et le chat IA que vous utilisez déjà. Pas besoin de clé API. Voir ci-dessous.
   - **Utiliser le texte du modèle tel quel** : remplit seulement les noms et votre signature. Sans IA, sans frais.
6. Cliquez sur **Écrire … e-mails**. Relance ouvre la page **Relecture** et rédige les brouillons l'un après l'autre.

### Écrire avec votre propre chat IA

1. Après avoir choisi **Les écrire dans mon propre chat IA (gratuit)**, cliquez sur **Écrire … e-mails**. Une fenêtre s'ouvre.
2. Cliquez sur **Copier le texte**, puis sur **Ouvrir Claude** ou **Ouvrir ChatGPT**, ou ouvrez le chat IA que vous utilisez.
3. Collez le texte dans une nouvelle conversation et envoyez-le.
4. Quand le chat a répondu, copiez toute sa réponse, même s'il y a du texte autour des brouillons. Collez-la sous **2. Collez sa réponse ici** et cliquez sur **Ajouter ces brouillons**.
5. Relance vérifie chaque brouillon avant de l'envoyer en Relecture. Si certaines réponses sont inutilisables (manquantes, ou dans la mauvaise langue), le texte de l'étape 1 ne concerne plus que ces personnes : copiez-le dans une nouvelle conversation et collez à nouveau la réponse, ou cliquez sur **Passer ces personnes**.
6. Au-delà de dix personnes, le travail se fait en plusieurs parties (« Partie 1 sur 3 »). Faites chaque partie de la même façon, puis cliquez sur **Ouvrir la Relecture**.

Le texte contient seulement ce que Relance enverrait à sa propre IA : ni noms de famille, ni adresses e-mail, ni numéros de téléphone. Les conditions de votre application de chat s'appliquent à ce que vous y collez. Si vous ne voulez pas que cela serve à entraîner son IA, vérifiez ce réglage dans l'application.

## Partie 6 : Relire les brouillons

1. Lisez le premier brouillon.

   ![Un brouillon à relire](screenshots/fr-review.jpg)

2. Regardez la ligne au-dessus de l'objet, à côté du signe ⓘ. Elle indique quel détail de vos notes l'e-mail utilise. Une ligne **jaune** signifie que l'e-mail n'a pas pu être personnalisé, en général parce que le contact n'a pas de notes.
3. Cliquez dans l'objet ou le texte pour modifier ce que vous voulez. Vos modifications sont enregistrées au fur et à mesure.
4. Pour obtenir une autre version, cliquez sur **Réécrire**. Pour l'orienter, cliquez sur **Réécrire avec une consigne** et tapez par exemple « plus court » ou « mentionner l'atelier ».
5. Quand l'e-mail vous convient, cliquez sur **Valider**. Si vous ne voulez pas l'envoyer, cliquez sur **Écarter**.
6. Recommencez pour chaque brouillon.

   Pour vérifier ce que l'IA a reçu, ouvrez **Ce qui a été envoyé à l'IA** en bas d'un brouillon.

## Partie 7 : Envoyer vos e-mails

Deux façons de faire : ouvrir chaque e-mail dans votre messagerie, ou les exporter tous en fichiers.

### Un par un : ouvrir dans votre messagerie

1. Sur un brouillon validé, cliquez sur **Ouvrir dans ma messagerie**.
2. Choisissez **Mon logiciel de messagerie (Outlook, Mail…)**, **Gmail**, **Outlook.com** ou **Outlook (compte professionnel ou scolaire)**. Un nouveau message s'ouvre avec l'adresse, l'objet et le texte déjà remplis.
3. Relisez une dernière fois et cliquez sur **Envoyer** dans votre messagerie. Relance n'envoie jamais rien lui-même.
4. De retour dans Relance, indiquez-le comme envoyé, comme à l'étape 10 ci-dessous.

### Tous d'un coup : exporter les e-mails en fichiers

1. Cliquez sur **Exporter les brouillons validés** en bas de la page Relecture.
2. Laissez **Fichiers e-mail pour Outlook** sélectionné. (**Fichiers texte** sert de solution de repli si les fichiers e-mail ne s'ouvrent pas correctement.)
3. Laissez **Indiquer ces contacts comme contactés aujourd'hui** décoché. Vous indiquerez à Relance le jour réel de l'envoi à l'étape 10.
4. Cliquez sur **Télécharger**. Votre navigateur enregistre un fichier .zip, en général dans le dossier **Téléchargements**.
5. Ouvrez votre dossier **Téléchargements**.
6. Ouvrez le fichier .zip :
   - **Sous Windows :** faites un clic droit dessus et choisissez **Extraire tout…**, puis **Extraire**. (Ouvrir les e-mails depuis la fenêtre du .zip peut les rendre non modifiables.)
   - **Sur Mac :** double-cliquez dessus.
7. Double-cliquez sur le premier fichier e-mail.

   > TODO (capture d'écran) : un brouillon exporté ouvert dans Outlook, prêt à être envoyé.

   - **Outlook pour Windows** l'ouvre comme un nouveau message, prêt à être envoyé.
   - **Apple Mail** l'ouvre comme un message reçu. Choisissez **Message → Renvoyer** pour en faire un nouvel e-mail.
   - **Thunderbird** : choisissez **Message → Modifier en tant que nouveau message**.
   - Dans les autres messageries, copiez le texte dans un nouvel e-mail.
   - Si les fichiers ne s'ouvrent pas correctement dans votre messagerie, exportez à nouveau en choisissant **Fichiers texte** : un fichier texte par e-mail, prêt à copier-coller.

8. Relisez une dernière fois, puis cliquez sur **Envoyer**.
9. Recommencez pour chaque fichier e-mail.
10. De retour dans Relance, cliquez sur **Relecture**, puis sur **Exportés, pas envoyés**. Vous y voyez les e-mails exportés qui ne sont pas encore indiqués comme envoyés. Vérifiez la date **Envoyé le** (elle commence à aujourd'hui ; changez-la si vous les avez envoyés un autre jour), puis cliquez sur **Indiquer les … comme envoyés**, ou sur **Indiquer comme envoyé** pour un seul e-mail. Relance met à jour **Dernier contact** pour ces personnes, et sait ainsi quand les relancer. En cas d'erreur, cliquez sur **Annuler** dans le message qui s'affiche. Les e-mails envoyés passent dans **Envoyés**, sous **Plus** dans Relecture.

   Tant qu'un e-mail n'est pas indiqué comme envoyé, **À relancer** affiche la personne comme **Exporté, en attente d'envoi**, pour que personne ne reçoive un deuxième e-mail par erreur.

## Partie 8 : Faire une sauvegarde

Vos contacts n'existent que dans ce navigateur. Si les données du navigateur sont effacées, ils disparaissent.

1. Cliquez sur **Réglages**.
2. Descendez jusqu'à **Sauvegarde**.
3. Cliquez sur **Télécharger une sauvegarde**. Gardez le fichier en lieu sûr, par exemple dans vos documents ou votre stockage en ligne.
4. Recommencez de temps en temps. Relance vous le rappelle quand vous avez plus de 50 contacts et aucune sauvegarde récente.

## Pour aller plus loin

- [Obtenir une clé API](api-key.fr.md) : pour des brouillons rédigés par l'IA.
- [Modifier les modèles](templates.fr.md) : pour changer la formulation.
- [Confidentialité](../PRIVACY.fr.md) : ce qui est envoyé, et où, en termes simples.
