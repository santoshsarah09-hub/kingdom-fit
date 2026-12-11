/**
 * Kingdom Fit — Completed Assessments Tracker + 30-Day Follow-Up Emails
 * Eternal Word Ministry • Dr. Santosh Sharma
 *
 * Bound to the Google Sheet "Kingdom Fit - Completed Assessments", tab "Completions".
 *
 * WHAT IT DOES
 * 1. doPost(): saves each finished assessment as a new row and emails you an alert.
 * 2. If the person gave an email AND ticked the consent box, it sends their
 *    Day 0 welcome email right away (in English, Nepali or Hindi).
 * 3. sendFollowUps() runs once a day and sends the Day 7, 14, 21 and 30 emails.
 * 4. Every email has an unsubscribe link. Unsubscribing stops all follow-ups.
 * 5. RESULTS EMAIL (added Dec 10, 2026): anyone who gives an email gets a copy of
 *    their results. If they did not tick the 30-day box, a one-time "Your Kingdom
 *    Fit results" email is sent at completion (people who ticked it get the Day 0
 *    email, which already has their results). The "Email me my results" box on the
 *    results page sends a message of type "results" that sends this email on demand.
 *    Limited to 3 per person and 3 per email address in 6 hours, to stop misuse.
 *
 * ONE-TIME SETUP (after pasting this code)
 *   a) Save, then choose the function "setupFollowUps" and press Run. Allow the permissions.
 *   b) Deploy > Manage deployments > pencil (Edit) > Version: New version > Deploy.
 *      (This keeps the same /exec URL that the app already uses.)
 *
 * Columns A–H stay as before. New columns I–Q are added automatically:
 *   Email | WhatsApp | Consent | Contact ID | Follow-up Stage | Last Follow-up Sent | Unsubscribed |
 *   Interests (requested) | Message
 *
 * The "Go Deeper" form on the results page sends a second message (type "interest")
 * with the same Contact ID. It updates that person's row (coaching call, workshop,
 * speaking invitation, serve/partner, books, 30-day emails) and emails you right away.
 */

const SHEET_NAME = 'Completions';
const ALERT_EMAIL = 'SantoshSarah09@gmail.com';
const SENDER_NAME = 'Dr. Santosh Sharma • Eternal Word Ministry';
const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbzpy2z9oLP1GQunSUWQJMoxOlpJRSCleO4Y5viUR50BDoL-wzawnNDZtQrhKg0eHr9q/exec';
const FOLLOW_UP_HOUR = 9; // daily send time (script time zone)
const MAX_FIELD_LENGTH = 500;

const HEADERS = [
  'Timestamp', 'Name', 'Church / Pastor', 'Goal', 'Language',
  'Primary Pillar', 'Secondary Pillar', 'Scores Breakdown',
  'Email', 'WhatsApp', 'Consent', 'Contact ID', 'Follow-up Stage', 'Last Follow-up Sent', 'Unsubscribed',
  'Interests (requested)', 'Message', 'Source'
];
const COL = { TS: 1, NAME: 2, LANG: 5, PRIMARY: 6, SECONDARY: 7, EMAIL: 9, PHONE: 10, CONSENT: 11, ID: 12, STAGE: 13, LAST: 14, UNSUB: 15, INTERESTS: 16, MESSAGE: 17, SOURCE: 18 };

// Days after the assessment for each follow-up. Stage 0 = welcome (sent at once).
const SCHEDULE = [0, 7, 14, 21, 30];

const LINKS = {
  guide: {
    Builder: 'https://santoshsarah09-hub.github.io/kingdom-fit/guides/Kingdom-Fit-Builder-Guide.pdf',
    Shepherd: 'https://santoshsarah09-hub.github.io/kingdom-fit/guides/Kingdom-Fit-Shepherd-Guide.pdf',
    Mobilizer: 'https://santoshsarah09-hub.github.io/kingdom-fit/guides/Kingdom-Fit-Mobilizer-Guide.pdf',
    Communicator: 'https://santoshsarah09-hub.github.io/kingdom-fit/guides/Kingdom-Fit-Communicator-Guide.pdf'
  },
  pastor: 'https://santoshsarah09-hub.github.io/kingdom-fit/guides/Kingdom-Fit-Talking-With-Your-Pastor.pdf',
  nextSteps: 'https://santoshsarah09-hub.github.io/kingdom-fit/guides/Kingdom-Fit-Next-Steps-and-Resources.pdf',
  journal: 'https://santoshsarah09-hub.github.io/kingdom-fit/guides/Kingdom-Fit-30-Day-Growth-Journal.pdf',
  facebook: 'https://www.facebook.com/SsharmainChrist',
  youtube: 'https://www.youtube.com/@psSantoshSharma',
  spiritualFitness: 'https://a.co/d/0bbRFmQF',
  app: 'https://eternalwordministry.com/kingdom-fit'
};

// Dr. Sharma's books. Mobilizers get Biblical Leadership (if its link is ever emptied, they get Spiritual Fitness).
const BOOKS = {
  spiritualFitness: { title: 'Spiritual Fitness', url: 'https://a.co/d/0bbRFmQF' },
  yourNewAddress: { title: 'Your New Address', url: 'https://a.co/d/00OJo70e' },
  sermonSeriesImpact: { title: 'Sermon Series Impact', url: 'https://a.co/d/07ToyWQL' },
  biblicalLeadership: { title: 'Biblical Leadership', url: 'https://link.amazon/B0cIow9tG' }
};
function bookFor(pillar) {
  if (pillar === 'Shepherd') return BOOKS.yourNewAddress;
  if (pillar === 'Communicator') return BOOKS.sermonSeriesImpact;
  if (pillar === 'Mobilizer' && BOOKS.biblicalLeadership.url) return BOOKS.biblicalLeadership;
  return BOOKS.spiritualFitness;
}
// Why each pillar's book fits (same words as the app).
const BOOK_WHY = {
  en: { Builder: 'to keep your soul healthy while your hands stay busy.', Shepherd: 'to rest in who you are in Christ, not in how much you carry for others.', Mobilizer: 'to build the inner strength a leader needs to bring others along.', Communicator: 'to plan teaching that moves people from hearing to doing.' },
  ne: { Builder: 'हात व्यस्त हुँदा पनि आफ्नो आत्मालाई स्वस्थ राख्न।', Shepherd: 'अरूका लागि कति बोक्नुहुन्छ भन्नेमा होइन, ख्रीष्टमा तपाईं को हुनुहुन्छ भन्नेमा विश्राम पाउन।', Mobilizer: 'अरूलाई साथमा लिएर अघि बढ्न अगुवालाई चाहिने भित्री बल निर्माण गर्न।', Communicator: 'मानिसहरूलाई सुन्नेबाट गर्नेसम्म पुर्‍याउने शिक्षाको योजना बनाउन।' },
  hi: { Builder: 'ताकि आपके हाथ व्यस्त रहते हुए भी आपकी आत्मा स्वस्थ रहे।', Shepherd: 'ताकि आप इस बात में विश्राम पाएँ कि मसीह में आप कौन हैं, न कि इसमें कि आप दूसरों के लिए कितना बोझ उठाते हैं।', Mobilizer: 'ताकि आप वह भीतरी ताकत बना सकें जिसकी एक अगुवे को दूसरों को साथ लेकर चलने के लिए ज़रूरत होती है।', Communicator: 'ताकि आप ऐसी शिक्षा की योजना बना सकें जो लोगों को सुनने से करने तक ले जाए।' }
};

// Coaching call link. Leave empty to use WhatsApp with a ready-made message.
// To use a booking page instead (for example a Google Calendar booking page), paste its link here.
const COACH_BOOKING_URL = '';
const MINISTRY_WA = '16053235933';
function coachLink(lang, pillarName) {
  if (COACH_BOOKING_URL) return COACH_BOOKING_URL;
  const msg = {
    en: 'Hi Dr. Sharma, I took Kingdom Fit (my result: ' + pillarName + '). I\'d like to book a coaching call.',
    ne: 'नमस्ते डा. शर्मा, मैले Kingdom Fit पूरा गरेँ (मेरो नतिजा: ' + pillarName + ')। म एउटा कोचिङ कल बुक गर्न चाहन्छु।',
    hi: 'नमस्ते डॉ. शर्मा, मैंने Kingdom Fit पूरा किया (मेरा परिणाम: ' + pillarName + ')। मुझे एक कोचिंग कॉल बुक करनी है।'
  }[lang] || '';
  return 'https://wa.me/' + MINISTRY_WA + '?text=' + encodeURIComponent(msg);
}
function workshopLink(lang) {
  const msg = {
    en: 'Hi Dr. Sharma, I took Kingdom Fit and I\'d like to talk about a Right People, Right Places workshop for our church.',
    ne: 'नमस्ते डा. शर्मा, मैले Kingdom Fit पूरा गरेँ। हाम्रो मण्डलीका लागि Right People, Right Places कार्यशालाबारे कुरा गर्न चाहन्छु।',
    hi: 'नमस्ते डॉ. शर्मा, मैंने Kingdom Fit पूरा किया। मैं हमारी कलीसिया के लिए Right People, Right Places कार्यशाला के बारे में बात करना चाहता/चाहती हूँ।'
  }[lang] || '';
  return 'https://wa.me/' + MINISTRY_WA + '?text=' + encodeURIComponent(msg);
}

// The goal choice "Exploring this tool for my congregation / team" (any language) marks a pastor or team leader.
const LEADER_GOALS = ['Exploring this tool for my congregation / team', 'मण्डली वा टोलीको लागि यो उपकरण बुझ्न', 'अपनी कलीसिया या टीम के लिए इस टूल को देखना'];
function isLeaderGoal(goal, goalKey) {
  if (goalKey === 'pastor') return true;
  const g = String(goal || '').trim();
  return LEADER_GOALS.indexOf(g) >= 0;
}

