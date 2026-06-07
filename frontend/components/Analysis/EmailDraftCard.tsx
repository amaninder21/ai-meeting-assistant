/**
 * EmailDraftCard.tsx
 * ------------------
 * Shows the follow-up email draft (subject + body) with a copy button that
 * copies the full email ready to paste.
 */

"use client";

import CopyButton from "../shared/CopyButton";
import type { FollowUpEmail, ToastType } from "@/types";

interface EmailDraftCardProps {
  email: FollowUpEmail;
  showToast: (message: string, type?: ToastType) => void;
}

export default function EmailDraftCard({ email, showToast }: EmailDraftCardProps) {
  const fullEmail = `Subject: ${email.subject}\n\n${email.body}`;

  return (
    <section className="rounded-xl border border-border bg-card p-5 transition hover:border-accent/40">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="text-accent">✉️</span> Follow-up Email
        </h3>
        <CopyButton
          text={fullEmail}
          label="Copy email"
          onCopied={() => showToast("Follow-up email copied", "success")}
        />
      </div>

      <div className="rounded-lg bg-base p-4">
        <p className="mb-3 border-b border-border pb-2 text-sm">
          <span className="text-gray-500">Subject: </span>
          <span className="font-medium text-gray-200">{email.subject}</span>
        </p>
        <p className="whitespace-pre-line text-sm leading-relaxed text-gray-300">
          {email.body}
        </p>
      </div>
    </section>
  );
}
