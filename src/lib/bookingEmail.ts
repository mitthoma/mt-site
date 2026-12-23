/**
 * The emails a booking sends, in the site's look. Mail apps ignore
 * stylesheets, and Outlook ignores most of the rest, so this is tables with
 * the site's token values written out. Every email has a plain-text version.
 * Pure: the endpoint sends them.
 */
import { formatDate, formatTimeWithZone, formatWhen, HOURS, sameClock } from './booking';
import type { Booking } from './bookingCalendar';
import { escapeHtml } from './contact';

export type BookingEvent = 'booked' | 'moved' | 'cancelled';
/** `undone`: their confirmation could not be sent, so the booking was taken back. Only I hear about that. */
export type OwnerEvent = BookingEvent | 'undone';

export interface EmailWords {
  callName: string;
  callPlace: string;
  haveReady: { title: string; items: string[]; note: string };
}

interface Block {
  /** small amber line over the heading */
  kicker: string;
  heading: string;
  intro: string;
  rows: [label: string, value: string][];
  button?: { label: string; url: string };
  list?: EmailWords['haveReady'];
  links: { before: string; label: string; url: string }[];
  footer: string;
}

export interface BookingMail {
  subject: string;
  html: string;
  text: string;
}

const C = { bg: '#050506', panel: '#0c0c0e', line: '#2a2a31', text: '#ececee', soft: '#c6c8cd', muted: '#8f939b', amber: '#ffd166' };
const SANS = "'Space Grotesk','Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "'JetBrains Mono',Consolas,Menlo,monospace";

const nl = (s: string) => escapeHtml(s).replace(/\n/g, '<br>');