// Pillar names, 30-day steps and growth shift, copied from the Kingdom Fit app.
const KF = {
 "Builder": {
  "name": {
   "en": "The Builder",
   "ne": "निर्माणकर्ता (The Builder)",
   "hi": "निर्माता (The Builder)"
  },
  "weeks": {
   "en": [
    "Week 1 (Mirror Check): Catch one moment of frustration over a messy detail. Pause 10 seconds and ask: 'Am I protecting excellence or my need for control?'",
    "Week 2 (Souls Over Systems): Before touching a checklist or sound board on Sunday, spend 5 unhurried minutes asking a teammate how their soul is doing.",
    "Week 3 (Release & Equip): Hand off one small recurring task to a newer volunteer and celebrate their effort without hovering.",
    "Week 4 (Kingdom Rep): Ask a ministry leader: 'What is one recurring logistical burden I can organize and train two others to run?'"
   ],
   "ne": [
    "हप्ता १ (आत्म-निरीक्षण): सानो गल्तीमा रिस उठ्दा १० सेकेन्ड रोकिएर सोध्नुहोस्: 'म उत्कृष्टता जोगाउँदैछु कि मेरो नियन्त्रण?'",
    "हप्ता २ (कामभन्दा पहिले व्यक्ति): आइतबार काम सुरु गर्नुअघि ५ मिनेट एक सहकर्मीको परिवार र आत्मिक हालखबर सोध्नुहोस्।",
    "हप्ता ३ (जिम्मेवारी हस्तान्तरण): एउटा सानो नियमित काम नयाँ स्वयंसेवकलाई सुम्पिनुहोस् र हस्तक्षेप नगरी प्रोत्साहन दिनुहोस्।",
    "हप्ता ४ (सेवकाइ अभ्यास): अगुवालाई सोध्नुहोस्: 'कुन व्यवस्थापकीय काम मैले मिलाएर अरू दुई जनालाई सिकाउन सक्छु?'"
   ],
   "hi": [
    "सप्ताह 1 (आत्म-निरीक्षण): अव्यवस्था पर गुस्सा आने पर 10 सेकंड रुकें और पूछें: 'क्या मैं उत्कृष्टता बचा रहा हूँ या अपना नियंत्रण?'",
    "सप्ताह 2 (व्यवस्था से पहले आत्मा): रविवार को काम शुरू करने से पहले 5 मिनट किसी साथी का हालचाल और आत्मिक स्थिति पूछें।",
    "सप्ताह 3 (ज़िम्मेदारी सौंपना): एक छोटा नियमित काम किसी नए स्वयंसेवक को सौंपें और बिना दखल दिए उनका उत्साह बढ़ाएं।",
    "सप्ताह 4 (सेवकाई कदम): अगुवे से पूछें: 'कौन-सा व्यवस्था का काम मैं व्यवस्थित करके दो अन्य लोगों को सिखा सकता हूँ?'"
   ]
  },
  "maturity": {
   "en": "From Reactive Worker ('It's faster if I do it myself') → To Multiplying Leader (Building simple systems that empower ordinary people to succeed).",
   "ne": "प्रतिक्रियाशील कार्यकर्ता ('आफैँ गर्दा छिटो हुन्छ') बाट → अगुवा उत्पादन गर्ने नेता (साधारण मानिसहरूलाई सफल बनाउने सरल प्रणाली निर्माण गर्ने)।",
   "hi": "प्रतिक्रियाशील कार्यकर्ता ('खुद करने से जल्दी होता है') से → अगुवों को तैयार करने वाले नेता (सरल व्यवस्थाएं बनाना जो दूसरों को सफल बनाएं)।"
  }
 },
 "Shepherd": {
  "name": {
   "en": "The Shepherd",
   "ne": "गोठालो (The Shepherd)",
   "hi": "चरवाहा (The Shepherd)"
  },
  "weeks": {
   "en": [
    "Week 1 (Mirror Check): Name one commitment you are carrying out of guilt rather than calling, and surrender it to God in prayer.",
    "Week 2 (Graceful Boundaries): Practice saying a warm, clear 'I care about you, and I can't take that on right now' at least once.",
    "Week 3 (Courageous Love): Initiate one gentle, honest conversation to clear up a mild tension instead of avoiding it.",
    "Week 4 (Kingdom Rep): This Sunday, welcome one newcomer or quiet member, learn their story, and follow up by Wednesday."
   ],
   "ne": [
    "हप्ता १ (आत्म-निरीक्षण): बोलावटले होइन तर गिल्टीले बोकेको एउटा जिम्मेवारी पहिचान गरी प्रार्थनामा परमेश्वरलाई सुम्पिनुहोस्।",
    "हप्ता २ (स्वस्थ सीमा): प्रेमपूर्वक तर स्पष्टसँग 'म तपाईंको वास्ता गर्छु, तर अहिले यो जिम्मेवारी लिन सक्दिनँ' भन्न अभ्यास गर्नुहोस्।",
    "हप्ता ३ (साहसी प्रेम): तनाव पन्छाउनुको सट्टा एक साथीसँग नम्र र इमानदार कुराकानी सुरु गर्नुहोस्।",
    "हप्ता ४ (सेवकाइ अभ्यास): यो आइतबार एक नयाँ वा शान्त सदस्यलाई स्वागत गर्नुहोस् र बुधबारसम्ममा सन्देश पठाउनुहोस्।"
   ],
   "hi": [
    "सप्ताह 1 (आत्म-निरीक्षण): किसी एक जिम्मेदारी को पहचानें जो आप बुलाहट से नहीं बल्कि अपराधबोध से उठा रहे हैं, और प्रार्थना में उसे परमेश्वर को सौंपें।",
    "सप्ताह 2 (स्वस्थ सीमाएं): प्रेमपूर्वक लेकिन स्पष्ट रूप से 'मैं आपकी परवाह करता हूँ, पर अभी यह नहीं कर पाऊँगा' कहने का अभ्यास करें।",
    "सप्ताह 3 (साहसी प्रेम): तनाव से बचने के बजाय किसी साथी के साथ विनम्र और ईमानदार बातचीत शुरू करें।",
    "सप्ताह 4 (सेवकाई कदम): इस रविवार किसी नए या शांत सदस्य का स्वागत करें और बुधवार तक उनका हालचाल पूछें।"
   ]
  },
  "maturity": {
   "en": "From Reactive Rescuer (Carrying everyone's emotional weight) → To Mature Shepherd (Walking in deep grace paired with healthy boundaries).",
   "ne": "प्रतिक्रियाशील उद्धारकर्ता (सबैको भावनात्मक बोझ आफैँ बोक्ने) बाट → परिपक्व गोठालो (गहिरो अनुग्रह र स्वस्थ सीमासहित ख्रीष्टतर्फ डोर्‍याउने)।",
   "hi": "प्रतिक्रियाशील रक्षक (सबका भावनात्मक बोझ खुद उठाने वाला) से → परिपक्व चरवाहा (गहरे अनुग्रह और स्वस्थ सीमाओं के साथ मसीह की ओर ले जाने वाला)।"
  }
 },
 "Mobilizer": {
  "name": {
   "en": "The Mobilizer",
   "ne": "उत्प्रेरक (The Mobilizer)",
   "hi": "प्रेरक (The Mobilizer)"
  },
  "weeks": {
   "en": [
    "Week 1 (Mirror Check): In your next meeting, wait until at least three other people speak before sharing your solution.",
    "Week 2 (Honoring Quiet Voices): Ask a behind-the-scenes member: 'What do you see in our church that leaders might be missing?'",
    "Week 3 (Shared Ownership): Invite one person with untapped potential to co-lead a small outreach or project beside you.",
    "Week 4 (Kingdom Rep): Ask your pastor: 'Where is a gap in our church or community where you need someone to rally a small team?'"
   ],
   "ne": [
    "हप्ता १ (आत्म-निरीक्षण): अर्को बैठकमा आफ्नो विचार राख्नुअघि कम्तीमा तीन जनाको कुरा पूरा सुन्नुहोस्।",
    "हप्ता २ (शान्त आवाजको सम्मान): पर्दा पछाडि सेवा गर्ने सदस्यलाई सोध्नुहोस्: 'हाम्रो मण्डलीमा अगुवाहरूले नदेखेको के कुरा तपाईं देख्नुहुन्छ?'",
    "हप्ता ३ (साझा नेतृत्व): सम्भावना भएको एक व्यक्तिलाई सानो परियोजनामा सह-नेतृत्व गर्न निम्तो दिनुहोस्।",
    "हप्ता ४ (सेवकाइ अभ्यास): पास्टरलाई सोध्नुहोस्: 'मण्डली वा समुदायको कुन खाँचोमा सानो टोली जुटाउन मद्दत चाहिन्छ?'"
   ],
   "hi": [
    "सप्ताह 1 (आत्म-निरीक्षण): अगली बैठक में अपना सुझाव देने से पहले कम से कम तीन अन्य लोगों की बात पूरी सुनें।",
    "सप्ताह 2 (शांत आवाज़ों का सम्मान): पर्दे के पीछे सेवा करने वाले सदस्य से पूछें: 'आप कलीसिया में ऐसा क्या देखते हैं जो शायद अगुवों से छूट रहा है?'",
    "सप्ताह 3 (साझा स्वामित्व): किसी संभावित व्यक्ति को अपने साथ एक छोटे प्रोजेक्ट का सह-नेतृत्व करने के लिए आमंत्रित करें।",
    "सप्ताह 4 (सेवकाई कदम): पास्टर से पूछें: 'कलीसिया या समाज में कहाँ एक छोटी टीम तैयार करने की आवश्यकता है?'"
   ]
  },
  "maturity": {
   "en": "From Reactive Driver (Pushing hard from the front alone) → To Mature Mobilizer (Listening deeply and building shared team ownership).",
   "ne": "प्रतिक्रियाशील चालक (अगाडिबाट एक्लै धकेल्ने) बाट → परिपक्व उत्प्रेरक (गहिरोसँग सुन्ने र सामूहिक स्वामित्व निर्माण गर्ने)।",
   "hi": "प्रतिक्रियाशील चालक (आगे से अकेले धकेलने वाला) से → परिपक्व प्रेरक (गहराई से सुनने और टीम में साझा स्वामित्व बनाने वाला)।"
  }
 },
 "Communicator": {
  "name": {
   "en": "The Communicator",
   "ne": "सत्य-वाहक (The Communicator)",
   "hi": "सत्य-वाहक (The Communicator)"
  },
  "weeks": {
   "en": [
    "Week 1 (Mirror Check): Spend 15 minutes in Scripture each morning strictly for your own soul—no sermon notes, posts, or lesson prep.",
    "Week 2 (Presence Before Answers): When someone shares a struggle this week, listen all the way through and pray before offering any advice.",
    "Week 3 (Multiplying Truth): Share one honest lesson God is teaching you right now with a younger believer.",
    "Week 4 (Kingdom Rep): Ask your pastor or small-group leader if you can facilitate a 10-minute Scripture reflection."
   ],
   "ne": [
    "हप्ता १ (आत्म-निरीक्षण): प्रचार वा पोस्टको तयारी नगरी केवल आफ्नै आत्माको लागि हरेक बिहान १५ मिनेट वचन मनन गर्नुहोस्।",
    "हप्ता २ (उत्तरभन्दा पहिले साथ): कसैले पीडा सुनाउँदा सल्लाह दिनुअघि पूरा सुन्नुहोस् र सँगै प्रार्थना गर्नुहोस्।",
    "हप्ता ३ (सत्यताको बाँडफाँड): परमेश्वरले तपाईंलाई अहिले सिकाइरहनुभएको एउटा इमानदार पाठ नयाँ विश्वासीसँग बाँड्नुहोस्।",
    "हप्ता ४ (सेवकाइ अभ्यास): पास्टर वा समूह अगुवासँग १० मिनेटको वचन मनन सञ्चालन गर्ने अनुमति माग्नुहोस्।"
   ],
   "hi": [
    "सप्ताह 1 (आत्म-निरीक्षण): प्रचार या पोस्ट की तैयारी के बिना केवल अपनी आत्मा के लिए हर सुबह 15 मिनट वचन पढ़ें।",
    "सप्ताह 2 (उत्तर से पहले उपस्थिति): जब कोई अपना संघर्ष साझा करे, तो कोई सलाह देने से पहले पूरी बात सुनें और प्रार्थना करें।",
    "सप्ताह 3 (सत्य का गुणन): परमेश्वर अभी आपको जो एक ईमानदार सबक सिखा रहे हैं, उसे किसी युवा विश्वासी के साथ साझा करें।",
    "सप्ताह 4 (सेवकाई कदम): अपने पास्टर या समूह अगुवे से 10 मिनट के वचन मनन का संचालन करने के लिए पूछें।"
   ]
  },
  "maturity": {
   "en": "From Reactive Teacher (Delivering impressive insight) → To Mature Equipper (Speaking from a humble, examined life and listening first).",
   "ne": "प्रतिक्रियाशील शिक्षक (प्रभावशाली ज्ञान दिने) बाट → परिपक्व प्रशिक्षक (नम्र र जाँचिएको जीवनबाट बोल्ने र पहिले सुन्ने)।",
   "hi": "प्रतिक्रियाशील शिक्षक (प्रभावशाली ज्ञान देने वाला) से → परिपक्व प्रशिक्षक (विनम्र और परखे हुए जीवन से बोलने वाला और पहले सुनने वाला)।"
  }
 },
 "_pastorQ": {
  "en": "\"Do you see this grace in me, and where does our church need it right now?\"",
  "ne": "\"के तपाईंले ममा यो अनुग्रह देख्नुहुन्छ, र अहिले हाम्रो मण्डलीलाई यसको खाँचो कहाँ छ?\"",
  "hi": "\"क्या आप मुझमें यह अनुग्रह देखते हैं, और अभी हमारी कलीसिया को इसकी आवश्यकता कहाँ है?\""
 }
};

