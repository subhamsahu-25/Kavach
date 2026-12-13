"use client";

import { useEffect, useRef, useState } from "react";
import { Lang } from "@/lib/coach";
import { normalizeNumber, reportsLabel } from "@/lib/numbers";

const CONTACT_KEY = "kavach.alert.contact";

interface ActionBarProps {
  language: Lang;
  callerNumber: string;
  onCallerNumber: (value: string) => void;
  score: number;
  level: string;
  summary: string;
  advice: string;
}

export function ActionBar({
  language,
  callerNumber,
  onCallerNumber,
  score,
  level,
  summary,
  advice,
}: ActionBarProps) {
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState("");
  const [alertState, setAlertState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [alertNote, setAlertNote] = useState("");
  const [reportState, setReportState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [reportNote, setReportNote] = useState("");
  const [numberSaved, setNumberSaved] = useState(false);
  const [numberNote, setNumberNote] = useState("");
  const numberInputRef = useRef<HTMLInputElement>(null);

  const rawNational = callerNumber.startsWith("+91") ? callerNumber.slice(3) : callerNumber;
  const nationalDigits = rawNational.replace(/\D/g, "").slice(0, 10);
  const nationalDisplay = nationalDigits.length > 5 ? `${nationalDigits.slice(0, 5)} ${nationalDigits.slice(5)}` : nationalDigits;

  useEffect(() => {
    setNumberSaved(false);
    setNumberNote("");
  }, [callerNumber]);

  useEffect(() => {
    try {
      setContact(window.localStorage.getItem(CONTACT_KEY) ?? "");
    } catch {
      setContact("");
    }
  }, []);

  const sendAlert = async () => {
    const value = contact.trim();
    if (!value) return;
    setAlertState("sending");
    setAlertNote("");
    const channel = value.includes("@") ? "email" : "sms";
    try {
      const response = await fetch("/api/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, to: value, callerNumber, score, level, summary, advice }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; detail?: string };
      if (!response.ok) {
        setAlertState("failed");
        setAlertNote(
          data.error === "sms_not_configured"
            ? language === "hi"
              ? "SMS भेजने की सेटिंग नहीं है। ईमेल पता डालें।"
              : "SMS sending is not set up. Use an email address instead."
            : data.error === "mail_not_configured"
              ? language === "hi"
                ? "ईमेल भेजने की सेटिंग सर्वर पर नहीं है। BREVO_API_KEY और MAIL_FROM सेट करें।"
                : "Email sending is not set up on the server. Set BREVO_API_KEY and MAIL_FROM."
              : data.error === "bad_email" || data.error === "bad_number"
                ? language === "hi"
                  ? "ईमेल पता या नंबर ठीक नहीं लग रहा।"
                  : "That address or number does not look right."
                : data.error === "rate_limited"
                  ? language === "hi"
                    ? "बहुत बार भेजा गया। कुछ मिनट बाद आज़माएं।"
                    : "Too many alerts. Try again in a few minutes."
                  : data.detail && /no sms related addons/i.test(data.detail)
                    ? language === "hi"
                      ? "इस Brevo खाते में SMS चालू नहीं है। ईमेल पता डालें, या Brevo में SMS एक्टिवेट करें।"
                      : "SMS is not enabled on this Brevo account. Use an email address, or activate SMS in Brevo."
                    : data.detail
                      ? `${language === "hi" ? "अलर्ट नहीं भेजा जा सका: " : "Could not send the alert: "}${data.detail}`
                      : `${language === "hi" ? "अलर्ट नहीं भेजा जा सका (HTTP " : "Could not send the alert (HTTP "}${response.status}).`,
        );
        return;
      }
      try {
        window.localStorage.setItem(CONTACT_KEY, value);
      } catch {}
      setAlertState("sent");
    } catch {
      setAlertState("failed");
      setAlertNote(language === "hi" ? "अलर्ट नहीं भेजा जा सका।" : "Could not send the alert.");
    }
  };

  const reportNumber = async () => {
    const number = normalizeNumber(callerNumber);
    if (!number) {
      setReportState("failed");
      setReportNote(
        language === "hi" ? "पहले कॉलर नंबर भरें।" : "Add the caller number first.",
      );
      return;
    }
    setReportState("sending");
    setReportNote("");
    try {
      const response = await fetch("/api/numbers/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number }),
      });
      const data = (await response.json().catch(() => ({}))) as { reports?: number; error?: string };
      if (!response.ok || typeof data.reports !== "number") {
        setReportState("failed");
        const offline = data.error === "not_configured" || data.error === "db_unreachable";
        setReportNote(
          data.error === "sign_in_required"
            ? language === "hi"
              ? "सेशन खत्म हो गया। फिर से साइन इन करें।"
              : "Your session expired. Sign in again."
            : data.error === "rate_limited"
              ? language === "hi"
                ? "बहुत ज़्यादा कोशिशें। एक मिनट बाद फिर कोशिश करें।"
                : "Too many attempts. Try again in a minute."
              : offline
                ? language === "hi"
                  ? "नंबर सूची अभी ऑफ़लाइन है।"
                  : "The number list is offline right now."
                : language === "hi"
                  ? "रिपोर्ट सेव नहीं हुई।"
                  : "Could not save the report.",
        );
        return;
      }
      setReportState("sent");
      setReportNote(reportsLabel(data.reports, language));
    } catch {
      setReportState("failed");
      setReportNote(language === "hi" ? "रिपोर्ट सेव नहीं हुई।" : "Could not save the report.");
    }
  };

  const saveNumber = () => {
    if (nationalDigits.length !== 10) {
      setNumberNote(language === "hi" ? "पूरा 10 अंकों का मोबाइल नंबर भरें।" : "Enter all 10 digits of the mobile number.");
      return;
    }
    setNumberSaved(true);
    setNumberNote(language === "hi" ? "नंबर सेव हो गया।" : "Number saved.");
  };

  const editNumber = () => {
    setNumberSaved(false);
    setNumberNote("");
    numberInputRef.current?.focus();
  };

  const waDigits = normalizeNumber(contact);
  const waTarget = waDigits ? (waDigits.length === 10 ? `91${waDigits}` : waDigits) : "";
  const waLines =
    language === "hi"
      ? [
          "*कवच अलर्ट:* परिवार के फ़ोन पर एक कॉल खतरनाक लगी।",
          `*कॉलर:* ${callerNumber || "दर्ज नहीं"}`,
          `*जोखिम:* ${score}/100 (${level})`,
          summary,
          advice ? `*अगला कदम:* ${advice}` : "",
          "अभी किसी दूसरे नंबर से उन्हें कॉल करें। पैसे चले गए हों तो 1930 पर शिकायत करें।",
        ]
      : [
          "*Kavach alert:* a call on your family member's phone looked like a scam.",
          `*Caller:* ${callerNumber || "not recorded"}`,
          `*Risk:* ${score}/100 (${level})`,
          summary,
          advice ? `*Next step:* ${advice}` : "",
          "Please call them now on another number. If money has moved, report to 1930.",
        ];
  const whatsappHref = `https://wa.me/${waTarget}?text=${encodeURIComponent(waLines.filter(Boolean).join("\n"))}`;

  const actionClass =
    "flex items-center justify-center border border-transparent px-1.5 py-2 text-center leading-5 underline decoration-line-strong underline-offset-4 transition-colors hover:border-red hover:bg-red hover:text-white hover:no-underline focus-visible:border-red focus-visible:bg-red focus-visible:text-white focus-visible:no-underline focus-visible:outline-red active:border-red active:bg-red active:text-white aria-expanded:border-red aria-expanded:bg-red aria-expanded:text-white aria-expanded:no-underline disabled:pointer-events-none disabled:opacity-60";

  return (
    <section className="border-t border-dotted border-line-strong px-5 py-4" aria-label="Next actions">
      <span className="mono-label text-[15px] font-bold text-carbon underline decoration-red decoration-2 underline-offset-4">
        {language === "hi" ? "अगले कदम" : "Next actions"}
      </span>

      <div className="mt-2 grid grid-cols-2 gap-x-2 text-[14px] font-semibold">
        <button
          type="button"
          onClick={() => setOpen((previous) => !previous)}
          aria-expanded={open}
          className={actionClass}
        >
          {language === "hi" ? "परिवार को अलर्ट भेजें" : "Alert my family"}
        </button>
        <button
          type="button"
          onClick={reportNumber}
          disabled={reportState === "sending" || reportState === "sent"}
          className={actionClass}
        >
          {reportState === "sent"
            ? language === "hi"
              ? "रिपोर्ट दर्ज"
              : "Number reported"
            : reportState === "sending"
              ? language === "hi"
                ? "रिपोर्ट हो रही है…"
                : "Reporting…"
              : language === "hi"
                ? "यह नंबर रिपोर्ट करें"
                : "Report this number"}
        </button>
      </div>

      {open ? (
        <div className="mt-3">
          <input
            type="text"
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            placeholder="name@example.com"
            aria-label="Trusted email"
            className="block w-full border border-line-strong bg-slip px-2 py-1.5 text-[14px]"
          />
          <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={sendAlert}
                disabled={alertState === "sending" || !contact.trim()}
                className="flex-1 border border-ink px-3 py-1.5 text-[13px] font-semibold transition-colors hover:bg-ink hover:text-slip disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-ink"
              >
                {alertState === "sending"
                  ? language === "hi"
                    ? "भेज रहे हैं…"
                    : "Sending…"
                  : alertState === "sent"
                    ? language === "hi"
                      ? "भेज दिया"
                      : "Sent"
                    : language === "hi"
                      ? "भेजें"
                      : "Send"}
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 border border-ink px-3 py-1.5 text-center text-[13px] font-semibold transition-colors hover:bg-ink hover:text-slip"
              >
                {language === "hi" ? "WhatsApp पर भेजें" : "Send on WhatsApp"}
              </a>
            </div>
          {alertNote ? (
            <p className={`mt-1 text-[13px] leading-5 ${alertState === "sent" ? "text-safe" : "text-red"}`}>
              {alertNote}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3">
        <span className="block text-[13px] leading-5 text-carbon">
          {language === "hi" ? "कॉलर नंबर" : "Caller number"}
        </span>
        <div className="mt-1 flex items-stretch gap-2">
          <div
            className={`mono flex min-w-0 flex-1 items-stretch border border-line-strong bg-slip focus-within:border-red ${
              numberSaved ? "text-carbon" : ""
            }`}
          >
            <span className="flex items-center pl-2 pr-2 text-[14px] text-carbon" aria-hidden="true">
              +91
            </span>
            <input
              ref={numberInputRef}
              type="tel"
              inputMode="numeric"
              value={nationalDisplay}
              onChange={(event) => {
                let digits = event.target.value.replace(/\D/g, "");
                if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
                digits = digits.slice(0, 10);
                onCallerNumber(digits ? `+91 ${digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits}` : "");
                setNumberNote("");
                setNumberSaved(false);
              }}
              disabled={numberSaved}
              aria-label="Caller number"
              placeholder="----- -----"
              className="mono block w-full min-w-0 border-0 bg-transparent py-1.5 pr-2 text-[14px] outline-none placeholder:text-carbon/45 disabled:text-carbon"
            />
          </div>
          <button
            type="button"
            onClick={numberSaved ? editNumber : saveNumber}
            className="mono shrink-0 border border-ink px-2.5 text-[10px] uppercase tracking-[0.1em] transition-colors hover:border-red hover:bg-red hover:text-white focus-visible:border-red focus-visible:bg-red focus-visible:text-white focus-visible:no-underline"
          >
            {numberSaved
              ? language === "hi"
                ? "बदलें"
                : "Edit"
              : language === "hi"
                ? "सेव करें"
                : "Save"}
          </button>
        </div>
        {numberNote ? (
          <p className={`mt-1 text-[13px] leading-5 ${numberSaved ? "text-safe" : "text-red"}`}>{numberNote}</p>
        ) : null}
      </div>

      {reportNote ? (
        <p className={`mt-1 text-[13px] leading-5 ${reportState === "sent" ? "text-safe" : "text-red"}`}>
          {reportNote}
        </p>
      ) : null}
    </section>
  );
}
