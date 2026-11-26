import crypto from "node:crypto";
import { getDb } from "./db";

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
  purpose:
    | "magic_link"
    | "password_reset"
    | "billing_notice"
    | "digest"
    | "build_request";
  actionPath?: string;
}

export interface SendEmailResult {
  id: string;
  delivered: "resend" | "dev_local";
}

export async function sendTransactionalEmail(
  options: SendEmailOptions,
): Promise<SendEmailResult> {
  const db = getDb();
  const id = `mail_${crypto.randomUUID()}`;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (apiKey && from) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [options.to],
          subject: options.subject,
          text: options.text,
          html: options.html,
        }),
      });
      if (!response.ok) {
        db.prepare(
          `insert into email_outbox (id, purpose, recipient, subject, action_path, status)
           values (?, ?, ?, ?, ?, 'failed')`,
        ).run(
          id,
          options.purpose,
          options.to,
          options.subject,
          options.actionPath ?? null,
        );
        throw new Error(
          `Email provider rejected request (${response.status}).`,
        );
      }
      db.prepare(
        `insert into email_outbox (id, purpose, recipient, subject, action_path, status)
         values (?, ?, ?, ?, ?, 'sent')`,
      ).run(
        id,
        options.purpose,
        options.to,
        options.subject,
        options.actionPath ?? null,
      );
      return { id, delivered: "resend" };
    } catch (err) {
      db.prepare(
        `insert into email_outbox (id, purpose, recipient, subject, action_path, status)
         values (?, ?, ?, ?, ?, 'failed')
         on conflict(id) do update set status = 'failed'`,
      ).run(
        id,
        options.purpose,
        options.to,
        options.subject,
        options.actionPath ?? null,
      );
      throw err;
    }
  }

  db.prepare(
    `insert into email_outbox (id, purpose, recipient, subject, action_path, status)
     values (?, ?, ?, ?, ?, 'dev_local')`,
  ).run(
    id,
    options.purpose,
    options.to,
    options.subject,
    options.actionPath ?? null,
  );

  return { id, delivered: "dev_local" };
}