// ---------------------------------------------------------------------------
// Email wording (English, Nepali, Hindi). {name}, {pillar}, {secondary},
// {step}, {maturity} and {q} are filled in automatically.
// ---------------------------------------------------------------------------
const T = {
  en: {
    hi: 'Hi {name},',
    sign: 'Praying for you,<br>Dr. Santosh Sharma<br>Eternal Word Ministry',
    stepLabel: 'Your step this week:',
    unsub: 'Don’t want these emails? <a href="{url}">Unsubscribe here</a>.',
    mnl: 'Join <b>Monday Night Leadership</b>, live every Monday night on <a href="' + LINKS.facebook + '">Facebook</a>, <a href="' + LINKS.youtube + '">YouTube</a> and TikTok Live.',
    coach: '<b>Want help with your next step?</b> I am a Maxwell Certified Coach, and I would be glad to talk through your results with you on a short one-on-one call. <a href="{coachUrl}">Book a coaching call</a>, or just reply to this email.',
    workshop: '<b>For your church or team:</b> You said you are exploring Kingdom Fit for your congregation or team. I lead half-day <b>Right People, Right Places</b> workshops that help a whole team see where each person fits, in English, Nepali or Hindi. <a href="{workshopUrl}">Message me on WhatsApp</a> or reply to this email to talk about dates.',
    book: '<b>A book for your growth:</b> I wrote <i>{bookTitle}</i> {bookWhy} <a href="{bookUrl}">Get it on Amazon</a>',
    stages: [
      { subject: '{name}, your Kingdom Fit Blueprint: {pillar}',
        body: ['Thank you for taking Kingdom Fit. Your result shows you are <b>{pillar}</b>, with <b>{secondary}</b> as your second strength. God made you this way on purpose, and your church needs what He put in you.',
               'Here is your detailed guide: <a href="{guide}">{pillarEn} Guide</a><br>And your 30-day journal pages: <a href="' + LINKS.journal + '">30-Day Growth Journal</a>',
               '{STEP}',
               'Also this week, share your result with your pastor and ask: <i>{q}</i> This short guide can help: <a href="' + LINKS.pastor + '">Talking With Your Pastor</a>',
               '{OFFER}',
               'I will send you one short email each week for the next 30 days.'] },
      { subject: 'Week 2: your next step, {name}',
        body: ['It has been one week since you took Kingdom Fit. How did your first step go? Take a moment to write down one thing you noticed about yourself.',
               '{STEP}',
               'Small steps, taken faithfully, grow a strong leader (Luke 16:10).',
               '{BOOK}',
               'You can reply to this email anytime. I read every message.'] },
      { subject: 'Halfway there, {name}',
        body: ['You are halfway through your 30 days! Have you talked with your pastor yet? If not, this guide will help: <a href="' + LINKS.pastor + '">Talking With Your Pastor</a>',
               '{STEP}',
               'Keep going. God finishes what He starts (Philippians 1:6).',
               '{MNL}'] },
      { subject: 'Your last week: put it into action',
        body: ['This is the week your growth turns into service.',
               '{STEP}',
               '{OFFER}'] },
      { subject: 'You finished your 30 days, {name}!',
        body: ['Congratulations on finishing your 30-day path! Take a few minutes to read back through what you wrote and thank God for what He showed you.',
               'The growth God is building in you: <i>{maturity}</i>',
               '<b>Your next steps:</b><br>• Choose one place to serve for the next three months, with your pastor’s blessing.<br>• Read <i>{bookTitle}</i> {bookWhy} <a href="{bookUrl}">Get it on Amazon</a><br>• {MNL}<br>• More resources: <a href="' + LINKS.nextSteps + '">Next Steps &amp; Resources</a>',
               '{COACH}',
               'If you lead a church or ministry team, I would love to bring the <b>Right People, Right Places</b> workshop to your church. <a href="{workshopUrl}">Message me on WhatsApp</a> or reply to this email.'] }
    ]
  },
  ne: {
    hi: 'नमस्ते {name},',
    sign: 'तपाईंका लागि प्रार्थना गर्दै,<br>डा. सन्तोष शर्मा<br>Eternal Word Ministry',
    stepLabel: 'यस हप्ताको तपाईंको कदम:',
    unsub: 'यी इमेलहरू चाहिँदैन? <a href="{url}">यहाँ थिचेर रोक्नुहोस्</a>।',
    mnl: 'हरेक सोमबार राति <a href="' + LINKS.facebook + '">Facebook</a>, <a href="' + LINKS.youtube + '">YouTube</a> र TikTok मा प्रत्यक्ष हुने <b>Monday Night Leadership</b> मा तपाईंलाई निम्तो छ।',
    coach: '<b>अर्को कदमका लागि सहयोग चाहिन्छ?</b> म Maxwell Certified Coach हुँ, र छोटो व्यक्तिगत कलमा तपाईंको नतिजाबारे तपाईंसँग कुरा गर्न पाउँदा मलाई खुसी लाग्नेछ। <a href="{coachUrl}">कोचिङ कल बुक गर्नुहोस्</a>, वा यो इमेलको जवाफ दिनुहोस्।',
    workshop: '<b>तपाईंको मण्डली वा टोलीका लागि:</b> तपाईंले आफ्नो मण्डली वा टोलीका लागि Kingdom Fit हेर्दै हुनुहुन्छ भन्नुभयो। म आधा दिनको <b>Right People, Right Places</b> कार्यशाला चलाउँछु, जसले पूरै टोलीलाई हरेक व्यक्ति कहाँ सुहाउँछ भनी देख्न मद्दत गर्छ। यो अङ्ग्रेजी, नेपाली वा हिन्दीमा उपलब्ध छ। मितिबारे कुरा गर्न <a href="{workshopUrl}">WhatsApp मा सन्देश पठाउनुहोस्</a> वा यो इमेलको जवाफ दिनुहोस्।',
    book: '<b>तपाईंको वृद्धिका लागि एउटा पुस्तक:</b> मैले लेखेको <i>{bookTitle}</i> (अङ्ग्रेजीमा) पुस्तकले तपाईंलाई {bookWhyBare} मद्दत गर्छ। <a href="{bookUrl}">Amazon मा हेर्नुहोस्</a>',
    stages: [
      { subject: '{name}, तपाईंको Kingdom Fit नतिजा: {pillar}',
        body: ['Kingdom Fit पूरा गर्नुभएकोमा धन्यवाद। तपाईंको नतिजाअनुसार तपाईं <b>{pillar}</b> हुनुहुन्छ, र तपाईंको दोस्रो बल <b>{secondary}</b> हो। परमेश्वरले तपाईंलाई जानीजानी यसरी बनाउनुभएको हो, र उहाँले तपाईंभित्र राख्नुभएको कुराको तपाईंको मण्डलीलाई खाँचो छ।',
               'तपाईंको विस्तृत मार्गदर्शन (अङ्ग्रेजीमा): <a href="{guide}">{pillarEn} Guide</a><br>३० दिने डायरीका पानाहरू (अङ्ग्रेजीमा): <a href="' + LINKS.journal + '">30-Day Growth Journal</a>',
               '{STEP}',
               'यसै हप्ता आफ्नो नतिजा आफ्नो पास्टरलाई देखाउनुहोस् र सोध्नुहोस्: <i>{q}</i> यो छोटो मार्गदर्शन (अङ्ग्रेजीमा) ले मद्दत गर्न सक्छ: <a href="' + LINKS.pastor + '">Talking With Your Pastor</a>',
               '{OFFER}',
               'आउँदो ३० दिनसम्म म तपाईंलाई हरेक हप्ता एउटा छोटो इमेल पठाउनेछु।'] },
      { subject: 'हप्ता २: तपाईंको अर्को कदम, {name}',
        body: ['Kingdom Fit पूरा गरेको एक हप्ता भयो। तपाईंको पहिलो कदम कस्तो रह्यो? आफ्नो बारेमा तपाईंले याद गरेको एउटा कुरा लेख्नुहोस्।',
               '{STEP}',
               'विश्वासयोग्य भएर चालिएका साना कदमहरूले बलियो अगुवा बनाउँछन् (लूका १६:१०)।',
               '{BOOK}',
               'तपाईं जुनसुकै बेला यो इमेलको जवाफ दिन सक्नुहुन्छ। म हरेक सन्देश पढ्छु।'] },
      { subject: 'आधा बाटो पार भयो, {name}',
        body: ['तपाईंको ३० दिनको आधा बाटो पार भयो! के तपाईंले आफ्नो पास्टरसँग कुरा गर्नुभयो? गर्नुभएको छैन भने यो मार्गदर्शन (अङ्ग्रेजीमा) ले मद्दत गर्छ: <a href="' + LINKS.pastor + '">Talking With Your Pastor</a>',
               '{STEP}',
               'अघि बढिरहनुहोस्। परमेश्वरले सुरु गर्नुभएको काम उहाँ नै पूरा गर्नुहुन्छ (फिलिप्पी १:६)।',
               '{MNL}'] },
      { subject: 'अन्तिम हप्ता: अब यसलाई सेवामा लगाउनुहोस्',
        body: ['यो हप्ता तपाईंको वृद्धि सेवामा बदलिने हप्ता हो।',
               '{STEP}',
               '{OFFER}'] },
      { subject: 'बधाई छ, {name}! तपाईंले ३० दिन पूरा गर्नुभयो',
        body: ['तपाईंले ३० दिने यात्रा पूरा गर्नुभयो। बधाई छ! केही समय निकालेर आफूले लेखेका कुराहरू फेरि पढ्नुहोस् र परमेश्वरले देखाउनुभएका कुराहरूका लागि उहाँलाई धन्यवाद दिनुहोस्।',
               'परमेश्वरले तपाईंमा ल्याउँदै हुनुभएको वृद्धि: <i>{maturity}</i>',
               '<b>अबका कदमहरू:</b><br>• आफ्नो पास्टरको आशीर्वादसहित आउँदो तीन महिनाका लागि सेवा गर्ने एउटा ठाउँ रोज्नुहोस्।<br>• <i>{bookTitle}</i> (अङ्ग्रेजीमा) पुस्तक पढ्नुहोस्; यसले तपाईंलाई {bookWhyBare} मद्दत गर्छ। <a href="{bookUrl}">Amazon मा हेर्नुहोस्</a><br>• {MNL}<br>• थप स्रोतहरू (अङ्ग्रेजीमा): <a href="' + LINKS.nextSteps + '">Next Steps &amp; Resources</a>',
               '{COACH}',
               'तपाईं मण्डली वा सेवकाई टोलीको अगुवा हुनुहुन्छ भने म तपाईंको मण्डलीमा <b>Right People, Right Places</b> कार्यशाला लिएर आउन चाहन्छु। <a href="{workshopUrl}">WhatsApp मा सन्देश पठाउनुहोस्</a> वा यो इमेलको जवाफ दिनुहोस्।'] }
    ]
  },
  hi: {
    hi: 'नमस्ते {name},',
    sign: 'आपके लिए प्रार्थना करते हुए,<br>डॉ. संतोष शर्मा<br>Eternal Word Ministry',
    stepLabel: 'इस सप्ताह आपका कदम:',
    unsub: 'ये ईमेल नहीं चाहिए? <a href="{url}">यहाँ क्लिक करके बंद करें</a>।',
    mnl: 'हर सोमवार रात <a href="' + LINKS.facebook + '">Facebook</a>, <a href="' + LINKS.youtube + '">YouTube</a> और TikTok पर लाइव होने वाले <b>Monday Night Leadership</b> में आपको आमंत्रित किया जाता है।',
    coach: '<b>अगले कदम के लिए मदद चाहिए?</b> मैं Maxwell Certified Coach हूँ, और एक छोटी व्यक्तिगत कॉल पर आपके परिणाम के बारे में आपसे बात करके मुझे खुशी होगी। <a href="{coachUrl}">कोचिंग कॉल बुक करें</a>, या इस ईमेल का जवाब दें।',
    workshop: '<b>आपकी कलीसिया या टीम के लिए:</b> आपने बताया कि आप अपनी कलीसिया या टीम के लिए Kingdom Fit देख रहे हैं। मैं आधे दिन की <b>Right People, Right Places</b> कार्यशाला चलाता हूँ, जो पूरी टीम को यह देखने में मदद करती है कि हर व्यक्ति कहाँ सही बैठता है। यह अंग्रेज़ी, नेपाली या हिंदी में उपलब्ध है। तारीखों पर बात करने के लिए <a href="{workshopUrl}">WhatsApp पर संदेश भेजें</a> या इस ईमेल का जवाब दें।',
    book: '<b>आपकी बढ़ोतरी के लिए एक पुस्तक:</b> मेरी लिखी पुस्तक <i>{bookTitle}</i> (अंग्रेज़ी में) पढ़ें, {bookWhy} <a href="{bookUrl}">Amazon पर देखें</a>',
    stages: [
      { subject: '{name}, आपका Kingdom Fit परिणाम: {pillar}',
        body: ['Kingdom Fit पूरा करने के लिए धन्यवाद। आपके परिणाम के अनुसार आप <b>{pillar}</b> हैं, और आपकी दूसरी ताकत <b>{secondary}</b> है। परमेश्वर ने आपको जानबूझकर ऐसा बनाया है, और आपकी कलीसिया को उस चीज़ की ज़रूरत है जो उसने आपमें रखी है।',
               'आपकी विस्तृत मार्गदर्शिका (अंग्रेज़ी में): <a href="{guide}">{pillarEn} Guide</a><br>30-दिवसीय डायरी के पन्ने (अंग्रेज़ी में): <a href="' + LINKS.journal + '">30-Day Growth Journal</a>',
               '{STEP}',
               'इसी सप्ताह अपना परिणाम अपने पास्टर को दिखाएँ और पूछें: <i>{q}</i> यह छोटी मार्गदर्शिका (अंग्रेज़ी में) मदद कर सकती है: <a href="' + LINKS.pastor + '">Talking With Your Pastor</a>',
               '{OFFER}',
               'अगले 30 दिनों तक मैं आपको हर सप्ताह एक छोटा ईमेल भेजूँगा।'] },
      { subject: 'सप्ताह 2: आपका अगला कदम, {name}',
        body: ['Kingdom Fit पूरा किए एक सप्ताह हो गया है। आपका पहला कदम कैसा रहा? अपने बारे में आपने जो एक बात देखी, उसे लिख लें।',
               '{STEP}',
               'विश्वासयोग्यता से उठाए गए छोटे कदम एक मज़बूत अगुवा बनाते हैं (लूका 16:10)।',
               '{BOOK}',
               'आप कभी भी इस ईमेल का जवाब दे सकते हैं। मैं हर संदेश पढ़ता हूँ।'] },
      { subject: 'आधा रास्ता पूरा, {name}',
        body: ['आपके 30 दिनों का आधा रास्ता पूरा हो गया! क्या आपने अपने पास्टर से बात की? यदि नहीं, तो यह मार्गदर्शिका (अंग्रेज़ी में) मदद करेगी: <a href="' + LINKS.pastor + '">Talking With Your Pastor</a>',
               '{STEP}',
               'आगे बढ़ते रहें। जो काम परमेश्वर ने शुरू किया है, उसे वही पूरा करेगा (फिलिप्पियों 1:6)।',
               '{MNL}'] },
      { subject: 'अंतिम सप्ताह: अब इसे सेवा में लगाएँ',
        body: ['यह वह सप्ताह है जब आपकी बढ़ोतरी सेवा में बदलती है।',
               '{STEP}',
               '{OFFER}'] },
      { subject: 'बधाई हो, {name}! आपने 30 दिन पूरे किए',
        body: ['आपने 30-दिवसीय यात्रा पूरी कर ली है। बधाई हो! कुछ समय निकालकर जो आपने लिखा है उसे फिर से पढ़ें, और परमेश्वर ने जो दिखाया उसके लिए उसका धन्यवाद करें।',
               'परमेश्वर आपमें जो बढ़ोतरी ला रहा है: <i>{maturity}</i>',
               '<b>आगे के कदम:</b><br>• अपने पास्टर के आशीर्वाद के साथ अगले तीन महीनों के लिए सेवा का एक स्थान चुनें।<br>• <i>{bookTitle}</i> पुस्तक (अंग्रेज़ी में) पढ़ें, {bookWhy} <a href="{bookUrl}">Amazon पर देखें</a><br>• {MNL}<br>• और संसाधन (अंग्रेज़ी में): <a href="' + LINKS.nextSteps + '">Next Steps &amp; Resources</a>',
               '{COACH}',
               'यदि आप किसी कलीसिया या सेवकाई टीम के अगुवे हैं, तो मैं आपकी कलीसिया में <b>Right People, Right Places</b> कार्यशाला लाना चाहूँगा। <a href="{workshopUrl}">WhatsApp पर संदेश भेजें</a> या इस ईमेल का जवाब दें।'] }
    ]
  }
};

