import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bySender, GMAIL, parseFeed, senderUrl } from '../src/shared/mail.ts';

const entry = (name: string, email: string, title: string, issued: string, link = `${GMAIL}?message_id=1`) =>
  `<entry><title>${title}</title><summary>s</summary><link rel="alternate" href="${link.replace(/&/g, '&amp;')}" type="text/html"/><modified>${issued}</modified><issued>${issued}</issued><id>x</id><author><name>${name}</name><email>${email}</email></author></entry>`;
const feed = (count: number, ...entries: string[]) => `<?xml version="1.0"?><feed><title>Gmail - Inbox for me@example.com</title><tagline>t</tagline><fullcount>${count}</fullcount>${entries.join('')}</feed>`;

test('the feed reads into mail', () => {
  const inbox = parseFeed(feed(31, entry('Leena &amp; Co', 'l@x.com', 'Tea &#8217;n &lt;b&gt;cake&lt;/b&gt;', '2026-12-30T09:00:00Z', `${GMAIL}?a=1&b=2`)))!;
  assert.equal(inbox.unread, 31);
  assert.equal(inbox.account, 'me@example.com');
  assert.deepEqual(inbox.mails, [{ from: 'Leena & Co', address: 'l@x.com', subject: 'Tea ’n <b>cake</b>', link: `${GMAIL}?a=1&b=2`, at: Date.parse('2026-12-30T09:00:00Z') }]);
});

test('an empty inbox is still an inbox, and a sign-in page isn’t one', () => {
  assert.deepEqual(parseFeed(feed(0))?.mails, []);
  assert.equal(parseFeed('<!doctype html><title>Sign in</title>'), null);
});

test('missing names and subjects are filled in, and a link out of Gmail is not followed', () => {
  const [m] = parseFeed(feed(1, entry('', 'a@b.c', '', 'soon', 'https://evil.example/')))!.mails;
  assert.deepEqual(m, { from: 'a@b.c', address: 'a@b.c', subject: '(no subject)', link: GMAIL, at: 0 });
});

test('mail gathers by sender: the most first, then the latest', () => {
  const mail = (address: string, at: number) => ({ from: address, address, subject: '', link: '', at });
  assert.deepEqual(bySender([mail('a', 1), mail('b', 5), mail('c', 2), mail('c', 1)]).map((s) => [s.address, s.mails.length]), [['c', 2], ['b', 1], ['a', 1]]);
  assert.equal(senderUrl('a+b@c.d'), `${GMAIL}#search/in%3Ainbox%20is%3Aunread%20from%3A(a%2Bb%40c.d)`);
});