function toHtml(b: Block): string {
  const cell = (inner: string, pad: string, extra = '') => `<tr><td style="padding:${pad};${extra}">${inner}</td></tr>`;
  const p = (inner: string, color = C.soft, size = 16) =>
    `<p style="margin:0;font-family:${SANS};font-size:${size}px;line-height:1.6;color:${color};">${inner}</p>`;

  const rows = b.rows.map(([label, value]) => `
          <tr>
            <td valign="top" width="120" style="padding:12px 12px 12px 0;border-bottom:1px solid ${C.line};font-family:${MONO};font-size:12px;line-height:1.7;color:${C.muted};">${escapeHtml(label)}</td>
            <td valign="top" style="padding:12px 0;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:16px;line-height:1.5;color:${C.text};">${nl(value)}</td>
          </tr>`).join('');

  const button = b.button
    ? cell(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${C.amber}" style="background:${C.amber};padding:14px 22px;"><a href="${escapeHtml(b.button.url)}" style="font-family:${SANS};font-size:16px;font-weight:500;color:#000000;text-decoration:none;display:inline-block;">${escapeHtml(b.button.label)}</a></td></tr></table>`, '24px 0 0')
    : '';

  const list = b.list
    ? cell(`
        <p style="margin:0 0 10px;font-family:${SANS};font-size:18px;font-weight:700;color:#ffffff;">${escapeHtml(b.list.title)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${b.list.items.map((item) => `
          <tr>
            <td valign="top" width="18" style="padding:4px 0;font-family:${MONO};font-size:14px;line-height:1.7;color:${C.amber};">-</td>
            <td valign="top" style="padding:4px 0;font-family:${SANS};font-size:16px;line-height:1.5;color:${C.soft};">${escapeHtml(item)}</td>
          </tr>`).join('')}
        </table>
        <p style="margin:12px 0 0;font-family:${SANS};font-size:14px;line-height:1.6;color:${C.muted};">${escapeHtml(b.list.note)}</p>`, '32px 0 0')
    : '';

  const links = b.links.map((l) =>
    cell(p(`${escapeHtml(l.before)} <a href="${escapeHtml(l.url)}" style="color:#ffffff;text-decoration:underline;">${escapeHtml(l.label)}</a>`, C.soft, 15), '24px 0 0')
  ).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${escapeHtml(b.heading)}</title>
</head>
<body bgcolor="${C.bg}" style="margin:0;padding:0;background:${C.bg};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background:${C.bg};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;">
    <tr><td style="padding:0 0 16px;font-family:${MONO};font-size:13px;color:${C.muted};">mitchell@localhost:<span style="color:${C.text};">~/book</span>$</td></tr>
    <tr><td bgcolor="${C.panel}" style="background:${C.panel};border:1px solid ${C.line};border-left:2px solid ${C.amber};padding:28px 24px 32px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${cell(`<p style="margin:0;font-family:${MONO};font-size:12px;color:${C.amber};">${escapeHtml(b.kicker)}</p>`, '0 0 10px')}
        ${cell(`<h1 style="margin:0;font-family:${SANS};font-size:26px;line-height:1.2;font-weight:700;color:#ffffff;">${escapeHtml(b.heading)}</h1>`, '0 0 12px')}
        ${cell(p(nl(b.intro)), '0 0 16px')}
        <tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};">${rows}
        </table></td></tr>
        ${button}${list}${links}
      </table>
    </td></tr>
    <tr><td style="padding:16px 0 0;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.muted};">${escapeHtml(b.footer)}</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

function toText(b: Block): string {
  const parts = [b.heading, b.intro, b.rows.map(([label, value]) => `${label}: ${value}`).join('\n')];
  if (b.button) parts.push(`${b.button.label}:\n${b.button.url}`);
  if (b.list) parts.push([`${b.list.title}:`, ...b.list.items.map((i) => `- ${i}`), '', b.list.note].join('\n'));
  for (const l of b.links) parts.push(`${l.before} ${l.label}:\n${l.url}`);
  parts.push(b.footer);
  return `${parts.join('\n\n')}\n`;
}

const mail = (subject: string, block: Block): BookingMail => ({ subject, html: toHtml(block), text: toText(block) });

function whenRows(b: Booking): [string, string][] {
  const mine = HOURS.timeZone;
  const rows: [string, string][] = [['Day', formatDate(b.start, b.timeZone)], ['Time', formatTimeWithZone(b.start, b.timeZone)]];
  if (!sameClock(b.start, b.timeZone, mine)) rows.push(['My time', formatWhen(b.start, mine)]);
  rows.push(['Length', `${HOURS.minutes} minutes`]);
  return rows;
}

/** To the person who booked. */
export function visitorEmail(event: BookingEvent, b: Booking, words: EmailWords, urls: { change: string; book: string }, was?: string): BookingMail {
  const when = formatWhen(b.start, b.timeZone);
  // A space after any dot, so mail apps never turn a typed name into a link.
  const name = b.name.replace(/\.(?=\S)/g, '. ');
  const footer = 'Mitchell Thomas · mitchell-codes.com · You got this because your address was used to book a call. If that was not you, cancel it or reply and tell me.';
  if (event === 'cancelled') {
    return mail(`Cancelled: ${words.callName}, ${when}`, {
      kicker: 'cancelled',
      heading: 'Your call is cancelled',
      intro: `Hi ${name}, the call below is off, and the time is free again. The attached file takes it off your calendar.`,
      rows: whenRows(b),
      links: [{ before: 'Want another time?', label: 'Book a new one', url: urls.book }],
      footer,
    });
  }
  const moved = event === 'moved';
  return mail(`${moved ? 'New time' : 'Booked'}: ${words.callName}, ${when}`, {
    kicker: moved ? 'moved' : 'booked',
    heading: moved ? 'Your call has a new time' : "You're booked",
    intro: moved && was
      ? `Hi ${name}, your call moved from ${formatWhen(was, b.timeZone)} to the time below. The attached file updates your calendar.`
      : `Hi ${name}, thanks for booking. We'll talk on Google Meet. The attached file puts the call on your calendar.`,
    rows: [...whenRows(b), ['Where', words.callPlace]],
    button: { label: 'Join on Google Meet', url: b.meetingUrl },
    list: words.haveReady,
    links: [{ before: "Can't make it?", label: 'Move or cancel the call', url: urls.change }],
    footer,
  });
}

const OWNER: Record<OwnerEvent, { subject: string; intro: string }> = {
  booked: { subject: 'booked', intro: 'The call is on your Google Calendar.' },
  moved: { subject: 'moved', intro: 'Your Google Calendar has the new time.' },
  cancelled: { subject: 'cancelled', intro: 'The call is off your Google Calendar.' },
  undone: { subject: 'not booked', intro: 'I could not send their confirmation, so I took the call off your calendar and told them nothing was booked. Their address may have a typo.' },
};

/** To me. */
export function ownerEmail(event: OwnerEvent, b: Booking, words: EmailWords, urls: { change: string }, was?: string): BookingMail {
  const mine = HOURS.timeZone;
  const when = formatWhen(b.start, mine);
  const rows: [string, string][] = [['When', when]];
  if (was) rows.push(['Was', formatWhen(was, mine)]);
  if (!sameClock(b.start, b.timeZone, mine)) rows.push(['Their time', formatWhen(b.start, b.timeZone)]);
  rows.push(['Name', b.name], ['Email', b.email], ['Notes', b.notes || 'None']);
  const { subject, intro } = OWNER[event];
  const on = event === 'booked' || event === 'moved';
  return mail(`${b.name}, ${subject}: ${when}`, {
    kicker: subject,
    heading: `${words.callName}: ${b.name}`,
    intro,
    rows,
    ...(on ? { button: { label: 'Join on Google Meet', url: b.meetingUrl } } : {}),
    links: on ? [{ before: "Can't make it? This tells them too:", label: 'Move or cancel the call', url: urls.change }] : [],
    footer: `Reply to this email to write to ${b.name}.`,
  });
}