// ===========================================================================
// 1. Receive a finished assessment
// ===========================================================================
function doPost(e) {
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    if (!e || !e.postData || !e.postData.contents) return jsonResponse({ ok: false, error: 'No data received.' });
    let data;
    try { data = JSON.parse(e.postData.contents); } catch (parseErr) { return jsonResponse({ ok: false, error: 'Invalid JSON.' }); }
    if (data.type === 'interest') return handleInterest(data, lock);
    if (data.type === 'results') return handleResults(data, lock);

    const email = cleanText(data.email).toLowerCase().slice(0, 120);
    const record = {
      name: cleanText(data.name) || 'Anonymous',
      church: cleanText(data.church),
      goal: cleanText(data.goal),
      goalKey: cleanText(data.goalKey),
      lang: normLang(cleanText(data.lang)),
      primary: cleanText(data.primary),
      secondary: cleanText(data.secondary),
      scores: cleanText(data.scores),
      email: isValidEmail(email) ? email : '',
      phone: cleanText(data.phone).replace(/[^0-9+\-\s()]/g, '').slice(0, 30),
      consent: String(data.consent) === 'Yes' ? 'Yes' : 'No',
      source: cleanText(data.source).slice(0, 60)
    };
    if (!record.primary) return jsonResponse({ ok: false, error: 'Missing primary pillar.' });

    locked = lock.tryLock(20000);
    if (!locked) return jsonResponse({ ok: false, error: 'Busy. Please try again.' });

    const sheet = getCompletionsSheet();
    const timestamp = new Date();
    const contactId = cleanId(data.id) || Utilities.getUuid();
    sheet.appendRow([
      timestamp, safeCell(record.name), safeCell(record.church), safeCell(record.goal), record.lang,
      safeCell(record.primary), safeCell(record.secondary), safeCell(record.scores),
      safeCell(record.email), safeCell(record.phone), record.consent, contactId, '', '', '', '', '', safeCell(record.source)
    ]);
    const row = sheet.getLastRow();
    lock.releaseLock();
    locked = false;

    // Day 0 welcome email
    let welcome = 'Not sent (no email or no consent)';
    if (record.email && record.consent === 'Yes') {
      try {
        sendStageEmail(record, contactId, 0);
        sheet.getRange(row, COL.STAGE, 1, 2).setValues([[0, new Date()]]);
        welcome = 'Sent to ' + record.email;
      } catch (mailErr) {
        welcome = 'Failed: ' + mailErr;
        console.error('Welcome email error: ' + mailErr);
      }
    } else if (record.email) {
      // Gave an email but not the 30-day box: send a one-time copy of their results.
      try {
        if (resultsEmailAllowed(contactId, record.email)) {
          sendResultsEmail(record);
          welcome = 'Results email sent to ' + record.email + ' (no 30-day emails)';
        } else welcome = 'Results email skipped (limit reached)';
      } catch (mailErr) {
        welcome = 'Results email failed: ' + mailErr;
        console.error('Results email error: ' + mailErr);
      }
    }

    // Pastors / team leaders = instant alert (hot lead). Everyone else goes in the daily summary,
    // which keeps the Gmail daily sending limit free for the people taking the assessment.
    if (isLeaderGoal(record.goal, record.goalKey)) sendAlertEmail(record, timestamp, sheet, welcome);
    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('Kingdom Fit doPost error: ' + err);
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    if (locked) lock.releaseLock();
  }
}

