import { Lang } from "./coach";

export const DEMO_DELAY_MS = 2600;
export const DEMO_CALLER_NUMBER = "+91 98765 43210";

export const DEMO_LINES: Record<Lang, string[]> = {
  en: [
    "Hello, am I speaking with Mr. Sharma? This is Inspector Verma from the CBI cyber cell.",
    "A parcel in your name was caught with drugs. A warrant has been issued for your arrest.",
    "Do not tell your family about this call. This is a confidential government case.",
    "To clear your name, share the OTP you just received and transfer 45,000 rupees to the verification account.",
    "Stay on the call and do not disconnect. This is your last warning.",
  ],
  hi: [
    "नमस्ते, मैं इंस्पेक्टर वर्मा बोल रहा हूँ, सीबीआई साइबर सेल से।",
    "आपके नाम का एक पार्सल ड्रग्स के साथ पकड़ा गया है। आपके खिलाफ वारंट जारी हुआ है।",
    "यह बात अपने परिवार को मत बताइए। यह गोपनीय सरकारी केस है।",
    "नाम साफ करने के लिए ओटीपी बताइए और 45,000 रुपये इस खाते में ट्रांसफर कीजिए।",
    "कॉल पर बने रहिए, फोन मत काटिए। यह आखिरी चेतावनी है।",
  ],
};
