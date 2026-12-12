import { RiskLevel } from "./risk";
import { TacticId, TacticMatch, uniqueTactics } from "./tactics";

export type Lang = "en" | "hi";

export interface Coach {
  headline: string;
  lines: string[];
  speak: string;
}

const ADVICE: Record<TacticId, { en: string; hi: string }> = {
  otp: {
    en: "Never share the OTP. No bank, police or government office needs it.",
    hi: "ओटीपी कभी न बताएं। कोई बैंक, पुलिस या सरकारी दफ्तर इसे नहीं मांगता।",
  },
  payment: {
    en: "Do not transfer money or scan any QR code on this call.",
    hi: "इस कॉल पर पैसे ट्रांसफर न करें और कोई क्यूआर कोड स्कैन न करें।",
  },
  remote_access: {
    en: "Do not install any app or share your screen.",
    hi: "कोई ऐप इंस्टॉल न करें और अपनी स्क्रीन शेयर न करें।",
  },
  threat: {
    en: "Real police do not arrest or settle cases over a phone call.",
    hi: "असली पुलिस फोन पर गिरफ्तारी या केस नहीं निपटाती।",
  },
  authority: {
    en: "Ask for the officer's name and verify on the official website yourself.",
    hi: "अधिकारी का नाम पूछें और खुद आधिकारिक वेबसाइट पर जांच करें।",
  },
  secrecy: {
    en: "Do not keep this call secret. Tell someone you trust right now.",
    hi: "इस कॉल को छिपाएं नहीं। अभी किसी भरोसेमंद इंसान को बताएं।",
  },
  isolation: {
    en: "Do not stay alone on this call. Bring in a family member.",
    hi: "इस कॉल पर अकेले न रहें। परिवार के किसी सदस्य को पास बुलाएं।",
  },
  urgency: {
    en: "Slow down. A real office can wait while you verify.",
    hi: "जल्दबाजी न करें। असली दफ्तर जांच के लिए रुक सकता है।",
  },
  courier: {
    en: "A surprise parcel story is not proof. Check with the courier directly.",
    hi: "अचानक पार्सल की कहानी सबूत नहीं है। कूरियर से सीधे जांच करें।",
  },
  kyc: {
    en: "Do not complete KYC or unblock anything through a caller.",
    hi: "कॉलर के जरिए केवाईसी या खाता अनब्लॉक न करें।",
  },
  prize: {
    en: "You cannot win a lottery you never entered. Do not pay any fee.",
    hi: "जिस लॉटरी में भाग नहीं लिया, वह जीती नहीं जा सकती। कोई फीस न दें।",
  },
  verification: {
    en: "Do not confirm personal details until you call back on an official number.",
    hi: "आधिकारिक नंबर पर खुद कॉल करने तक व्यक्तिगत जानकारी न दें।",
  },
};

const HEADLINES: Record<RiskLevel, { en: string; hi: string }> = {
  safe: { en: "Early warning signs", hi: "शुरुआती चेतावनी संकेत" },
  suspicious: { en: "This call looks suspicious", hi: "यह कॉल संदिग्ध है" },
  high: { en: "Hang up. This is a scam script.", hi: "फोन काटें। यह ठगी की स्क्रिप्ट है।" },
};

const CORE: Record<RiskLevel, { en: string; hi: string }> = {
  safe: {
    en: "Pause. Verify this caller on an official number before you share anything.",
    hi: "रुकें। कुछ भी बांटने से पहले आधिकारिक नंबर पर कॉलर की जांच करें।",
  },
  suspicious: {
    en: "Do not share an OTP or money. Hang up and call the official number yourself.",
    hi: "ओटीपी या पैसे न दें। कॉल काटें और आधिकारिक नंबर पर खुद कॉल करें।",
  },
  high: {
    en: "Do not share an OTP or money. Hang up and call the official number yourself.",
    hi: "ओटीपी या पैसे न दें। कॉल काटें और आधिकारिक नंबर पर खुद कॉल करें।",
  },
};

export function buildCoach(matches: TacticMatch[], lang: Lang, level: RiskLevel): Coach | null {
  const tactics = uniqueTactics(matches).slice(0, 3);
  if (tactics.length === 0) return null;

  const core = CORE[level][lang];
  const advice = tactics.map((tactic) => ADVICE[tactic.id][lang]);
  const lines = [core, ...advice.filter((line) => line !== core)].slice(0, 4);

  return {
    headline: HEADLINES[level][lang],
    lines,
    speak: core,
  };
}