// ===========================================================================
// 1b. "Go Deeper" request from the results page
// ===========================================================================
function handleInterest(data, lock) {
  let locked = false;
  try {
    const email = cleanText(data.email).toLowerCase().slice(0, 120);
    const rec = {
      id: cleanId(data.id) || Utilities.getUuid(),
      name: cleanText(data.name) || 'Anonymous',
      church: cleanText(data.church),
      lang: normLang(cleanText(data.lang)),
      primary: cleanText(data.primary),
      secondary: cleanText(data.secondary),
      email: isValidEmail(email) ? email : '',
      phone: cleanText(data.phone).replace(/[^0-9+\-\s()]/g, '').slice(0, 30),
      consent: String(data.consent) === 'Yes' ? 'Yes' : 'No',
      interests: cleanText(data.interests).slice(0, 200),
      message: cleanText(data.message).slice(0, 600)
    };
    if (!rec.email && !rec.phone) return jsonResponse({ ok: false, error: 'No contact details.' });

    locked = lock.tryLock(20000);
    if (!locked) return jsonResponse({ ok: false, error: 'Busy. Please try again.' });
    const sheet = getCompletionsSheet();
    let row = findRowById(sheet, rec.id);
    if (!row) {
      // The first message did not arrive: save the person as a new row.
      sheet.appendRow([new Date(), safeCell(rec.name), safeCell(rec.church), '', rec.lang, safeCell(rec.primary),
        safeCell(rec.secondary), '', '', '', 'No', rec.id, '', '', '', '', '']);
      row = sheet.getLastRow();
    }
    const cur = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
    if (rec.email) sheet.getRange(row, COL.EMAIL).setValue(safeCell(rec.email));
    if (rec.phone) sheet.getRange(row, COL.PHONE).setValue(safeCell(rec.phone));
    const oldInterests = String(cur[COL.INTERESTS - 1] || '');
    sheet.getRange(row, COL.INTERESTS).setValue(safeCell(oldInterests ? oldInterests + ' | ' + rec.interests : rec.interests));
    if (rec.message) sheet.getRange(row, COL.MESSAGE).setValue(safeCell(rec.message));

    // Start the 30-day emails if they asked and have not started yet.
    let welcome = 'Not requested';
    const finalEmail = rec.email || String(cur[COL.EMAIL - 1] || '');
    const stageEmpty = cur[COL.STAGE - 1] === '' || cur[COL.STAGE - 1] === null;
    if (rec.consent === 'Yes') {
      sheet.getRange(row, COL.CONSENT).setValue('Yes');
      if (!finalEmail) welcome = 'Requested, but no email given';
      else if (cur[COL.UNSUB - 1]) welcome = 'Requested, but this person had unsubscribed';
      else if (!stageEmpty) welcome = 'Already receiving the 30-day emails';
      else {
        try {
          sendStageEmail({ name: rec.name, lang: rec.lang, goal: String(cur[3] || ''), primary: rec.primary, secondary: rec.secondary, email: finalEmail }, rec.id, 0);
          sheet.getRange(row, COL.STAGE, 1, 2).setValues([[0, new Date()]]);
          welcome = 'Sent to ' + finalEmail;
        } catch (mailErr) { welcome = 'Failed: ' + mailErr; }
      }
    }
    lock.releaseLock();
    locked = false;

    // A request for only the 30-day emails shows up in the daily summary instead of a separate alert.
    const onlyEmails = /^\s*30-day emails\s*$/i.test(String(rec.interests || '')) && !rec.message;
    if (!onlyEmails) sendInterestAlert(rec, welcome, sheet);
    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('Kingdom Fit interest error: ' + err);
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    if (locked) lock.releaseLock();
  }
}

// ===========================================================================
// 1c. "Email me my results" from the results page
// ===========================================================================
function handleResults(data, lock) {
  let locked = false;
  try {
    const email = cleanText(data.email).toLowerCase().slice(0, 120);
    const rec = {
      id: cleanId(data.id) || Utilities.getUuid(),
      name: cleanText(data.name) || 'Anonymous',
      church: cleanText(data.church),
      lang: normLang(cleanText(data.lang)),
      primary: cleanText(data.primary),
      secondary: cleanText(data.secondary),
      scores: cleanText(data.scores),
      email: isValidEmail(email) ? email : ''
    };
    if (!rec.email) return jsonResponse({ ok: false, error: 'No valid email.' });
    if (!KF[rec.primary]) return jsonResponse({ ok: false, error: 'Unknown pillar.' });
    if (!resultsEmailAllowed(rec.id, rec.email)) return jsonResponse({ ok: false, error: 'Limit reached. Please try again later.' });

    sendResultsEmail(rec);

    // Note it on the person's row (add the email if the row has none).
    locked = lock.tryLock(20000);
    if (locked) {
      const sheet = getCompletionsSheet();
      let row = findRowById(sheet, rec.id);
      if (!row) {
        sheet.appendRow([new Date(), safeCell(rec.name), safeCell(rec.church), '', rec.lang, safeCell(rec.primary),
          safeCell(rec.secondary), safeCell(rec.scores), safeCell(rec.email), '', 'No', rec.id, '', '', '', '', '']);
        row = sheet.getLastRow();
      }
      const cur = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
      if (!cur[COL.EMAIL - 1]) sheet.getRange(row, COL.EMAIL).setValue(safeCell(rec.email));
      const oldInterests = String(cur[COL.INTERESTS - 1] || '');
      const note = 'Results emailed to ' + rec.email;
      sheet.getRange(row, COL.INTERESTS).setValue(safeCell(oldInterests ? oldInterests + ' | ' + note : note));
    }
    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('Kingdom Fit results email error: ' + err);
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    if (locked) lock.releaseLock();
  }
}

