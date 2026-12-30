import { h, ICONS } from '../../content/dom.ts';
import { bySender, GMAIL, MAIL_ORIGIN, senderUrl, type MailAnswer } from '../../shared/mail.ts';
import { MSG } from '../../shared/player.ts';
import { gate, iconButton, letter, poll, warn } from '../kit.ts';

const RIGHTS = { origins: [MAIL_ORIGIN] };
/** In memory for this browser session only, so ten new tabs in a row ask Gmail once. */
const CACHE_KEY = 'verglas:mail';
const FRESH_MS = 3 * 60_000;

interface Kept {
  at: number;
  answer: MailAnswer;
}

/** Unread Gmail, a sender at a time. */
export function mail(body: HTMLElement): void {
  async function read(force: boolean): Promise<MailAnswer> {
    const kept = (await chrome.storage.session.get(CACHE_KEY))[CACHE_KEY] as Kept | undefined;
    if (!force && kept && Date.now() - kept.at < FRESH_MS) return kept.answer;
    const answer = (await chrome.runtime.sendMessage({ type: MSG.mail })) as MailAnswer;
    if (answer.is === 'inbox') await chrome.storage.session.set({ [CACHE_KEY]: { at: Date.now(), answer } satisfies Kept });
    return answer;
  }
  async function load(force = false): Promise<void> {
    if (!(await chrome.permissions.contains(RIGHTS))) {
      return gate(body, 'Unread Gmail, a sender at a time. Verglas reads the inbox feed with the account you’re signed in to, and keeps none of it.', 'Show my mail', () => chrome.permissions.request(RIGHTS), () => void load().catch(warn('read your mail')));
    }
    const answer = await read(force);
    const again = iconButton('Check again', ICONS.reload, () => void load(true).catch(warn('read your mail')), 'icon-btn is-small');
    if (answer.is !== 'inbox') {
      return body.replaceChildren(
        h('p', { class: 'hint' }, answer.is === 'signed-out' ? 'You’re signed out of Gmail in this browser.' : 'Gmail didn’t answer. Check your connection and try again.'),
        h('div', { class: 'foot' }, h('a', { class: 'btn', href: GMAIL }, 'Open Gmail'), again),
      );
    }
    const { unread, account, mails } = answer.inbox;
    body.replaceChildren(
      h('div', { class: 'tab-bar' }, h('strong', { class: 'figure' }, unread.toLocaleString()), h('span', { class: 'sub grow' }, unread ? 'unread' : 'unread. All clear.'), again),
      h(
        'ul',
        { class: 'sites' },
        ...bySender(mails).map((s) =>
          h(
            'li',
            {},
            h(
              'a',
              { class: 'site is-mail', href: s.mails.length > 1 ? senderUrl(s.address) : s.mails[0].link, title: s.mails.map((m) => m.subject).join('\n') },
              letter(s.from),
              h('span', { class: 'grow' }, h('b', {}, s.from), h('span', { class: 'sub' }, s.mails[0].subject)),
              s.mails.length > 1 ? h('span', { class: 'sub' }, String(s.mails.length)) : null,
            ),
          ),
        ),
      ),
      h('div', { class: 'foot' }, h('a', { class: 'text-btn', href: GMAIL }, account || 'Open Gmail')),
    );
  }
  poll(body, FRESH_MS, () => void load().catch(warn('read your mail')));
}
