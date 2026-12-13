export type TacticId =
  | "urgency"
  | "authority"
  | "secrecy"
  | "isolation"
  | "otp"
  | "payment"
  | "remote_access"
  | "threat"
  | "prize"
  | "kyc"
  | "courier"
  | "verification";

export interface TacticPattern {
  re: RegExp;
  value: number;
}

export interface TacticRule {
  id: TacticId;
  label: string;
  labelHi: string;
  weight: number;
  why: string;
  whyHi: string;
  patterns: TacticPattern[];
}

export interface TacticMatch {
  id: TacticId;
  label: string;
  labelHi: string;
  weight: number;
  text: string;
  start: number;
  end: number;
  why: string;
  whyHi: string;
}

const RULES: TacticRule[] = [
  {
    id: "otp",
    label: "OTP request",
    labelHi: "ओटीपी मांग",
    weight: 22,
    why: "No real bank or government office asks for an OTP on a call.",
    whyHi: "कोई असली बैंक या सरकारी दफ्तर कॉल पर ओटीपी नहीं मांगता।",
    patterns: [
      { re: /\botps?\b/iu, value: 22 },
      { re: /one[- ]time password/iu, value: 22 },
      { re: /verification code/iu, value: 22 },
      { re: /security code/iu, value: 22 },
      { re: /\bcvv\b/iu, value: 22 },
      { re: /upi\s+pin/iu, value: 22 },
      { re: /atm\s+pin/iu, value: 22 },
      { re: /transaction password/iu, value: 22 },
      { re: /otp\s+sharing/iu, value: 22 },
      { re: /share\s+(the\s+|your\s+)?(code|pin)\b/iu, value: 22 },
      { re: /ओटीपी/iu, value: 22 },
      { re: /सीवीवी/iu, value: 22 },
      { re: /यूपीआई पिन|एटीएम पिन/iu, value: 22 },
      { re: /वेरिफिकेशन कोड|सिक्योरिटी कोड/iu, value: 22 },
      { re: /पिन\s+(बताइए|शेयर)/iu, value: 22 },
    ],
  },
  {
    id: "payment",
    label: "Payment or transfer",
    labelHi: "पैसे या ट्रांसफर",
    weight: 20,
    why: "A demand to transfer money to clear your name is a classic scam.",
    whyHi: "नाम साफ करने के लिए पैसे ट्रांसफर करने की मांग सीधा धोखा है।",
    patterns: [
      { re: /transfer|ट्रांसफर/iu, value: 20 },
      { re: /\bupi\b/iu, value: 20 },
      { re: /gpay|google pay|phonepe|paytm/iu, value: 20 },
      { re: /account number/iu, value: 20 },
      { re: /₹/u, value: 20 },
      { re: /rs\.?\s?\d+/iu, value: 20 },
      { re: /rupees/iu, value: 20 },
      { re: /रुपये|खाते में|भुगतान/iu, value: 20 },
      { re: /safe account|verification account/iu, value: 16 },
      { re: /सेफ अकाउंट|वेरिफिकेशन अकाउंट/iu, value: 16 },
      { re: /payment request|collect request|upi refund/iu, value: 14 },
      { re: /पेमेंट रिक्वेस्ट|कलेक्ट रिक्वेस्ट|यूपीआई रिफंड/iu, value: 14 },
      { re: /transaction reversal|utr number|beneficiary/iu, value: 12 },
      { re: /ट्रांजैक्शन रिवर्सल|यूटीआर नंबर/iu, value: 12 },
      { re: /processing fee|registration fee|security deposit|clearance fee|customs duty|tax clearance|joining fee/iu, value: 12 },
      { re: /withdrawal fee|profit release/iu, value: 12 },
      { re: /प्रोसेसिंग फीस|रजिस्ट्रेशन फीस|सिक्योरिटी डिपॉजिट|क्लियरेंस फीस|कस्टम ड्यूटी|जॉइनिंग फीस|विड्रॉल फीस|प्रॉफिट रिलीज़/iu, value: 12 },
      { re: /refund/iu, value: 10 },
      { re: /रिफंड/iu, value: 10 },
      { re: /debit card|credit card|net banking|bank account/iu, value: 10 },
      { re: /बैंक खाता|खाता नंबर/iu, value: 10 },
      { re: /टैक्स/iu, value: 10 },
      { re: /scan (the\s+)?qr/iu, value: 14 },
      { re: /qr code/iu, value: 8 },
      { re: /क्यूआर स्कैन/iu, value: 14 },
      { re: /क्यूआर कोड/iu, value: 8 },
    ],
  },
  {
    id: "remote_access",
    label: "Remote access request",
    labelHi: "रिमोट एक्सेस",
    weight: 20,
    why: "Screen sharing or remote-control apps hand your phone to the caller.",
    whyHi: "स्क्रीन शेयर या रिमोट ऐप कॉलर को आपका फोन सौंप देता है।",
    patterns: [
      { re: /anydesk|teamviewer/iu, value: 20 },
      { re: /screen shar|share (your |the )?screen/iu, value: 20 },
      { re: /remote access/iu, value: 20 },
      { re: /install (this |the |any )?(app|application)|download (the )?apk/iu, value: 20 },
      { re: /\bapk\b/iu, value: 18 },
      { re: /accessibility permission/iu, value: 20 },
      { re: /device verification/iu, value: 16 },
      { re: /call forwarding|sim swap/iu, value: 20 },
      { re: /स्क्रीन शेयर/iu, value: 20 },
      { re: /रिमोट एक्सेस/iu, value: 20 },
      { re: /एनीडेस्क|टीमव्यूअर|एपीके/iu, value: 20 },
      { re: /ऐप (इंस्टॉल|डाउनलोड)/iu, value: 20 },
      { re: /डिवाइस वेरिफिकेशन/iu, value: 16 },
      { re: /कॉल फॉरवर्डिंग|सिम स्वैप/iu, value: 20 },
      { re: /परमिशन/iu, value: 14 },
    ],
  },
  {
    id: "threat",
    label: "Arrest or legal threat",
    labelHi: "गिरफ्तारी की धमकी",
    weight: 16,
    why: "Real police do not settle cases over a phone call or a transfer.",
    whyHi: "असली पुलिस फोन पर केस नहीं निपटाती या पैसे नहीं मांगती।",
    patterns: [
      { re: /arrest/iu, value: 16 },
      { re: /\bwarrant\b/iu, value: 16 },
      { re: /jail/iu, value: 16 },
      { re: /\bfir\b/iu, value: 16 },
      { re: /money laundering|illegal transaction/iu, value: 16 },
      { re: /legal action|court case|police case/iu, value: 14 },
      { re: /legal notice/iu, value: 14 },
      { re: /custody|seizure/iu, value: 14 },
      { re: /investigation/iu, value: 12 },
      { re: /\b(penalty|fine)\b/iu, value: 10 },
      { re: /गिरफ्तार/iu, value: 16 },
      { re: /वारंट/iu, value: 16 },
      { re: /जेल/iu, value: 16 },
      { re: /एफआईआर/iu, value: 16 },
      { re: /डिजिटल अरेस्ट/iu, value: 16 },
      { re: /मनी लॉन्ड्रिंग|अवैध लेनदेन/iu, value: 16 },
      { re: /हिरासत|जब्ती/iu, value: 14 },
      { re: /केस दर्ज|कानूनी (कार्रवाई|नोटिस)/iu, value: 14 },
      { re: /जांच/iu, value: 12 },
      { re: /जुर्माना/iu, value: 10 },
    ],
  },
  {
    id: "authority",
    label: "Authority impersonation",
    labelHi: "अधिकारी बनना",
    weight: 14,
    why: "Scammers name a powerful agency so you obey without checking.",
    whyHi: "धोखेबाज बड़ी एजेंसी का नाम लेते हैं ताकि आप बिना जांच किए मान लें।",
    patterns: [
      { re: /\b(cbi|cid|rbi|trai)\b|cyber cell|cyber crime/iu, value: 14 },
      { re: /enforcement directorate|customs|narcotics/iu, value: 14 },
      { re: /(?<![A-Za-z])ED(?![A-Za-z])/u, value: 14 },
      { re: /\bed\s+(officer|directorate|notice|raid|case)\b/iu, value: 14 },
      { re: /police/iu, value: 12 },
      { re: /inspector|government officer|income tax/iu, value: 12 },
      { re: /सीबीआई|सीआईडी|आरबीआई|ट्राई|ईडी/iu, value: 14 },
      { re: /साइबर (क्राइम|सेल)|कस्टम विभाग|नारकोटिक्स/iu, value: 14 },
      { re: /पुलिस/iu, value: 12 },
      { re: /इंस्पेक्टर|अधिकारी/iu, value: 12 },
    ],
  },
  {
    id: "secrecy",
    label: "Secrecy demand",
    labelHi: "गोपनीयता की मांग",
    weight: 14,
    why: "Asking you to hide the call cuts you off from people who can help.",
    whyHi: "कॉल छिपाने की मांग आपको मदद करने वालों से दूर करती है।",
    patterns: [
      { re: /do not tell|don'?t tell/iu, value: 14 },
      { re: /keep it confidential|confidential/iu, value: 14 },
      { re: /mat batao|mat batana/iu, value: 12 },
      { re: /\bsecret\b/iu, value: 8 },
      { re: /गोपनीय/iu, value: 14 },
      { re: /मत बताइए|मत बताना|किसी को मत/iu, value: 14 },
    ],
  },
  {
    id: "isolation",
    label: "Isolation attempt",
    labelHi: "अकेला करने की कोशिश",
    weight: 12,
    why: "Keeping you alone or on the line blocks a second opinion.",
    whyHi: "आपको अकेला या लाइन पर रोकना दूसरी राय लेने से रोकता है।",
    patterns: [
      { re: /are you alone|speaking alone/iu, value: 12 },
      { re: /\bakela\b/iu, value: 12 },
      { re: /do not (tell|involve) (your )?(family|wife|husband|son|daughter|parents)/iu, value: 12 },
      { re: /family ko (mat|na)/iu, value: 12 },
      { re: /don'?t (disconnect|hang up)|do not (disconnect|hang up)|stay on the (call|line)/iu, value: 12 },
      { re: /follow my instructions/iu, value: 10 },
      { re: /\bcooperate\b/iu, value: 8 },
      { re: /अकेले/iu, value: 12 },
      { re: /परिवार को (मत|न)|अपने परिवार को मत/iu, value: 12 },
      { re: /कॉल मत काटिए|फोन मत काटिए|वीडियो कॉल पर रहिए/iu, value: 12 },
      { re: /मेरी बात मानिए/iu, value: 10 },
    ],
  },
  {
    id: "urgency",
    label: "Artificial urgency",
    labelHi: "जल्दबाजी का दबाव",
    weight: 10,
    why: "A countdown stops you from checking the story with anyone else.",
    whyHi: "समय की मार धोखे को जांचने का मौका नहीं देती।",
    patterns: [
      { re: /urgent/iu, value: 10 },
      { re: /immediately/iu, value: 10 },
      { re: /right now/iu, value: 10 },
      { re: /last warning|final warning|last chance/iu, value: 10 },
      { re: /within \d+ (minutes|hours)/iu, value: 10 },
      { re: /\bturant\b|\babhi\b|\bjaldi\b/iu, value: 10 },
      { re: /\bpress\s+[19]\b/iu, value: 4 },
      { re: /फौरन|तुरंत|अभी|जल्दी|आखिरी (चेतावनी|मौका)/iu, value: 10 },
      { re: /अभी के अभी/iu, value: 10 },
      { re: /[19]\s*दबाइए/iu, value: 4 },
    ],
  },
  {
    id: "courier",
    label: "Parcel or drugs story",
    labelHi: "पार्सल या ड्रग्स कहानी",
    weight: 8,
    why: "A surprise parcel with illegal items is a scripted opening.",
    whyHi: "अवैध सामान वाला अचानक पार्सल एक तयशुदा शुरुआत है।",
    patterns: [
      { re: /parcel|courier|contraband|\bdrugs\b/iu, value: 8 },
      { re: /shipment|consignment|international parcel/iu, value: 8 },
      { re: /tracking number/iu, value: 6 },
      { re: /पार्सल|कूरियर|ड्रग्स|पैकेज/iu, value: 8 },
      { re: /शिपमेंट|इंटरनेशनल पार्सल/iu, value: 8 },
      { re: /ट्रैकिंग नंबर/iu, value: 6 },
    ],
  },
  {
    id: "kyc",
    label: "KYC or account block",
    labelHi: "केवाईसी या खाता बंद",
    weight: 8,
    why: "Threatening to block an account is used to force quick action.",
    whyHi: "खाता बंद करने की धमकी जल्दी कार्रवाई कराने के लिए दी जाती है।",
    patterns: [
      { re: /\bkyc\b/iu, value: 8 },
      { re: /re[-\s]?kyc/iu, value: 8 },
      { re: /\baadhaar\b|\bpan (card|number|details)\b/iu, value: 8 },
      { re: /(?<![A-Za-z])PAN(?![A-Za-z])/u, value: 8 },
      { re: /customer\s+id/iu, value: 6 },
      { re: /account\b.{0,24}\b(block|blocked|freeze|frozen|suspend|suspended|deactivate|deactivated)\b/iu, value: 8 },
      { re: /(blocked|frozen|suspended|deactivated)\s+(bank\s+)?account\b/iu, value: 8 },
      { re: /account\s+(verification|verify)/iu, value: 8 },
      { re: /sim\b.{0,16}\b(blocked|block|deactivat\w*|band|verification)\b/iu, value: 8 },
      { re: /(kyc|aadhaar|pan|sim)\s+(verification|verify)/iu, value: 8 },
      { re: /kyc\s+(expired|expire|pending)/iu, value: 8 },
      { re: /केवाईसी/iu, value: 8 },
      { re: /आधार/iu, value: 8 },
      { re: /पैन कार्ड/iu, value: 8 },
      { re: /खाता (सत्यापन|बंद|फ्रीज)/iu, value: 8 },
      { re: /सिम (बंद|ब्लॉक|वेरिफिकेशन)/iu, value: 8 },
      { re: /(आधार|पैन) वेरिफिकेशन/iu, value: 8 },
      { re: /अकाउंट (ब्लॉक|फ्रीज़|बंद)/iu, value: 8 },
      { re: /केवाईसी (एक्सपायर|पेंडिंग)/iu, value: 8 },
    ],
  },
  {
    id: "prize",
    label: "Prize or lottery bait",
    labelHi: "इनाम का लालच",
    weight: 6,
    why: "A prize you never entered is bait to collect details or a fee.",
    whyHi: "जो इनाम आपने नहीं जीता, वह जानकारी या फीस लेने का चारा है।",
    patterns: [
      { re: /lottery|winner|\bprize\b|lucky draw/iu, value: 6 },
      { re: /cashback|\breward\b/iu, value: 6 },
      { re: /loan approved|loan processing|cibil score|credit score/iu, value: 6 },
      { re: /insurance bonus|policy maturity|claim settlement/iu, value: 6 },
      { re: /investment|guaranteed returns|double money|daily profit/iu, value: 6 },
      { re: /trading account|demat account|cryptocurrency|bitcoin/iu, value: 6 },
      { re: /work from home|part[-\s]time job|data entry|telegram task|task completion|\bcommission\b/iu, value: 6 },
      { re: /captcha/iu, value: 4 },
      { re: /इनाम|लॉटरी|लकी ड्रॉ|इनामी राशि/iu, value: 6 },
      { re: /कैशबैक/iu, value: 6 },
      { re: /लोन अप्रूव|लोन प्रोसेसिंग|सिबिल स्कोर|क्रेडिट स्कोर/iu, value: 6 },
      { re: /इंश्योरेंस बोनस|पॉलिसी मैच्योरिटी|क्लेम सेटलमेंट/iu, value: 6 },
      { re: /इन्वेस्टमेंट|गारंटीड रिटर्न|पैसे डबल|रोज़ का मुनाफा/iu, value: 6 },
      { re: /ट्रेडिंग अकाउंट|डीमैट अकाउंट|क्रिप्टोकरेंसी|बिटकॉइन/iu, value: 6 },
      { re: /वर्क फ्रॉम होम|पार्ट टाइम जॉब|डेटा एंट्री|कैप्चा|टेलीग्राम टास्क|टास्क पूरा करना|कमीशन/iu, value: 6 },
    ],
  },
  {
    id: "verification",
    label: "Identity pressure",
    labelHi: "पहचान का दबाव",
    weight: 5,
    why: "Pressure to confirm identity quickly is used to keep you talking.",
    whyHi: "पहचान जल्दी कन्फर्म करने का दबाव आपको कॉल पर रोके रखता है।",
    patterns: [
      { re: /verify your|confirm your identity|details confirm/iu, value: 5 },
      { re: /verify (immediately|now)/iu, value: 5 },
      { re: /पुष्टि|पहचान|जानकारी कन्फर्म/iu, value: 5 },
    ],
  },
];

export const TACTIC_RULES = RULES;

export function detectTactics(text: string): TacticMatch[] {
  const matches: TacticMatch[] = [];

  for (const rule of RULES) {
    for (const { re: pattern, value } of rule.patterns) {
      const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
      const re = new RegExp(pattern.source, flags);
      let found: RegExpExecArray | null;
      while ((found = re.exec(text)) !== null) {
        if (!found[0]) {
          re.lastIndex += 1;
          continue;
        }
        matches.push({
          id: rule.id,
          label: rule.label,
          labelHi: rule.labelHi,
          weight: value,
          text: found[0],
          start: found.index,
          end: found.index + found[0].length,
          why: rule.why,
          whyHi: rule.whyHi,
        });
      }
    }
  }

  matches.sort((a, b) => a.start - b.start || b.weight - a.weight);

  const seen = new Set<string>();
  return matches.filter((match) => {
    const key = `${match.id}:${match.start}:${match.end}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function detectAcross(previous: string, text: string): TacticMatch[] {
  const own = detectTactics(text);
  const before = previous.trim();
  if (!before) return own;

  const shift = before.length + 1;
  const merged = [...own];

  for (const match of detectTactics(`${before} ${text}`)) {
    if (match.end <= shift) continue;
    const start = Math.max(0, match.start - shift);
    const end = Math.min(text.length, match.end - shift);
    if (end <= start) continue;
    if (merged.some((item) => item.id === match.id && item.start === start && item.end === end)) {
      continue;
    }
    merged.push({ ...match, start, end });
  }

  merged.sort((a, b) => a.start - b.start || b.weight - a.weight);
  return merged;
}

export function uniqueTactics(matches: TacticMatch[]): TacticMatch[] {
  const byId = new Map<TacticId, TacticMatch>();
  for (const match of matches) {
    const current = byId.get(match.id);
    if (!current || match.weight > current.weight) byId.set(match.id, match);
  }
  return [...byId.values()].sort((a, b) => b.weight - a.weight);
}
