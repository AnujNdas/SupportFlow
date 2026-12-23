
import { Resend } from 'resend';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

interface InvitationEmailInput {
  email: string;
  organizationName: string;
  inviterName: string;
  role: 'employee' | 'agent';
  token: string;
  expiresAt: Date;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character];
  });
}

export async function sendInvitationEmail(
  input: InvitationEmailInput,
): Promise<{ id: string }> {
  const apiKey = env.RESEND_API_KEY;
  const fromEmail = env.RESEND_FROM_EMAIL;

  if (!apiKey || !fromEmail) {
    throw new AppError(
      503,
      'EMAIL_NOT_CONFIGURED',
      'Invitation email delivery is not configured',
    );
  }

  const resend = new Resend(apiKey);

  const invitationUrl = new URL(
    '/accept-invitation',
    env.APP_URL,
  );

  invitationUrl.searchParams.set('token', input.token);
  const safeOrganization = escapeHtml(input.organizationName);
  const safeInviter = escapeHtml(input.inviterName);
  const safeRole = escapeHtml(input.role);
  const safeUrl = escapeHtml(invitationUrl.toString());

  const expiry = input.expiresAt.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });

  const { data, error } = await resend.emails.send({
    from: fromEmail,
    to: [input.email],
    subject: `You're invited to join ${input.organizationName} on SupportFlow`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px;">
        <h2>Welcome to SupportFlow</h2>
        <p>Hello,</p>
        <p>
          ${safeInviter} has invited you to join
          <strong>${safeOrganization}</strong> as an
          <strong>${safeRole}</strong>.
        </p>
        <p>Use the link below to accept your invitation:</p>
        <p>
          <a href="${safeUrl}"
             style="display: inline-block; padding: 12px 20px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;">
            Accept Invitation
          </a>
        </p>
        <p>This invitation expires on ${escapeHtml(expiry)} (IST).</p>
        <p>If you weren't expecting this invitation, you can ignore this email.</p>
        <p>— SupportFlow</p>
      </div>
    `,
    text: `
Hello,

${input.inviterName} has invited you to join ${input.organizationName} as an ${input.role}.

Accept your invitation:
${invitationUrl.toString()}

This invitation expires on ${expiry} (IST).

If you weren't expecting this invitation, you can ignore this email.

SupportFlow
    `.trim(),
  });

  if (error || !data?.id) {
    throw new AppError(
      502,
      'EMAIL_DELIVERY_FAILED',
      'Invitation email could not be delivered',
    );
  }

  return { id: data.id };
}
