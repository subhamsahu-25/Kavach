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

export interface TacticRule {
  id: TacticId;
  label: string;
  labelHi: string;
  weight: number;
  why: string;
  whyHi: string;
  patterns: RegExp[];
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
      /\botps?\b/iu,
      /one[- ]time password/iu,
      /verification code/iu,
      /share\s+(the\s+|your\s+)?(code|pin)\b/iu,
      /ओटीपी/iu,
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
      /transfer/iu,
      /\bupi\b/iu,
      /gpay/iu,
      /google pay/iu,
      /phonepe/iu,
      /paytm/iu,
      /account number/iu,
      /refund/iu,
      /₹/u,
      /rs\.?\s?\d+/iu,
      /rupees/iu,
      /रुपये/iu,
      /खाते में/iu,
      /भुगतान/iu,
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
      /anydesk/iu,
      /teamviewer/iu,
      /screen shar/iu,
      /remote access/iu,
      /install (this|the) app/iu,
      /स्क्रीन शेयर/iu,
      /ऐप इंस्टॉल/iu,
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
      /arrest/iu,
      /warrant/iu,
      /legal action/iu,
      /court case/iu,
      /police case/iu,
      /jail/iu,
      /\bfir\b/iu,
      /गिरफ्तार/iu,
      /वारंट/iu,
      /जेल/iu,
      /केस दर्ज/iu,
      /कानूनी कार्रवाई/iu,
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
      /cbi/iu,
      /cyber cell/iu,
      /police/iu,
      /customs/iu,
      /income tax/iu,
      /enforcement directorate/iu,
      /government officer/iu,
      /inspector/iu,
      /सीबीआई/iu,
      /साइबर सेल/iu,
      /पुलिस/iu,
      /इंस्पेक्टर/iu,
      /अधिकारी/iu,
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
      /do not tell/iu,
      /don'?t tell/iu,
      /mat batao/iu,
      /mat batana/iu,
      /confidential/iu,
      /\bsecret\b/iu,
      /गोपनीय/iu,
      /मत बताइए/iu,
      /मत बताना/iu,
      /किसी को मत/iu,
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
      /are you alone/iu,
      /speaking alone/iu,
      /\bakela\b/iu,
      /अकेले/iu,
      /do not (tell|involve) (your )?(family|wife|husband|son|daughter|parents)/iu,
      /family ko (mat|na)/iu,
      /परिवार को मत/iu,
      /परिवार को न/iu,
      /अपने परिवार को मत/iu,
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
      /urgent/iu,
      /immediately/iu,
      /right now/iu,
      /last warning/iu,
      /within \d+ (minutes|hours)/iu,
      /\bturant\b/iu,
      /\babhi\b/iu,
      /\bjaldi\b/iu,
      /फौरन/iu,
      /तुरंत/iu,
      /अभी/iu,
      /जल्दी/iu,
      /आखिरी चेतावनी/iu,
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
      /parcel/iu,
      /courier/iu,
      /contraband/iu,
      /drugs/iu,
      /पार्सल/iu,
      /कूरियर/iu,
      /ड्रग्स/iu,
      /पैकेज/iu,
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
      /\bkyc\b/iu,
      /pan card/iu,
      /aadhaar/iu,
      /sim (block|band)/iu,
      /account\b.{0,24}\b(block|blocked|freeze|frozen|suspend|suspended)\b/iu,
      /केवाईसी/iu,
      /आधार/iu,
      /सिम बंद/iu,
      /खाता (बंद|फ्रीज)/iu,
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
      /lottery/iu,
      /winner/iu,
      /\bprize\b/iu,
      /lucky draw/iu,
      /cashback/iu,
      /इनाम/iu,
      /लॉटरी/iu,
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
      /verify your/iu,
      /confirm your identity/iu,
      /details confirm/iu,
      /पुष्टि/iu,
      /पहचान/iu,
      /जानकारी कन्फर्म/iu,
    ],
  },
];

export const TACTIC_RULES = RULES;

export function detectTactics(text: string): TacticMatch[] {
  const matches: TacticMatch[] = [];

  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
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
          weight: rule.weight,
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

export function uniqueTactics(matches: TacticMatch[]): TacticMatch[] {
  const byId = new Map<TacticId, TacticMatch>();
  for (const match of matches) {
    const current = byId.get(match.id);
    if (!current || match.weight > current.weight) byId.set(match.id, match);
  }
  return [...byId.values()].sort((a, b) => b.weight - a.weight);
}