/** At most 3 results emails per person and per address in 6 hours. */
function resultsEmailAllowed(id, email) {
  const cache = CacheService.getScriptCache();
  const keys = ['kfr-id-' + String(id).slice(0, 60), 'kfr-em-' + Utilities.base64EncodeWebSafe(String(email)).slice(0, 200)];
  const counts = keys.map(function (k) { return parseInt(cache.get(k) || '0', 10); });
  if (counts[0] >= 3 || counts[1] >= 3) return false;
  keys.forEach(function (k, i) { cache.put(k, String(counts[i] + 1), 21600); });
  return true;
}

// Wording for the one-time results email.
const RT = {
  en: {
    subject: 'Your Kingdom Fit results: {pillar}',
    intro: 'Thank you for taking Kingdom Fit. Here are your results to keep. God made you this way on purpose, and your church needs what He put in you.',
    main: 'Main pillar', second: 'Second strength', scores: 'Your scores',
    growth: '<b>The growth God is building in you:</b> <i>{maturity}</i>',
    stepLabel: 'Your first step this week:',
    guides: '<b>Your free guides:</b>',
    pastor: 'Share your result with your pastor and ask: <i>{q}</i>',
    again: 'You can take Kingdom Fit again anytime here: <a href="' + LINKS.app + '">eternalwordministry.com/kingdom-fit</a>',
    reply: 'You can reply to this email anytime. I read every message.'
  },
  ne: {
    subject: 'तपाईंको Kingdom Fit नतिजा: {pillar}',
    intro: 'Kingdom Fit गर्नुभएकोमा धन्यवाद। तपाईंको नतिजा तल छ, यसलाई सुरक्षित राख्नुहोस्। परमेश्वरले तपाईंलाई जानीजानी यसरी बनाउनुभएको हो, र उहाँले तपाईंमा राख्नुभएको कुरा तपाईंको मण्डलीलाई चाहिन्छ।',
    main: 'मुख्य क्षेत्र', second: 'सहायक क्षेत्र', scores: 'तपाईंको अङ्क',
    growth: '<b>परमेश्वरले तपाईंलाई यसरी बढाउँदै हुनुहुन्छ:</b> <i>{maturity}</i>',
    stepLabel: 'यस हप्ताको तपाईंको पहिलो कदम:',
    guides: '<b>तपाईंका निःशुल्क मार्गदर्शनहरू (अङ्ग्रेजीमा):</b>',
    pastor: 'आफ्नो नतिजा आफ्नो पास्टरसँग बाँड्नुहोस् र सोध्नुहोस्: <i>{q}</i>',
    again: 'तपाईं जुनसुकै बेला यहाँ फेरि Kingdom Fit गर्न सक्नुहुन्छ: <a href="' + LINKS.app + '">eternalwordministry.com/kingdom-fit</a>',
    reply: 'तपाईं जुनसुकै बेला यो इमेलको जवाफ दिन सक्नुहुन्छ। म हरेक सन्देश पढ्छु।'
  },
  hi: {
    subject: 'आपका Kingdom Fit परिणाम: {pillar}',
    intro: 'Kingdom Fit करने के लिए धन्यवाद। आपका परिणाम नीचे है, इसे संभालकर रखें। परमेश्वर ने आपको जानबूझकर ऐसा बनाया है, और उसने जो आप में रखा है, उसकी आपकी कलीसिया को ज़रूरत है।',
    main: 'मुख्य स्तंभ', second: 'सहायक स्तंभ', scores: 'आपके अंक',
    growth: '<b>परमेश्वर आपको इस तरह बढ़ा रहा है:</b> <i>{maturity}</i>',
    stepLabel: 'इस सप्ताह आपका पहला कदम:',
    guides: '<b>आपकी मुफ़्त मार्गदर्शिकाएँ (अंग्रेज़ी में):</b>',
    pastor: 'अपना परिणाम अपने पास्टर के साथ साझा करें और पूछें: <i>{q}</i>',
    again: 'आप कभी भी यहाँ फिर से Kingdom Fit कर सकते हैं: <a href="' + LINKS.app + '">eternalwordministry.com/kingdom-fit</a>',
    reply: 'आप कभी भी इस ईमेल का जवाब दे सकते हैं। मैं हर संदेश पढ़ता हूँ।'
  }
};

/** Fills the links in a coaching, workshop or book line for one person. */
function offerLine(text, lang, record) {
  const p = KF[record.primary];
  const book = bookFor(record.primary);
  return text
    .replace(/\{coachUrl\}/g, coachLink(lang, p ? p.name[lang] : record.primary))
    .replace(/\{workshopUrl\}/g, workshopLink(lang))
    .replace(/\{bookTitle\}/g, escapeHtml(book.title))
    .replace(/\{bookUrl\}/g, book.url)
    .replace(/\{bookWhyBare\}/g, escapeHtml(String(BOOK_WHY[lang][record.primary] || '').replace(/[।.]\s*$/, '')))
    .replace(/\{bookWhy\}/g, escapeHtml(BOOK_WHY[lang][record.primary] || ''));
}

/** Sends one copy of the person's results (not part of the 30-day series). */
function sendResultsEmail(record) {
  const lang = RT[record.lang] ? record.lang : 'en';
  const r = RT[lang];
  const t = T[lang];
  const p = KF[record.primary];
  if (!p) throw new Error('Unknown pillar: ' + record.primary);
  const sec = KF[record.secondary];
  const firstName = (record.name && record.name !== 'Anonymous') ? record.name.split(' ')[0] : (lang === 'en' ? 'friend' : '');

  // Score bars, e.g. "Builder: 5, Shepherd: 0, ..."
  const order = ['Builder', 'Shepherd', 'Mobilizer', 'Communicator'];
  const nums = {}; let total = 0;
  order.forEach(function (k) {
    const m = String(record.scores || '').match(new RegExp(k + ':\\s*(\\d+)'));
    nums[k] = m ? parseInt(m[1], 10) : 0; total += nums[k];
  });
  const bars = total ? order.map(function (k) {
    const pct = Math.round(nums[k] / total * 100);
    return '<tr><td style="padding:3px 8px 3px 0;font-size:13px;white-space:nowrap;">' + escapeHtml(KF[k].name[lang]) + '</td>' +
      '<td style="padding:3px 0;width:100%;"><div style="background:#e2e8f0;border-radius:4px;height:10px;"><div style="background:#1e3a5f;border-radius:4px;height:10px;width:' + pct + '%;"></div></div></td>' +
      '<td style="padding:3px 0 3px 8px;font-size:13px;white-space:nowrap;">' + nums[k] + '/' + total + '</td></tr>';
  }).join('') : '';

  const result =
    '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:14px 16px;">' +
    '<div style="font-size:13px;color:#64748b;">' + r.main + '</div>' +
    '<div style="font-size:20px;font-weight:bold;color:#1e3a5f;margin-bottom:6px;">' + escapeHtml(p.name[lang]) + '</div>' +
    (sec ? '<div style="font-size:13px;color:#64748b;">' + r.second + ': <b style="color:#1e293b;">' + escapeHtml(sec.name[lang]) + '</b></div>' : '') +
    (bars ? '<div style="font-size:13px;color:#64748b;margin-top:10px;">' + r.scores + '</div><table style="width:100%;border-collapse:collapse;">' + bars + '</table>' : '') +
    '</div>';
  const step = '<div style="background:#fef3c7;border-left:4px solid #d97706;padding:10px 14px;border-radius:6px;"><b>' + r.stepLabel + '</b><br>' + escapeHtml(p.weeks[lang][0]) + '</div>';
  const guides = r.guides + '<br>• <a href="' + LINKS.guide[record.primary] + '">' + escapeHtml(p.name.en) + ' Guide</a>' +
    '<br>• <a href="' + LINKS.journal + '">30-Day Growth Journal</a>' +
    '<br>• <a href="' + LINKS.pastor + '">Talking With Your Pastor</a>' +
    '<br>• <a href="' + LINKS.nextSteps + '">Next Steps and Resources</a>';

  const blocks = [
    r.intro, result,
    r.growth.replace('{maturity}', escapeHtml(p.maturity[lang])),
    step, guides,
    r.pastor.replace('{q}', escapeHtml(KF._pastorQ[lang])),
    offerLine(t.book, lang, record),
    offerLine(isLeaderGoal(record.goal, record.goalKey) ? t.workshop : t.coach, lang, record),
    t.mnl, r.again, r.reply
  ];
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:15px;color:#1e293b;max-width:560px;">' +
    '<div style="color:#d97706;font-size:12px;font-weight:bold;letter-spacing:1px;margin-bottom:12px;">ETERNAL WORD MINISTRY • KINGDOM FIT</div>' +
    '<p style="margin:0 0 14px;">' + t.hi.replace(/\{name\}/g, escapeHtml(firstName)) + '</p>' +
    blocks.map(function (b) { return /^<div/.test(b) ? '<div style="margin:0 0 14px;">' + b + '</div>' : '<p style="margin:0 0 14px;line-height:1.55;">' + b + '</p>'; }).join('') +
    '<p style="margin:18px 0 0;">' + t.sign + '</p>' +
    '<hr style="border:none;border-top:1px solid #e2e8f0;margin:22px 0 10px;">' +
    '<p style="font-size:12px;color:#64748b;margin:0;">Eternal Word Ministry • eternalwordministry.com • WhatsApp (605) 323-5933</p></div>';

  const plainLines = [t.hi.replace(/\{name\}/g, firstName), '', r.intro, '',
    r.main + ': ' + p.name[lang], sec ? r.second + ': ' + sec.name[lang] : '',
    total ? r.scores + ': ' + order.map(function (k) { return KF[k].name[lang] + ' ' + nums[k] + '/' + total; }).join(', ') : '', ''];
  const plain = plainLines.join('\n') + '\n' + blocks.slice(2).join('\n\n')
    .replace(/<br\s*\/?>/g, '\n').replace(/<\/div>/g, '\n').replace(/<a href="([^"]+)">([^<]+)<\/a>/g, '$2 ($1)')
    .replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"') +
    '\n\n' + t.sign.replace(/<br\s*\/?>/g, '\n');

  const subject = r.subject.replace('{pillar}', p.name[lang]);
  MailApp.sendEmail({ to: record.email, subject: subject, body: plain, htmlBody: html, name: SENDER_NAME, replyTo: ALERT_EMAIL });
}

