import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";
const recipient = "business@codefend.com";
const limits = { name: 120, last_name: 120, company: 160, email: 254, message: 3000 };
const maxBytes = 64 * 1024;

async function readFields(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let length = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return new URLSearchParams(text + decoder.decode());
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return new Response(null, { status: 403 });
  }
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return new Response(null, { status: 415 });
  }

  const fields = await readFields(request).catch(() => null);
  if (!fields) return new Response(null, { status: 400 });
  const locale = fields.get("locale") === "es" ? "es" : "en";
  const respond = (status: "sent" | "invalid" | "unavailable") => {
    if (request.headers.get("accept") === "application/json") {
      return NextResponse.json({ status }, { status: { sent: 200, invalid: 422, unavailable: 503 }[status] });
    }
    return new Response(null, {
      status: 303,
      headers: { Location: `/${locale}/partners?contact=${status}#partner-contact` },
    });
  };

  const values = Object.fromEntries(
    Object.keys(limits).map((key) => [key, (fields.get(key) ?? "").trim()]),
  );
  if (Object.entries(limits).some(([key, limit]) => !values[key] || [...values[key]].length > limit)
    || !/^[^\s@<>(),;:\\"\[\]]+@[^\s@<>(),;:\\"\[\]]+\.[^\s@<>(),;:\\"\[\]]+$/.test(values.email)) {
    return respond("invalid");
  }
  if (fields.get("website")) return respond("sent");

  const smtpUrl = process.env.PARTNER_SMTP_URL;
  const from = process.env.PARTNER_SMTP_FROM;
  if (!smtpUrl || !from) return respond("unavailable");

  try {
    const url = new URL(smtpUrl);
    if (url.protocol !== "smtp:" && url.protocol !== "smtps:") return respond("unavailable");
    const transport = nodemailer.createTransport({
      host: url.hostname,
      port: Number(url.port || (url.protocol === "smtps:" ? 465 : 587)),
      secure: url.protocol === "smtps:",
      requireTLS: url.protocol === "smtp:",
      auth: url.username ? {
        user: decodeURIComponent(url.username),
        pass: decodeURIComponent(url.password),
      } : undefined,
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 15_000,
    });
    const result = await transport.sendMail({
      from,
      to: recipient,
      replyTo: values.email,
      subject: "Codefend partner inquiry",
      text: `Name: ${values.name} ${values.last_name}\nCompany: ${values.company}\nEmail: ${values.email}\nLanguage: ${locale}\n\n${values.message}`,
    });
    return respond(result.accepted.length ? "sent" : "unavailable");
  } catch {
    return respond("unavailable");
  }
}
