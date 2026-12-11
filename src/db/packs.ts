import type { ContactType, Template } from './schema';
import { BUILT_IN_TEMPLATES } from './seed';

/**
 * What Relance is used for. Each use gives the three contact groups their own
 * names and brings its own templates. "business" is the original set and stays
 * the default, so nothing changes for anyone who doesn't choose.
 *
 * The groups keep their stored values (client / prospect / lead): only their
 * names change, so filters, schedules and imports work the same for everyone.
 */
export const USE_CASES = ['business', 'networking', 'jobSearch', 'freelance', 'nonprofit'] as const;
export type UseCase = (typeof USE_CASES)[number];

/** English names of the groups for the AI, which reads them as the contact's relationship to the sender. */
export const GROUP_NAMES_FOR_AI: Record<UseCase, Record<ContactType, string>> = {
  business: { client: 'client', prospect: 'prospect', lead: 'lead' },
  networking: { client: 'close professional contact', prospect: 'professional contact', lead: 'new connection' },
  jobSearch: { client: 'recruiter', prospect: 'contact at a company', lead: 'new connection' },
  freelance: { client: 'client', prospect: 'prospect', lead: 'referral partner (sends work)' },
  nonprofit: { client: 'supporter', prospect: 'volunteer', lead: 'partner organisation' },
};

/** The template families each use brings. Holiday greetings and post-event follow-ups suit most. */
export const PACK_FAMILIES: Record<UseCase, string[]> = {
  business: ['spring-checkin', 'planning', 'holiday', 'reengage', 'post-event'],
  networking: ['net-checkin', 'net-thanks', 'net-reconnect', 'holiday', 'post-event'],
  jobSearch: ['job-checkin', 'job-thanks', 'job-application', 'holiday', 'post-event'],
  freelance: ['spring-checkin', 'planning', 'holiday', 'reengage', 'post-event', 'free-referral', 'free-review'],
  nonprofit: ['np-volunteer', 'np-thanks', 'np-year-end', 'post-event'],
};

type Pair = Omit<Template, 'id' | 'language' | 'name' | 'subject' | 'body' | 'purpose' | 'instructions' | 'isBuiltIn'> & {
  en: Pick<Template, 'name' | 'subject' | 'body' | 'purpose' | 'instructions'>;
  fr: Pick<Template, 'name' | 'subject' | 'body' | 'purpose' | 'instructions'>;
};

const pair = ({ en, fr, ...shared }: Pair): Template[] => [
  { id: `builtin-${shared.family}-en`, language: 'en', ...en, ...shared, isBuiltIn: true },
  { id: `builtin-${shared.family}-fr`, language: 'fr', ...fr, ...shared, isBuiltIn: true },
];

