"use client";

import { useEffect, useState } from "react";
import { Lang } from "@/lib/coach";
import { normalizeNumber, prettyNumber, reportsLabel } from "@/lib/numbers";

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
            : data.error === "rate_limited"
              ? language === "hi"
                ? "बहुत बार भेजा गया। कुछ मिनट बाद आज़माएं।"
                : "Too many alerts. Try again in a few minutes."
              : data.detail
                ? `${language === "hi" ? "अलर्ट नहीं भेजा जा सका: " : "Could not send the alert: "}${data.detail}`
                : language === "hi"
                  ? "अलर्ट नहीं भेजा जा सका।"
                  : "Could not send the alert.",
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
        setReportNote(
          data.error === "not_configured"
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

  return (
    <section className="border-t border-dotted border-line-strong px-5 py-4" aria-label="Next actions">
      <span className="mono-label text-[13px] text-carbon">
        {language === "hi" ? "अगले कदम" : "Next actions"}
      </span>

      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-semibold">
        <button
          type="button"
          onClick={() => setOpen((previous) => !previous)}
          aria-expanded={open}
          className="underline decoration-line-strong underline-offset-4 hover:decoration-red"
        >
          {language === "hi" ? "परिवार को अलर्ट भेजें" : "Alert my family"}
        </button>
        <a href="tel:1930" className="underline decoration-line-strong underline-offset-4 hover:decoration-red">
          {language === "hi" ? "1930 पर शिकायत" : "Report to 1930"}
        </a>
        <button
          type="button"
          onClick={reportNumber}
          disabled={reportState === "sending" || reportState === "sent"}
          className="underline decoration-line-strong underline-offset-4 hover:decoration-red disabled:opacity-60"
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
          <label className="block text-[14px] leading-5 text-carbon">
            {language === "hi"
              ? "भरोसेमंद ईमेल या देश कोड वाला फ़ोन नंबर"
              : "Trusted email, or phone with country code"}
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              placeholder="name@example.com / +91…"
              className="min-w-0 flex-1 border border-line-strong bg-slip px-2 py-1.5 text-[14px]"
            />
            <button
              type="button"
              onClick={sendAlert}
              disabled={alertState === "sending" || !contact.trim()}
              className="border border-ink px-3 py-1.5 text-[13px] font-semibold disabled:opacity-50"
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
          </div>
          <p className="mt-1 text-[12px] leading-5 text-carbon">
            {language === "hi"
              ? "अलर्ट में कॉलर नंबर, जोखिम स्कोर और सारांश जाता है। ऑडियो कभी नहीं जाता।"
              : "The alert carries the caller number, risk score and summary. Audio is never sent."}
          </p>
          {alertNote ? (
            <p className={`mt-1 text-[13px] leading-5 ${alertState === "sent" ? "text-safe" : "text-red"}`}>
              {alertNote}
            </p>
          ) : null}
        </div>
      ) : null}

      <label className="mt-3 block text-[13px] leading-5 text-carbon">
        {language === "hi" ? "कॉलर नंबर" : "Caller number"}
        <input
          type="tel"
          inputMode="tel"
          value={callerNumber}
          onChange={(event) => onCallerNumber(event.target.value)}
          placeholder="+91 99999 99999"
          className="mono mt-1 block w-full border border-line-strong bg-slip px-2 py-1.5 text-[14px]"
        />
      </label>
      {normalizeNumber(callerNumber) ? (
        <p className="mono mt-1 text-[12px] text-carbon">{prettyNumber(normalizeNumber(callerNumber) ?? "")}</p>
      ) : null}

      {reportNote ? (
        <p className={`mt-1 text-[13px] leading-5 ${reportState === "sent" ? "text-safe" : "text-red"}`}>
          {reportNote}
        </p>
      ) : null}
    </section>
  );
}