function findRowById(sheet, id) {
  const last = sheet.getLastRow();
  if (last < 2 || !id) return 0;
  const ids = sheet.getRange(2, COL.ID, last - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(id)) return i + 2;
  }
  return 0;
}

/** Emails you each "Go Deeper" request so you can follow up quickly. */
function sendInterestAlert(rec, welcome, sheet) {
  try {
    const digits = rec.phone.replace(/[^0-9]/g, '');
    const waLink = digits.length >= 8 ? 'https://wa.me/' + digits : '';
    const rows = [
      ['Requested', rec.interests || '—'], ['Message', rec.message || '—'], ['Name', rec.name],
      ['Church / Pastor', rec.church || '—'], ['Result', rec.primary + (rec.secondary ? ' (second: ' + rec.secondary + ')' : '')],
      ['Language', LANG_NAMES[rec.lang] || rec.lang], ['Email', rec.email || '—'], ['WhatsApp', rec.phone || '—'],
      ['30-day emails', welcome]
    ];
    const htmlRows = rows.map(function (r) {
      let v = escapeHtml(r[1]);
      if (r[0] === 'WhatsApp' && waLink) v += ' &nbsp;<a href="' + waLink + '">Open WhatsApp chat</a>';
      if (r[0] === 'Email' && rec.email) v = '<a href="mailto:' + escapeHtml(rec.email) + '">' + v + '</a>';
      const hl = r[0] === 'Requested' ? 'background:#fef3c7;font-weight:bold;' : '';
      return '<tr><td style="padding:6px 12px;font-weight:bold;color:#1e3a5f;vertical-align:top;">' + r[0] + '</td><td style="padding:6px 12px;' + hl + '">' + v + '</td></tr>';
    }).join('');
    MailApp.sendEmail({
      to: ALERT_EMAIL,
      subject: 'Kingdom Fit REQUEST: ' + rec.name + ' wants ' + (rec.interests || 'more information'),
      body: rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + (waLink ? '\nWhatsApp chat: ' + waLink : '') + '\n\nSheet: ' + sheet.getParent().getUrl(),
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#1e293b;"><h2 style="color:#d97706;margin:0 0 8px;">New Kingdom Fit Request</h2>' +
        '<p style="margin:0 0 10px;">Someone asked for more after finishing Kingdom Fit. Please follow up soon.</p>' +
        '<table style="border-collapse:collapse;border:1px solid #e2e8f0;">' + htmlRows + '</table>' +
        '<p style="margin-top:14px;"><a href="' + sheet.getParent().getUrl() + '">Open the Completed Assessments sheet</a></p></div>',
      name: 'Kingdom Fit Tracker',
      replyTo: rec.email || ALERT_EMAIL
    });
  } catch (err) {
    console.error('Kingdom Fit request alert error: ' + err);
  }
}

// ===========================================================================
// 2. Daily follow-ups (Day 7, 14, 21, 30). Runs from a daily trigger.
// ===========================================================================
function sendFollowUps() {
  const sheet = getCompletionsSheet();
  const last = sheet.getLastRow();
  if (last < 2) return;
  const values = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
  const now = new Date();
  let sent = 0;

  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    const email = String(r[COL.EMAIL - 1] || '').trim();
    if (!email || r[COL.CONSENT - 1] !== 'Yes' || r[COL.UNSUB - 1]) continue;
    const stageCell = r[COL.STAGE - 1];
    if (stageCell === '' || stageCell === null) continue; // welcome never sent
    const stage = Number(stageCell);
    if (stage >= SCHEDULE.length - 1) continue; // finished
    const started = r[COL.TS - 1] instanceof Date ? r[COL.TS - 1] : new Date(r[COL.TS - 1]);
    const days = Math.floor((now - started) / 86400000);
    const next = stage + 1;
    if (days < SCHEDULE[next]) continue;

    if (MailApp.getRemainingDailyQuota() < 2) {
      console.warn('Daily email limit reached. The rest will go out tomorrow.');
      break;
    }
    const record = {
      name: String(r[COL.NAME - 1] || ''),
      lang: normLang(String(r[COL.LANG - 1] || 'en')),
      goal: String(r[3] || ''),
      primary: String(r[COL.PRIMARY - 1] || ''),
      secondary: String(r[COL.SECONDARY - 1] || ''),
      email: email
    };
    try {
      sendStageEmail(record, String(r[COL.ID - 1]), next);
      sheet.getRange(i + 2, COL.STAGE, 1, 2).setValues([[next, new Date()]]);
      sent++;
    } catch (err) {
      console.error('Follow-up error for row ' + (i + 2) + ': ' + err);
    }
  }
  console.log('Follow-up emails sent today: ' + sent);
  sendDailySummary(sheet, sent);
}

/**
 * One email a day to you: everyone who finished since the last summary, plus how many
 * follow-up emails went out. Runs at the end of sendFollowUps (same daily trigger).
 */
function sendDailySummary(sheet, followUpsSent) {
  try {
    const props = PropertiesService.getScriptProperties();
    const since = Number(props.getProperty('lastSummary') || 0) || (Date.now() - 86400000);
    const now = Date.now();
    const last = sheet.getLastRow();
    const values = last >= 2 ? sheet.getRange(2, 1, last - 1, HEADERS.length).getValues() : [];
    const fresh = values.filter(function (r) {
      const ts = r[COL.TS - 1] instanceof Date ? r[COL.TS - 1].getTime() : new Date(r[COL.TS - 1]).getTime();
      return ts > since && ts <= now && r[COL.ID - 1];
    });
    props.setProperty('lastSummary', String(now));
    if (!fresh.length && !followUpsSent) return;
    const tz = Session.getScriptTimeZone() || 'America/Chicago';
    const rowsHtml = fresh.map(function (r) {
      const digits = String(r[COL.PHONE - 1] || '').replace(/[^0-9]/g, '');
      const wa = digits.length >= 8 ? ' <a href="https://wa.me/' + digits + '">WhatsApp</a>' : '';
      const leader = isLeaderGoal(r[3], '') ? ' <b style="color:#d97706;">PASTOR / LEADER</b>' : '';
      return '<tr>' +
        '<td style="padding:6px 8px;border-top:1px solid #e2e8f0;"><b>' + escapeHtml(r[COL.NAME - 1]) + '</b>' + leader + '<br><span style="color:#64748b;">' + escapeHtml(r[2] || '') + '</span></td>' +
        '<td style="padding:6px 8px;border-top:1px solid #e2e8f0;">' + escapeHtml(r[COL.PRIMARY - 1]) + ' / ' + escapeHtml(r[COL.SECONDARY - 1]) + '<br><span style="color:#64748b;">' + escapeHtml(r[3] || '') + ' • ' + escapeHtml(LANG_NAMES[r[COL.LANG - 1]] || r[COL.LANG - 1]) + '</span></td>' +
        '<td style="padding:6px 8px;border-top:1px solid #e2e8f0;">' + escapeHtml(r[COL.EMAIL - 1] || '—') + wa + '<br><span style="color:#64748b;">30-day emails: ' + escapeHtml(r[COL.CONSENT - 1] || '') + (r[COL.INTERESTS - 1] ? ' • Asked for: ' + escapeHtml(r[COL.INTERESTS - 1]) : '') + '</span></td></tr>';
    }).join('');
    const sheetUrl = sheet.getParent().getUrl();
    const subject = 'Kingdom Fit daily summary: ' + fresh.length + ' new' + (followUpsSent ? ', ' + followUpsSent + ' follow-up emails sent' : '');
    const html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#1e293b;max-width:700px;">' +
      '<h2 style="color:#1e3a5f;margin:0 0 6px;">Kingdom Fit daily summary</h2>' +
      '<p style="margin:0 0 12px;color:#64748b;">' + Utilities.formatDate(new Date(), tz, 'EEEE, MMM d, yyyy') + ' • New people: <b>' + fresh.length + '</b> • Follow-up emails sent today: <b>' + followUpsSent + '</b> • Emails left today: ' + MailApp.getRemainingDailyQuota() + '</p>' +
      (fresh.length ? '<table style="border-collapse:collapse;width:100%;">' + rowsHtml + '</table>' : '<p>No new people since the last summary.</p>') +
      '<p style="margin-top:14px;">Requests (coaching, workshop, speaking) still come to you right away in separate emails.<br><a href="' + sheetUrl + '">Open the Completed Assessments sheet</a></p></div>';
    const plain = subject + '\n\n' + fresh.map(function (r) {
      return r[COL.NAME - 1] + ' | ' + (r[2] || '') + ' | ' + r[COL.PRIMARY - 1] + ' | ' + (r[3] || '') + ' | ' + (r[COL.EMAIL - 1] || '') + ' | ' + (r[COL.PHONE - 1] || '');
    }).join('\n') + '\n\nSheet: ' + sheetUrl;
    MailApp.sendEmail({ to: ALERT_EMAIL, subject: subject, body: plain, htmlBody: html, name: 'Kingdom Fit Tracker' });
  } catch (err) {
    console.error('Daily summary error: ' + err);
  }
}

