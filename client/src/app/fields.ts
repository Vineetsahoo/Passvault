import type { PassInfo, Tone } from '../PassCard.tsx';
import { formatDate } from '../lib/dates.ts';
import type { Item, Kind } from '../lib/types.ts';

export type FieldDef = { key: string; label: string; type?: 'text' | 'date' | 'url' | 'number' | 'textarea' | 'password' | 'code' | 'file'; options?: string[]; required?: boolean; placeholder?: string; half?: boolean; hint?: string };

export const PASSWORD_CATEGORIES = ['Account', 'Work', 'Finance', 'Social', 'Shopping', 'Wi-Fi', 'Licence', 'Other'];
export const PASS_TYPES = ['Ticket', 'Boarding pass', 'Membership', 'Loyalty card', 'ID card', 'Gym pass', 'Parking pass', 'Gift card', 'Other pass'];
export const DOC_TYPES = ['Passport', 'Driving licence', 'National ID', 'Insurance', 'Warranty', 'Certificate', 'Invoice', 'Other document'];
export const MONEY_CATEGORIES = ['Subscription', 'Travel', 'Tickets', 'Membership', 'Shopping', 'Bills', 'Salary', 'Refund', 'Other'];

export const FIELDS: Record<Kind, FieldDef[]> = {
  password: [
    { key: 'title', label: 'Name', required: true, placeholder: 'Email account' },
    { key: 'username', label: 'Username or email' },
    { key: 'password', label: 'Password', type: 'password', required: true },
    { key: 'totp', label: 'Two-step setup key', type: 'code', hint: 'Optional. Scan the QR code a site shows when you turn on two-step sign-in, and PassVault makes the codes.' },
    { key: 'url', label: 'Website', type: 'url', placeholder: 'https://', half: true },
    { key: 'category', label: 'Category', options: PASSWORD_CATEGORIES, half: true },
    { key: 'expiresOn', label: 'Remind me to change it on', type: 'date' },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ],
  pass: [
    { key: 'title', label: 'Name on the pass', required: true, placeholder: 'City Library' },
    { key: 'type', label: 'Type', options: PASS_TYPES, half: true },
    { key: 'tone', label: 'Colour', options: ['paper', 'card', 'red', 'ink'], half: true },
    { key: 'code', label: 'Code to show at the counter', type: 'code', hint: 'Scan the QR code on your pass, or type its number.' },
    { key: 'holder', label: 'Name of the holder', half: true },
    { key: 'number', label: 'Pass or member number', half: true },
    { key: 'expiresOn', label: 'Valid until', type: 'date' },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ],
  document: [
    { key: 'title', label: 'Name', required: true, placeholder: 'Passport' },
    { key: 'type', label: 'Type', options: DOC_TYPES, half: true },
    { key: 'number', label: 'Document number', half: true },
    { key: 'issuer', label: 'Issued by', half: true },
    { key: 'expiresOn', label: 'Expires on', type: 'date', half: true },
    { key: 'file', label: 'File', type: 'file', hint: 'A photo or PDF up to 2 MB. It is encrypted before upload.' },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ],
  transaction: [
    { key: 'title', label: 'Description', required: true, placeholder: 'Gym renewal' },
    { key: 'direction', label: 'Type', options: ['Spent', 'Received'], half: true },
    { key: 'amount', label: 'Amount in ₹', type: 'number', required: true, half: true },
    { key: 'category', label: 'Category', options: MONEY_CATEGORIES, half: true },
    { key: 'date', label: 'Date', type: 'date', required: true, half: true },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ],
};
export const NOUN: Record<Kind, string> = { password: 'password', pass: 'pass', document: 'document', transaction: 'transaction' };
export const TONE_NAMES: Record<string, string> = { paper: 'White', card: 'Grey', red: 'Red', ink: 'Charcoal' };

export const toPass = (item: Item): PassInfo => ({
  type: item.data.type ?? 'Pass', title: item.data.title, tone: (item.data.tone as Tone) ?? 'paper', code: item.data.code,
  rows: ([['Holder', item.data.holder], ['Number', item.data.number], ['Valid until', item.data.expiresOn && formatDate(item.data.expiresOn)]] as [string, string | undefined][]).filter((r): r is [string, string] => Boolean(r[1])),
});
export const matches = (item: Item, query: string) => {
  const { password: _, code: __, totp: ___, history: ____, ...rest } = item.data;
  return Object.values(rest).some((v) => v?.toLowerCase().includes(query.trim().toLowerCase()));
};
