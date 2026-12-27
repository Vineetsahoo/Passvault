import type { Item, Prefs } from './types.ts';

export type Reminder = { itemId: string; sendAt: string; daysLeft: number };
/**
 * When to remind, at 9 in the morning where this device is. Only the moment and the item's id
 * go to the server, never its name or what it is.
 */
export function buildReminders(items: Item[], prefs: Pick<Prefs, 'remindDays'>, now = Date.now()): Reminder[] {
  return items.flatMap(({ id, data }) => {
    const date = data.expiresOn?.match(/^(\d{4})-(\d\d)-(\d\d)$/);
    if (!date) return [];
    return [...new Set([prefs.remindDays, 7, 1, 0])].map((daysLeft) => ({ itemId: id, daysLeft, sendAt: new Date(+date[1], +date[2] - 1, +date[3] - daysLeft, 9) }))
      .filter((r) => +r.sendAt > now).map((r) => ({ ...r, sendAt: r.sendAt.toISOString() }));
  });
}

const icsText = (v: string) => v.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** A calendar file, so the phone's own calendar can remind too. */
export function calendarFile(title: string, date: string, days: number, id: string, now = new Date()) {
  const next = new Date(`${date}T00:00:00Z`); next.setUTCDate(next.getUTCDate() + 1);
  const alarm = (n: number) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, `TRIGGER:-P${n}D`, 'END:VALARM'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PassVault//EN', 'BEGIN:VEVENT', `UID:${id}@passvault`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${date.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replaceAll('-', '')}`, `SUMMARY:${icsText(`${title} expires`)}`, 'TRANSP:TRANSPARENT', ...alarm(days), ...(days > 1 ? alarm(1) : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
