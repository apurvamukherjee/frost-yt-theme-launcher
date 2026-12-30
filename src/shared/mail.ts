/** Unread mail, from the feed Gmail keeps for the inbox. Shown on the home page and never written to disk. */
export const MAIL_ORIGIN = 'https://mail.google.com/*';
export const MAIL_FEED = 'https://mail.google.com/mail/feed/atom';
export const GMAIL = 'https://mail.google.com/mail/';

export interface Mail {
  from: string;
  address: string;
  subject: string;
  link: string;
  at: number;
}
export interface Inbox {
  /** Every unread conversation; the feed itself lists only the latest 20. */
  unread: number;
  account: string;
  mails: Mail[];
}
export type MailAnswer = { is: 'inbox'; inbox: Inbox } | { is: 'signed-out' } | { is: 'error' };

const NAMED: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const plain = (s: string) =>
  s
    .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (whole, dec?: string, hex?: string, name?: string) => {
      if (name) return NAMED[name] ?? whole;
      const code = dec ? Number(dec) : parseInt(hex!, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/\s+/g, ' ')
    .trim();
const inside = (xml: string, tag: string) => plain(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(xml)?.[1] ?? '');

/** Read the feed, or null when it isn't one. Without a DOM, because the service worker that fetches it has none. */
export function parseFeed(xml: string): Inbox | null {
  const count = /<fullcount>(\d+)<\/fullcount>/.exec(xml);
  if (!count) return null;
  const [head, ...entries] = xml.split('<entry>');
  return {
    unread: Number(count[1]),
    account: /[^\s@]+@[^\s@]+$/.exec(inside(head, 'title'))?.[0] ?? '',
    mails: entries.map((e) => {
      const link = plain(/<link[^>]*\bhref="([^"]*)"/.exec(e)?.[1] ?? '');
      const address = inside(e, 'email');
      return {
        from: inside(e, 'name') || address,
        address,
        subject: inside(e, 'title') || '(no subject)',
        link: link.startsWith(GMAIL) ? link : GMAIL,
        at: Date.parse(inside(e, 'issued')) || 0,
      };
    }),
  };
}

export interface Sender {
  from: string;
  address: string;
  mails: Mail[];
}

/** Mail in batches, one per sender: the sender with the most first, then the latest. */
export function bySender(mails: readonly Mail[]): Sender[] {
  const senders = new Map<string, Sender>();
  for (const m of mails) {
    const s = senders.get(m.address) ?? { from: m.from, address: m.address, mails: [] };
    s.mails.push(m);
    senders.set(m.address, s);
  }
  return [...senders.values()].sort((a, b) => b.mails.length - a.mails.length || b.mails[0].at - a.mails[0].at);
}

/** Gmail, showing everything unread from one sender, where all of it can be archived or read at once. */
export const senderUrl = (address: string): string => `${GMAIL}#search/${encodeURIComponent(`in:inbox is:unread from:(${address})`)}`;