export const PACK_TEMPLATES: Template[] = [
  // ---------------------------------------------------------------- networking
  ...pair({
    family: 'net-checkin',
    scheduleRule: { month: 3, minGapDays: 120 },
    appliesTo: ['client', 'prospect'],
    requiresAnyOf: [],
    en: {
      name: 'Catch-up',
      subject: 'How are things, {{firstName}}?',
      body: `Hello {{firstName}},

It has been a little while, and I wanted to hear how things are going for you.

No agenda on my side. Reply whenever it suits you; I would be glad to catch up.

{{signature}}`,
      purpose: 'Keep a professional relationship warm: ask how the person is doing now, starting from something specific you know about them. It asks for nothing.',
      instructions: `Must achieve: the person feels you remember them and are interested in how they are doing.
Must contain: an opening built from a specific detail in their notes (their work, a project, something they mentioned); one open question about how things are going now; an easy invitation to reply whenever they like.
Must not contain: any request (a job, an introduction, a favour, a meeting); news about the sender unless it is written in the notes; the season as the opening.
Subject: short and about them.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Prendre des nouvelles',
      subject: 'Comment allez-vous, {{firstName}} ?',
      body: `Bonjour {{firstName}},

Cela fait un petit moment, et j'avais envie de savoir comment les choses se passent pour vous.

Rien de particulier de mon côté. Répondez quand cela vous convient ; ce serait un plaisir d'avoir de vos nouvelles.

{{signature}}`,
      purpose: 'Entretenir une relation professionnelle : demander comment va la personne en ce moment, à partir d\'un détail précis que vous connaissez d\'elle. Le message ne demande rien.',
      instructions: `Objectif : que la personne sente que vous vous souvenez d'elle et que ce qu'elle vit vous intéresse.
Doit contenir : une ouverture construite à partir d'un détail précis de ses notes (son travail, un projet, quelque chose qu'elle a mentionné) ; une seule question ouverte sur la façon dont les choses se passent aujourd'hui ; une invitation simple à répondre quand elle le souhaite.
Ne doit pas contenir : aucune demande (emploi, mise en relation, service, rendez-vous) ; des nouvelles de l'expéditeur, sauf si elles sont écrites dans les notes ; la saison comme ouverture.
Objet : court et centré sur la personne.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),
  ...pair({
    family: 'net-thanks',
    scheduleRule: null,
    appliesTo: [],
    requiresAnyOf: [],
    en: {
      name: 'Thank you after a conversation',
      subject: 'Thank you, {{firstName}}',
      body: `Hello {{firstName}},

Thank you for taking the time to talk with me. I really appreciated it, and I came away with a lot to think about.

If I can ever return the favour, please let me know.

{{signature}}`,
      purpose: 'Thank the person for a specific conversation (a coffee, a call, advice they gave), saying what you took from it, and keep the door open.',
      instructions: `Must achieve: the person knows their time was valued and remembers the conversation.
Must contain: a thank-you for the conversation, named as the notes describe it (a call, a coffee, a meeting); one specific thing you took from it, only if the notes say what was discussed; if the notes mention something you promised (a link, a name, a follow-up), say you will send it or use a placeholder for it; an offer to return the favour.
Must not contain: a new request; anything about the conversation that is not in the notes; flattery.
Subject: a simple thank-you.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Merci après un échange',
      subject: 'Merci, {{firstName}}',
      body: `Bonjour {{firstName}},

Merci d'avoir pris le temps d'échanger avec moi. Cela m'a été très précieux, et notre conversation m'a donné beaucoup à réfléchir.

Si je peux un jour vous rendre la pareille, n'hésitez pas à me le dire.

{{signature}}`,
      purpose: 'Remercier la personne pour un échange précis (un café, un appel, un conseil), dire ce que vous en retenez, et garder le contact.',
      instructions: `Objectif : que la personne sache que son temps a compté et se souvienne de l'échange.
Doit contenir : un remerciement pour l'échange, nommé comme dans les notes (un appel, un café, une rencontre) ; une chose précise que vous en retenez, seulement si les notes disent de quoi vous avez parlé ; si les notes mentionnent une promesse (un lien, un nom, un suivi), dire que vous allez l'envoyer ou utiliser un espace réservé ; une proposition de rendre la pareille.
Ne doit pas contenir : une nouvelle demande ; quoi que ce soit sur l'échange qui ne figure pas dans les notes ; de la flatterie.
Objet : un simple merci.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),
  ...pair({
    family: 'net-reconnect',
    scheduleRule: { month: 10, minGapDays: 300 },
    appliesTo: ['client', 'prospect', 'lead'],
    requiresAnyOf: [],
    en: {
      name: 'Reconnect',
      subject: 'It has been a while, {{firstName}}',
      body: `Hello {{firstName}},

It has been a long time since we last spoke, and you came to mind.

How have things been? I would be glad to hear what you are working on these days, whenever you have a moment.

{{signature}}`,
      purpose: 'Reconnect with someone you have not spoken to in a long time: acknowledge the time honestly and ask one easy question.',
      instructions: `Must achieve: restart contact after a long gap, warmly and without awkwardness.
Must contain: an honest acknowledgement that it has been a while (no apology needed); a detail from the notes or from where you met, if written, so they place you; one easy question about what they are doing now.
Must not contain: any request; guesses about what changed for them; a pretence that you spoke recently.
Subject: short and friendly.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Reprendre contact',
      subject: 'Cela fait longtemps, {{firstName}}',
      body: `Bonjour {{firstName}},

Cela fait longtemps que nous n'avons pas échangé, et j'ai pensé à vous.

Comment allez-vous ? Ce serait un plaisir de savoir sur quoi vous travaillez en ce moment, quand vous aurez un instant.

{{signature}}`,
      purpose: 'Reprendre contact avec quelqu\'un à qui vous n\'avez pas parlé depuis longtemps : reconnaître honnêtement le temps passé et poser une question simple.',
      instructions: `Objectif : relancer le contact après une longue pause, avec chaleur et sans gêne.
Doit contenir : une reconnaissance honnête du temps passé (pas besoin d'excuses) ; un détail tiré des notes ou du lieu de rencontre, s'il est écrit, pour qu'elle vous situe ; une question simple sur ce qu'elle fait aujourd'hui.
Ne doit pas contenir : aucune demande ; de suppositions sur ce qui a changé pour elle ; l'idée que vous vous êtes parlé récemment.
Objet : court et amical.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),

  // --------------------------------------------------------------- job search
  ...pair({
    family: 'job-checkin',
    scheduleRule: { month: 1, minGapDays: 90 },
    appliesTo: ['client', 'prospect'],
    requiresAnyOf: [],
    en: {
      name: 'Keep in touch',
      subject: 'A quick hello, {{firstName}}',
      body: `Hello {{firstName}},

I hope the new year has started well for you. I wanted to say hello and keep in touch.

I am still looking for [THE KIND OF ROLE YOU ARE LOOKING FOR]. If anything comes to mind, I would be glad to hear about it, and if not, no problem at all.

{{signature}}`,
      purpose: 'Stay in touch with a recruiter or a contact at a company during a job search: a short, warm note with one line on what the sender is looking for, easy to answer or ignore.',
      instructions: `Must achieve: the person remembers you and knows what you are looking for, without feeling asked for a favour.
Must contain: an opening from a specific detail in their notes (their role, their company, your last conversation); one sentence on what the sender is looking for, only as written in the notes, otherwise a placeholder such as [THE KIND OF ROLE YOU ARE LOOKING FOR]; a light line that a reply is welcome but not expected.
Must not contain: a direct request for a job or a referral; an attached CV; anything about the sender's experience that is not written.
Subject: short and personal.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Garder le contact',
      subject: 'Un petit bonjour, {{firstName}}',
      body: `Bonjour {{firstName}},

J'espère que l'année a bien commencé pour vous. Je voulais vous dire bonjour et garder le contact.

Je suis toujours à la recherche de [LE TYPE DE POSTE QUE VOUS CHERCHEZ]. Si quelque chose vous vient à l'esprit, ce serait un plaisir d'en entendre parler ; sinon, aucun souci.

{{signature}}`,
      purpose: 'Garder le contact avec une personne qui recrute ou un contact en entreprise pendant une recherche d\'emploi : un mot court et chaleureux, avec une ligne sur ce que l\'expéditeur cherche, facile à laisser sans réponse.',
      instructions: `Objectif : que la personne se souvienne de vous et sache ce que vous cherchez, sans se sentir sollicitée.
Doit contenir : une ouverture tirée d'un détail précis de ses notes (son poste, son entreprise, votre dernier échange) ; une phrase sur ce que l'expéditeur cherche, seulement telle qu'écrite dans les notes, sinon un espace réservé comme [LE TYPE DE POSTE QUE VOUS CHERCHEZ] ; une phrase légère disant qu'une réponse est bienvenue mais pas attendue.
Ne doit pas contenir : une demande directe d'emploi ou de recommandation ; un CV ; quoi que ce soit sur l'expérience de l'expéditeur qui ne soit pas écrit.
Objet : court et personnel.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),
  ...pair({
    family: 'job-thanks',
    scheduleRule: null,
    appliesTo: [],
    requiresAnyOf: [],
    en: {
      name: 'Thank you after an interview',
      subject: 'Thank you for your time',
      body: `Hello {{firstName}},

Thank you for taking the time to speak with me. I enjoyed our conversation and learning more about the role.

I remain very interested, and I would be glad to answer any further questions.

{{signature}}`,
      purpose: 'Thank the person for an interview or a conversation about a role, recall one specific point from it, and restate interest in one sentence.',
      instructions: `Must achieve: a short, sincere thank-you that leaves a good last impression.
Must contain: a thank-you for the interview or conversation; one specific point from it, only if the notes say what was discussed; one sentence restating interest in the role named in the notes (or a placeholder such as [THE ROLE]); an offer to answer further questions.
Must not contain: a list of the sender's qualifications; pressure about a decision or timing; anything about the conversation that is not in the notes.
Subject: a simple thank-you.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Merci après un entretien',
      subject: 'Merci pour votre temps',
      body: `Bonjour {{firstName}},

Merci d'avoir pris le temps d'échanger avec moi. Notre conversation m'a beaucoup plu, et elle m'a permis de mieux comprendre le poste.

Le poste m'intéresse toujours beaucoup, et je reste disponible pour toute autre question.

{{signature}}`,
      purpose: 'Remercier la personne pour un entretien ou un échange sur un poste, rappeler un point précis de cet échange, et redire son intérêt en une phrase.',
      instructions: `Objectif : un remerciement court et sincère qui laisse une bonne dernière impression.
Doit contenir : un remerciement pour l'entretien ou l'échange ; un point précis de cet échange, seulement si les notes disent de quoi vous avez parlé ; une phrase redisant l'intérêt pour le poste nommé dans les notes (ou un espace réservé comme [LE POSTE]) ; une proposition de répondre à d'autres questions.
Ne doit pas contenir : une liste des qualifications de l'expéditeur ; de pression sur une décision ou un délai ; quoi que ce soit sur l'échange qui ne figure pas dans les notes.
Objet : un simple merci.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),
  ...pair({
    family: 'job-application',
    scheduleRule: null,
    appliesTo: [],
    requiresAnyOf: ['openThread'],
    en: {
      name: 'Application follow-up',
      subject: 'Following my application',
      body: `Hello {{firstName}},

I hope you are well. I am writing about my application for [THE ROLE], to ask whether there is any news.

If anything else would help, I would be glad to send it. Thank you for your time either way.

{{signature}}`,
      purpose: 'Politely ask for news about an application or a hiring process that is still open (as written in "openThread"), without pressure, offering anything that would help.',
      instructions: `Must achieve: a polite request for news that the person can answer in one line.
Must contain: the application or process, named as written in openThread; one polite question about where things stand; an offer to send anything that would help; thanks for their time.
Must not contain: pressure, deadlines or complaints about waiting; claims about other offers; anything about the role or company that is not written.
Subject: plain and specific to the application.
Length: 40 to 90 words.`,
    },
    fr: {
      name: 'Suivi de candidature',
      subject: 'Suite à ma candidature',
      body: `Bonjour {{firstName}},

J'espère que vous allez bien. Je vous écris au sujet de ma candidature pour [LE POSTE], pour savoir s'il y a du nouveau.

Si un élément supplémentaire peut être utile, ce serait avec plaisir que je vous l'enverrais. Merci dans tous les cas pour votre temps.

{{signature}}`,
      purpose: 'Demander poliment des nouvelles d\'une candidature ou d\'un processus de recrutement encore ouvert (tel qu\'écrit dans « openThread »), sans pression, en proposant tout élément utile.',
      instructions: `Objectif : une demande de nouvelles polie, à laquelle la personne peut répondre en une ligne.
Doit contenir : la candidature ou le processus, nommé tel qu'écrit dans openThread ; une question polie sur l'avancement ; une proposition d'envoyer tout élément utile ; un remerciement pour son temps.
Ne doit pas contenir : de pression, de délai ou de reproche sur l'attente ; d'allusion à d'autres offres ; quoi que ce soit sur le poste ou l'entreprise qui ne soit pas écrit.
Objet : simple et propre à la candidature.
Longueur : 40 à 90 mots. Vouvoiement.`,
    },
  }),

  // ---------------------------------------------------------------- freelance
  ...pair({
    family: 'free-referral',
    scheduleRule: { month: 6, minGapDays: 120 },
    appliesTo: ['lead'],
    requiresAnyOf: [],
    en: {
      name: 'Thank a referral partner',
      subject: 'Thank you, {{firstName}}',
      body: `Hello {{firstName}},

I wanted to say thank you for thinking of me and passing my name along. It means a lot.

How are things on your side? I would be glad to hear, and to return the favour if I can.

{{signature}}`,
      purpose: 'Thank someone who sends work your way or recommends you, mention a specific introduction only if it is written, and ask how things are going for them.',
      instructions: `Must achieve: the person feels their recommendations are noticed and valued.
Must contain: a thank-you for recommending you or sending work your way; the specific introduction or project, only if written in the notes or serviceHistory; one question about how things are going for them; an offer to return the favour.
Must not contain: a request for more referrals; names of clients or projects that are not written; figures.
Subject: a simple thank-you.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Remercier un partenaire',
      subject: 'Merci, {{firstName}}',
      body: `Bonjour {{firstName}},

Je voulais vous remercier d'avoir pensé à moi et d'avoir transmis mon nom. Cela compte beaucoup.

Comment se passent les choses de votre côté ? Ce serait un plaisir d'avoir de vos nouvelles, et de vous rendre la pareille si je le peux.

{{signature}}`,
      purpose: 'Remercier une personne qui vous envoie du travail ou vous recommande, mentionner une mise en relation précise seulement si elle est écrite, et demander comment vont les choses pour elle.',
      instructions: `Objectif : que la personne sente que ses recommandations sont remarquées et appréciées.
Doit contenir : un remerciement pour la recommandation ou le travail envoyé ; la mise en relation ou le projet précis, seulement s'il est écrit dans les notes ou l'historique ; une question sur la façon dont les choses se passent pour elle ; une proposition de rendre la pareille.
Ne doit pas contenir : une demande de nouvelles recommandations ; des noms de clients ou de projets qui ne sont pas écrits ; des chiffres.
Objet : un simple merci.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),
  ...pair({
    family: 'free-review',
    scheduleRule: null,
    appliesTo: ['client'],
    requiresAnyOf: ['serviceHistory'],
    en: {
      name: 'Ask for a recommendation',
      subject: 'A small favour, {{firstName}}?',
      body: `Hello {{firstName}},

I really enjoyed working with you. If you were happy with the work, would you be willing to write a few lines of recommendation, or mention me to someone who might need similar help?

No obligation at all, and thank you either way.

{{signature}}`,
      purpose: 'Ask a past client who was happy with your work for a short recommendation or a mention to someone, referring to the work done together, with an easy way to say no.',
      instructions: `Must achieve: a clear, polite ask that is easy to accept or decline.
Must contain: the work done together, as written in serviceHistory; one plain request (a few lines of recommendation, or mentioning you to someone who could use similar help); an explicit easy way to say no; thanks.
Must not contain: pressure; a claim that they were happy unless the notes say so; a pre-written recommendation for them to sign.
Subject: short and honest about the ask.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Demander une recommandation',
      subject: 'Un petit service, {{firstName}} ?',
      body: `Bonjour {{firstName}},

Ce fut un vrai plaisir de travailler avec vous. Si le travail vous a convenu, accepteriez-vous d'écrire quelques lignes de recommandation, ou de parler de moi à quelqu'un qui aurait besoin d'une aide semblable ?

Aucune obligation, bien sûr, et merci dans tous les cas.

{{signature}}`,
      purpose: 'Demander à un ancien client satisfait une courte recommandation ou de parler de vous à quelqu\'un, en évoquant le travail réalisé ensemble, avec une façon simple de refuser.',
      instructions: `Objectif : une demande claire et polie, facile à accepter ou à refuser.
Doit contenir : le travail réalisé ensemble, tel qu'écrit dans l'historique ; une seule demande simple (quelques lignes de recommandation, ou parler de vous à quelqu'un qui aurait besoin d'une aide semblable) ; une façon explicite et simple de dire non ; un remerciement.
Ne doit pas contenir : de pression ; l'affirmation que la personne était satisfaite, sauf si les notes le disent ; une recommandation déjà rédigée à signer.
Objet : court et honnête sur la demande.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),

  // ---------------------------------------------------------------- non-profit
  ...pair({
    family: 'np-volunteer',
    scheduleRule: { month: 9, minGapDays: 90 },
    appliesTo: ['prospect'],
    requiresAnyOf: [],
    en: {
      name: 'Volunteer check-in',
      subject: 'How are you, {{firstName}}?',
      body: `Hello {{firstName}},

With the new season starting, I wanted to check in and see how you are.

If you would like to be involved again this year, we would love to have you, and if the timing is not right, that is completely fine.

{{signature}}`,
      purpose: 'Check in with a volunteer as a new season starts: ask how they are, from something in their notes, and whether they would like to be involved this year, easy to decline.',
      instructions: `Must achieve: the volunteer feels remembered and free to say yes or no.
Must contain: an opening from a specific detail in their notes or in what they helped with (serviceHistory); a question about how they are; a light invitation to be involved this year, with an explicit easy way to decline.
Must not contain: guilt or urgency; dates, events or roles that are not written (use a placeholder such as [THE NEXT EVENT] if needed); figures.
Subject: short and about them.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Nouvelles des bénévoles',
      subject: 'Comment allez-vous, {{firstName}} ?',
      body: `Bonjour {{firstName}},

Avec la nouvelle saison qui commence, je voulais prendre de vos nouvelles.

Si vous souhaitez participer à nouveau cette année, ce serait une joie de vous retrouver ; et si le moment n'est pas le bon, aucun souci.

{{signature}}`,
      purpose: 'Prendre des nouvelles d\'une personne bénévole au début d\'une saison : comment elle va, à partir d\'un détail de ses notes, et si elle souhaite participer cette année, avec une façon simple de refuser.',
      instructions: `Objectif : que la personne bénévole se sente reconnue et libre de dire oui ou non.
Doit contenir : une ouverture tirée d'un détail précis de ses notes ou de ce à quoi elle a contribué (historique) ; une question sur la façon dont elle va ; une invitation légère à participer cette année, avec une façon explicite et simple de refuser.
Ne doit pas contenir : de culpabilisation ni d'urgence ; des dates, événements ou rôles qui ne sont pas écrits (utiliser un espace réservé comme [LE PROCHAIN ÉVÉNEMENT] si besoin) ; des chiffres.
Objet : court et centré sur la personne.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),
  ...pair({
    family: 'np-thanks',
    scheduleRule: null,
    appliesTo: ['client', 'lead'],
    requiresAnyOf: ['serviceHistory'],
    en: {
      name: 'Thank a supporter',
      subject: 'Thank you, {{firstName}}',
      body: `Hello {{firstName}},

I wanted to thank you personally for your support. It truly makes a difference to what we are able to do.

We are grateful to have you with us.

{{signature}}`,
      purpose: 'Thank a supporter or partner for their specific support, as written in "serviceHistory", without inventing figures or results.',
      instructions: `Must achieve: a personal thank-you that names what they actually did.
Must contain: their support, as written in serviceHistory (a donation, time given, a partnership), in plain words; what it made possible, only if the notes say so, otherwise a placeholder such as [WHAT THEIR SUPPORT MADE POSSIBLE]; warm thanks.
Must not contain: an amount, a figure or a result that is not written; a new request for money or time.
Subject: a simple thank-you.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Remercier un soutien',
      subject: 'Merci, {{firstName}}',
      body: `Bonjour {{firstName}},

Je tenais à vous remercier personnellement pour votre soutien. Il compte vraiment dans ce que nous pouvons accomplir.

Merci d'être à nos côtés.

{{signature}}`,
      purpose: 'Remercier une personne ou une organisation qui vous soutient, pour son soutien précis tel qu\'écrit dans « serviceHistory », sans inventer de chiffres ni de résultats.',
      instructions: `Objectif : un remerciement personnel qui nomme ce que la personne a réellement fait.
Doit contenir : son soutien, tel qu'écrit dans l'historique (un don, du temps donné, un partenariat), en mots simples ; ce qu'il a permis, seulement si les notes le disent, sinon un espace réservé comme [CE QUE SON SOUTIEN A PERMIS] ; des remerciements chaleureux.
Ne doit pas contenir : un montant, un chiffre ou un résultat qui n'est pas écrit ; une nouvelle demande d'argent ou de temps.
Objet : un simple merci.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),
  ...pair({
    family: 'np-year-end',
    scheduleRule: { month: 12, minGapDays: 0 },
    appliesTo: ['client', 'lead'],
    requiresAnyOf: [],
    en: {
      name: 'Year-end thank you',
      subject: 'Thank you for this year',
      body: `Hello {{firstName}},

As the year comes to an end, I wanted to thank you for being part of it with us.

Wishing you a restful end of year, and all the best for the year ahead.

{{signature}}`,
      purpose: 'Thank supporters and partners at the end of the year, starting from something specific about them; the year\'s results only as written in the data.',
      instructions: `Must achieve: a warm end-of-year thank-you that feels personal.
Must contain: an opening from a specific detail about them in the notes or serviceHistory; thanks for being part of the year; the year's results only if written in the notes, otherwise leave them out or use a placeholder such as [ONE THING YOU ACHIEVED TOGETHER THIS YEAR]; good wishes for the year ahead, without a year number.
Must not contain: a donation request; invented figures or outcomes.
Subject: about thanks, not about the organisation.
Length: 50 to 100 words.`,
    },
    fr: {
      name: 'Merci de fin d\'année',
      subject: 'Merci pour cette année',
      body: `Bonjour {{firstName}},

Alors que l'année touche à sa fin, je voulais vous remercier d'en avoir fait partie avec nous.

Je vous souhaite une belle fin d'année, et le meilleur pour l'année à venir.

{{signature}}`,
      purpose: 'Remercier soutiens et partenaires en fin d\'année, à partir d\'un détail précis les concernant ; les résultats de l\'année seulement tels qu\'écrits dans les données.',
      instructions: `Objectif : un remerciement de fin d'année chaleureux et personnel.
Doit contenir : une ouverture tirée d'un détail précis les concernant dans les notes ou l'historique ; un remerciement pour avoir fait partie de l'année ; les résultats de l'année seulement s'ils sont écrits dans les notes, sinon les laisser de côté ou utiliser un espace réservé comme [UNE CHOSE ACCOMPLIE ENSEMBLE CETTE ANNÉE] ; des vœux pour l'année à venir, sans numéro d'année.
Ne doit pas contenir : de demande de don ; de chiffres ou de résultats inventés.
Objet : sur le remerciement, pas sur l'organisation.
Longueur : 50 à 100 mots. Vouvoiement.`,
    },
  }),
];

/** Every built-in template, the original set first. */
export const ALL_BUILT_INS: Template[] = [...BUILT_IN_TEMPLATES, ...PACK_TEMPLATES];

export function templatesForUse(useCase: UseCase): Template[] {
  const families = new Set(PACK_FAMILIES[useCase]);
  return ALL_BUILT_INS.filter((t) => families.has(t.family));
}