/** Builds and sends one email of the 30-day series. */
function sendStageEmail(record, contactId, stage) {
  const lang = T[record.lang] ? record.lang : 'en';
  const t = T[lang];
  const st = t.stages[stage];
  const p = KF[record.primary];
  if (!p) throw new Error('Unknown pillar: ' + record.primary);
  const sec = KF[record.secondary];
  const firstName = (record.name && record.name !== 'Anonymous') ? record.name.split(' ')[0] : (lang === 'en' ? 'friend' : '');
  const weekIdx = Math.min(stage, 3);
  const unsubUrl = WEB_APP_URL + '?unsubscribe=' + encodeURIComponent(contactId);
  const leader = isLeaderGoal(record.goal, record.goalKey);
  const book = bookFor(record.primary);

  const fill = function (s) {
    return s
      .replace('{STEP}', '<div style="background:#fef3c7;border-left:4px solid #d97706;padding:10px 14px;border-radius:6px;"><b>' + t.stepLabel + '</b><br>' + escapeHtml(p.weeks[lang][weekIdx]) + '</div>')
      .replace('{MNL}', t.mnl)
      .replace('{OFFER}', leader ? t.workshop : t.coach)
      .replace('{COACH}', t.coach)
      .replace('{BOOK}', t.book)
      .replace(/\{coachUrl\}/g, coachLink(lang, p.name[lang]))
      .replace(/\{workshopUrl\}/g, workshopLink(lang))
      .replace(/\{bookTitle\}/g, escapeHtml(book.title))
      .replace(/\{bookUrl\}/g, book.url)
      .replace(/\{bookWhyBare\}/g, escapeHtml(String(BOOK_WHY[lang][record.primary] || '').replace(/[।.]\s*$/, '')))
      .replace(/\{bookWhy\}/g, escapeHtml(BOOK_WHY[lang][record.primary] || ''))
      .replace(/\{name\}/g, escapeHtml(firstName))
      .replace(/\{pillar\}/g, escapeHtml(p.name[lang]))
      .replace(/\{secondary\}/g, escapeHtml(sec ? sec.name[lang] : record.secondary))
      .replace(/\{guide\}/g, LINKS.guide[record.primary])
      .replace(/\{pillarEn\}/g, escapeHtml(p.name.en))
      .replace(/\{maturity\}/g, escapeHtml(p.maturity[lang]))
      .replace(/\{q\}/g, escapeHtml(KF._pastorQ[lang]));
  };

  const subject = fill(st.subject).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  const paras = st.body.map(function (b) { return '<p style="margin:0 0 14px;line-height:1.55;">' + fill(b) + '</p>'; }).join('');
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:15px;color:#1e293b;max-width:560px;">' +
    '<div style="color:#d97706;font-size:12px;font-weight:bold;letter-spacing:1px;margin-bottom:12px;">ETERNAL WORD MINISTRY • KINGDOM FIT</div>' +
    '<p style="margin:0 0 14px;">' + fill(t.hi) + '</p>' + paras +
    '<p style="margin:18px 0 0;">' + t.sign + '</p>' +
    '<hr style="border:none;border-top:1px solid #e2e8f0;margin:22px 0 10px;">' +
    '<p style="font-size:12px;color:#64748b;margin:0;">' + t.unsub.replace('{url}', unsubUrl) +
    '<br>Eternal Word Ministry • eternalwordministry.com • WhatsApp (605) 323-5933</p></div>';
  const plain = html.replace(/<br\s*\/?>/g, '\n').replace(/<\/div>|<hr[^>]*>/g, '\n\n').replace(/<\/p>/g, '\n\n').replace(/<a href="([^"]+)">([^<]+)<\/a>/g, '$2 ($1)').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');

  MailApp.sendEmail({ to: record.email, subject: subject, body: plain, htmlBody: html, name: SENDER_NAME, replyTo: ALERT_EMAIL });
}

// ===========================================================================
// 3. Unsubscribe link + simple status page
// ===========================================================================
function doGet(e) {
  const id = e && e.parameter && e.parameter.unsubscribe;
  if (!id) {
    return ContentService.createTextOutput('Kingdom Fit completion tracker is running.').setMimeType(ContentService.MimeType.TEXT);
  }
  let found = false;
  const sheet = getCompletionsSheet();
  const last = sheet.getLastRow();
  if (last >= 2) {
    const ids = sheet.getRange(2, COL.ID, last - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.getRange(i + 2, COL.UNSUB).setValue(new Date());
        found = true;
        break;
      }
    }
  }
  const msg = found
    ? '<h2>You are unsubscribed.</h2><p>You will not receive more Kingdom Fit emails.</p><p>तपाईंलाई अब Kingdom Fit इमेलहरू पठाइने छैन।</p><p>अब आपको Kingdom Fit ईमेल नहीं भेजे जाएँगे।</p>'
    : '<h2>Link not found.</h2><p>Please email SantoshSarah09@gmail.com and we will remove you by hand.</p>';
  return HtmlService.createHtmlOutput('<div style="font-family:Arial,sans-serif;max-width:520px;margin:40px auto;padding:0 16px;color:#1e293b;">' + msg + '<p>God bless you.<br>Eternal Word Ministry</p></div>')
    .setTitle('Kingdom Fit');
}

// ===========================================================================
// Setup + helpers
// ===========================================================================

/** Run once from the editor: adds the new columns and the daily trigger. */
function setupFollowUps() {
  getCompletionsSheet();
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'sendFollowUps') ScriptApp.deleteTrigger(tr);
  });
  ScriptApp.newTrigger('sendFollowUps').timeBased().everyDays(1).atHour(FOLLOW_UP_HOUR).create();
  console.log('Daily follow-up trigger created. Remaining email quota today: ' + MailApp.getRemainingDailyQuota());
}

/** Returns the Completions tab, creating it or adding any missing header cells. */
function getCompletionsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  const current = sheet.getLastColumn() > 0 ? sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0] : [];
  let changed = false;
  for (let c = 0; c < HEADERS.length; c++) {
    if (!current[c]) { sheet.getRange(1, c + 1).setValue(HEADERS[c]); changed = true; }
  }
  if (changed) {
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#1e3a5f').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/** Emails you a summary of each completed assessment. */
function sendAlertEmail(record, timestamp, sheet, welcomeStatus) {
  try {
    const tz = Session.getScriptTimeZone() || 'America/Chicago';
    const when = Utilities.formatDate(timestamp, tz, 'MMM d, yyyy h:mm a');
    const sheetUrl = sheet.getParent().getUrl();
    const digits = record.phone.replace(/[^0-9]/g, '');
    const waLink = digits.length >= 8 ? 'https://wa.me/' + digits : '';
    const rows = [
      ['Time', when], ['Name', record.name], ['Church / Pastor', record.church || '—'], ['Goal', record.goal || '—'],
      ['Language', LANG_NAMES[record.lang] || record.lang], ['Primary Pillar', record.primary], ['Secondary Pillar', record.secondary || '—'],
      ['Scores', record.scores || '—'], ['Email', record.email || '—'], ['WhatsApp', record.phone || '—'],
      ['Wants 30-day emails', record.consent], ['Welcome email', welcomeStatus]
    ];
    const htmlRows = rows.map(function (r) {
      let v = escapeHtml(r[1]);
      if (r[0] === 'WhatsApp' && waLink) v += ' &nbsp;<a href="' + waLink + '">Open WhatsApp chat</a>';
      return '<tr><td style="padding:6px 12px;font-weight:bold;color:#1e3a5f;vertical-align:top;">' + r[0] + '</td><td style="padding:6px 12px;">' + v + '</td></tr>';
    }).join('');
    MailApp.sendEmail({
      to: ALERT_EMAIL,
      subject: 'PASTOR / LEADER took Kingdom Fit: ' + record.name + (record.church ? ' (' + record.church + ')' : '') + (record.phone ? ' • WhatsApp given' : ''),
      body: rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + (waLink ? '\nWhatsApp chat: ' + waLink : '') + '\n\nSheet: ' + sheetUrl,
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#1e293b;"><h2 style="color:#1e3a5f;margin:0 0 8px;">New Kingdom Fit Completion</h2>' +
        '<table style="border-collapse:collapse;border:1px solid #e2e8f0;">' + htmlRows + '</table>' +
        '<p style="margin-top:14px;"><a href="' + sheetUrl + '">Open the Completed Assessments sheet</a></p></div>',
      name: 'Kingdom Fit Tracker'
    });
  } catch (err) {
    console.error('Kingdom Fit alert email error: ' + err);
  }
}

const LANG_NAMES = { en: 'English', ne: 'Nepali', hi: 'Hindi' };

/** Accepts 'en'/'ne'/'hi' or older labels like 'English' / 'Nepali (नेपाली)'. */
function normLang(v) {
  const s = String(v || '').toLowerCase();
  if (s === 'ne' || s.indexOf('nepali') === 0 || s.indexOf('नेपाली') >= 0) return 'ne';
  if (s === 'hi' || s.indexOf('hindi') === 0 || s.indexOf('हिन्दी') >= 0) return 'hi';
  return 'en';
}

/** Only letters, numbers and dashes; 8–60 characters. */
function cleanId(v) {
  const s = String(v || '').trim();
  return /^[A-Za-z0-9-]{8,60}$/.test(s) ? s : '';
}

function isValidEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '')); }

function cleanText(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[\r\n\t]+/g, ' ').trim().slice(0, MAX_FIELD_LENGTH);
}

/** Stops text that starts with = + - @ from running as a spreadsheet formula. */
function safeCell(value) {
  const text = String(value || '');
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Optional: preview all 5 emails in one language. They go to YOUR inbox only.
 * Change 'en' to 'ne' or 'hi' to see the other languages.
 */
function previewEmailsToMe() {
  const lang = 'en';
  sendResultsEmail({ name: 'Santosh', lang: lang, primary: 'Shepherd', secondary: 'Builder', scores: 'Builder: 3, Shepherd: 6, Mobilizer: 1, Communicator: 2', email: ALERT_EMAIL });
  for (let s = 0; s < SCHEDULE.length; s++) {
    sendStageEmail({ name: 'Santosh', lang: lang, primary: 'Shepherd', secondary: 'Builder', email: ALERT_EMAIL }, 'preview', s);
  }
}
