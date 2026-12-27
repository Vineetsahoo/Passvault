export type Feature = { slug: string; name: string; short: string; title: string; intro: string; points: [string, string][]; app: string; appName: string };
export const FEATURES: Feature[] = [
  { slug: 'secure-storage', name: 'Secure storage', short: 'Encrypted before it leaves your device', title: 'Locked before it leaves your hands', intro: 'Your browser encrypts every password, pass and document. Our server only ever receives the scrambled version, and it has no key.',
    points: [['Your password stays with you', 'Your master password is never sent to us. We store proof that you know it, not the password.'], ['Strong, standard encryption', 'AES-256 for your data, and 600,000 rounds of PBKDF2 to slow down anyone guessing your password.'], ['Documents too', 'Photos and PDFs up to 2 MB are encrypted the same way, up to about 18 MB in total.']], app: '/dashboard/documents', appName: 'documents' },
  { slug: 'qr-scan', name: 'QR passes', short: 'Scan a code once, show it anywhere', title: 'Scan it once. Leave the card at home.', intro: 'Point your camera at the QR code or barcode on a ticket, store card or pass. PassVault keeps it and shows it full size when you reach the counter.',
    points: [['Any code, not just ours', 'QR, Aztec, PDF417, Data Matrix and ordinary barcodes. The scanner also reads Wi-Fi, contacts, UPI and links, and tells you what they do before anything opens.'], ['Read on your device', 'The picture from your camera is never uploaded.'], ['Ready at the gate', 'One tap fills the screen with the code, dark on light, and keeps the screen on. It works with no signal too.']], app: '/dashboard/passes', appName: 'passes' },
  { slug: 'multi-device', name: 'Every device', short: 'Phone, laptop or tablet, same vault', title: 'Same vault on every screen', intro: 'Show a code on your computer, scan it with your phone, and your vault opens there. See every device that has access and sign any of them out.',
    points: [['Linked by QR code', 'Works once, for three minutes, and only after you compare a number and say yes.'], ['See who is signed in', 'Each device is listed with when it was last used.'], ['Lost your phone?', 'Sign it out from any other device. The vault also locks by itself when it is not used.']], app: '/dashboard/devices', appName: 'devices' },
  { slug: 'alerts', name: 'Expiry alerts', short: 'Know before a pass runs out', title: 'Know before it runs out', intro: 'Add a date to any pass, document or password. PassVault warns you before it expires, even when the app is closed.',
    points: [['You choose how early', 'Between 7 and 90 days before the date.'], ['Security warnings too', 'Weak and reused passwords, failed sign-ins and opened share links show up in the same list.'], ['Private by design', 'Notifications say that a pass expires in 7 days, never which one. We can\'t read the name. You can also add any date to your own calendar.']], app: '/dashboard/notifications', appName: 'notifications' },
  { slug: 'sync', name: 'Sync and backup', short: 'Undo a mistake, even last week\'s', title: 'Changed your mind? Go back.', intro: 'Edits show up on your other devices about a second later. Encrypted backups let you return to an earlier version of your vault.',
    points: [['Automatic backups', 'Daily, weekly or monthly. The last 10 are kept.'], ['A restore can be undone', 'Your current vault is saved first, every time.'], ['No silent overwrites', 'If two devices edit the same item, you are told and nothing is lost quietly.']], app: '/dashboard/backup', appName: 'backups' },
  { slug: 'sharing', name: 'Safe sharing', short: 'Links that close by themselves', title: 'Share it, then it closes', intro: 'Send a Wi-Fi password or a ticket with a link that works a set number of times, then stops. No account needed to open it.',
    points: [['You set the limits', 'From one opening to ten, and from an hour to 30 days.'], ['Choose what to include', 'Share the username without the password, or the code without the notes.'], ['We can\'t read it', 'The key sits in the part of the link that browsers never send to a server.']], app: '/dashboard/sharing', appName: 'sharing' },
];

export const STEPS: [string, string][] = [
  ['Create your vault', 'Pick one strong master password. Your browser turns it into the key that locks everything.'],
  ['Save your recovery code', 'If you forget the password, this code is the only way back in. Print it or write it down.'],
  ['Add what you carry', 'Scan passes, import passwords from your browser, and add documents with their expiry dates.'],
  ['Open it anywhere', 'Scan a code with another device and it is all there. It locks itself when you walk away.'],
];

export const FAQ: [string, [string, string][]][] = [
  ['Getting started', [
    ['What is PassVault?', 'One place for passwords, tickets, memberships and documents. Everything is encrypted on your device before it is saved.'],
    ['Is there an app to download?', 'PassVault is a web app you can install on phones and computers. It gets its own icon and window, works without a signal and can send notifications. There are no App Store or Play Store versions yet.'],
    ['How do I open my vault on my phone?', 'On the computer, go to Backup, then Devices and sync, and choose Link a device. Scan the code with your phone\'s camera, check that both screens show the same number, and approve it.'],
    ['Can I bring passwords from my browser?', 'Yes. Export a CSV file from Chrome, Edge or Firefox, then choose Import on the Passwords page. Delete the CSV file afterwards, because it is not encrypted.'],
    ['Does it work offline?', 'Yes, for looking things up. PassVault keeps an encrypted copy on your device, so your passes open at a gate with no signal. Adding and changing things needs a connection. You can turn the copy off under Settings.'],
  ]],
  ['Security', [
    ['Can PassVault read my data?', 'No. Encryption and decryption happen in your browser. We can see your email address, how many items you have, when they changed, and which kinds of device you use. We can\'t see names, passwords, codes, dates or files.'],
    ['What if I forget my master password?', 'Use the recovery code you saved when you signed up. If you lose both, nobody can open the vault, including us.'],
    ['Do you support two-step sign-in?', 'Yes, with any authenticator app. Turn it on under Settings. We do not offer SMS codes.'],
    ['Has the code been audited?', 'Not by an outside firm yet. The source code is public on GitHub, so anyone can check how it works.'],
  ]],
  ['Plans', [
    ['What does it cost?', 'Nothing today. Paid plans are planned, and the pricing page shows what they may include. You won\'t be charged without choosing a plan.'],
    ['Can I leave and take my data?', 'Yes. Export your passwords, transactions and history as CSV files, download your documents, then delete your account. Deletion is immediate.'],
  ]],
];

export type Post = { slug: string; title: string; category: string; excerpt: string; body: [string, string][] };
export const POSTS: Post[] = [
  { slug: 'getting-started', title: 'Getting started with PassVault', category: 'Guides', excerpt: 'Set up your vault in ten minutes, in the order that matters.', body: [
    ['Start with the recovery code', 'Before you add anything, put your recovery code somewhere you would look in an emergency: with your passport, or in a drawer at home. Not in your email.'],
    ['Import, then clean up', 'Bring in passwords from your browser with a CSV file and delete the file straight after. Then open the security check. It lists weak and reused passwords so you can fix the worst ones first.'],
    ['Add the things that expire', 'Passport, licence, insurance, gym, travel card. Give each one a date. This is the part most people are glad they did.'],
    ['Turn on two-step sign-in', 'It takes a minute and means a stolen master password is not enough by itself.'] ] },
  { slug: 'password-habits', title: 'Best practices for password management', category: 'Security', excerpt: 'Four habits that do most of the work.', body: [
    ['Use a different password everywhere', 'When a site leaks, attackers try the same email and password on other sites. A unique password turns a big problem into a small one.'],
    ['Let the generator choose', 'People are predictable. A generated 20-character password is not, and you never have to remember it.'],
    ['Make the master password long', 'Four or five unrelated words are easier to remember than a short jumble of symbols, and harder to guess.'],
    ['Change passwords for a reason', 'Changing them on a schedule tends to produce weaker ones. Change a password when it is weak, reused or leaked.'] ] },
  { slug: 'two-step-sign-in', title: 'Understanding two-factor authentication', category: 'Security', excerpt: 'What the six digits do, and what they don\'t.', body: [
    ['Something you know, something you have', 'Your password is the first. The second is a secret stored in an authenticator app on your phone. The app combines it with the time to make a new code every 30 seconds.'],
    ['Why not SMS?', 'Phone numbers can be moved to another SIM by a determined attacker. App codes never travel over the phone network.'],
    ['What it does not stop', 'A convincing fake site can ask for your code and use it straight away. Check the address before you type.'] ] },
  { slug: 'whats-new', title: 'PassVault 2.0: what\'s new', category: 'Updates', excerpt: 'A new design, and encryption that happens on your device.', body: [
    ['Encrypted in the browser', 'The biggest change is one you can\'t see. Your vault is now locked before it is sent, so our server never holds anything it could read.'],
    ['Thirteen pages, five places', 'The dashboard is grouped into Home, Vault, Activity, Backup and Account. Press Ctrl K or Command K to jump to anything.'],
    ['A security check with real answers', 'It looks for weak and reused passwords on your device, and can compare them with a public list of leaked ones without revealing them.'] ] },
  { slug: 'digital-identity', title: 'Securing your digital identity', category: 'Security', excerpt: 'Your email account matters more than your bank password.', body: [
    ['Protect the email account first', 'Almost every other account can be reset through it. Give it your best password and turn on two-step sign-in.'],
    ['Share less of a document', 'When someone asks for ID, ask what they need. Cover the numbers they don\'t. When you send a copy, use a link that closes.'],
    ['Know what you own', 'Keep a list of your accounts. You can\'t close one you have forgotten.'] ] },
  { slug: 'teams', title: 'Password manager for teams', category: 'Guides', excerpt: 'How a small team can share access today.', body: [
    ['Share with links, not chat', 'A password pasted in a chat stays there for years. A share link that opens once leaves nothing behind.'],
    ['One owner for each shared account', 'Decide who keeps the master copy. They send links, and they change the password when someone leaves.'],
    ['What we don\'t have yet', 'PassVault has no shared team vaults today. They are part of the planned Team plan. If that matters to you, tell us what you need.'] ] },
];

export type Legal = { title: string; intro: string; sections: [string, string[]][] };
export const LEGAL: Record<'terms' | 'privacy' | 'cookies' | 'security', Legal> = {
  terms: { title: 'Terms of service', intro: 'The rules for using PassVault, in plain language.', sections: [
    ['Agreeing to these terms', ['By creating an account or using PassVault you agree to these terms. If you do not agree, do not use the service. You must be at least 18, or have a parent or guardian who agrees for you.']],
    ['Your account', ['Keep your master password and recovery code safe. You are responsible for what happens under your account.', 'We cannot reset your master password or decrypt your vault. If you lose both the password and the recovery code, your data cannot be recovered.']],
    ['Fair use', ['Do not use PassVault to break the law, to store or share things you have no right to, to attack or overload the service, or to try to reach other people\'s data.', 'We may suspend an account that does.']],
    ['Your content', ['What you store belongs to you. You give us permission only to store and transmit the encrypted copy so the service can work.']],
    ['Price', ['PassVault is free at the moment. If we introduce paid plans, you will only be charged if you choose one.']],
    ['No guarantees', ['PassVault is provided as it is. We work to keep it running and secure, but we cannot promise it will never fail. Keep your own copies of anything you cannot afford to lose.', 'As far as the law allows, we are not liable for lost data, lost profit or indirect damage. Nothing here removes rights that the law says you always have.']],
    ['Leaving', ['You can delete your account at any time under Settings. Deletion is immediate and permanent.']],
    ['Changes', ['If we change these terms in a way that matters, we will post the new version here with a new date. Continuing to use PassVault after that means you accept them.']],
    ['Contact', ['Use the contact page for any question about these terms.']] ] },
  privacy: { title: 'Privacy policy', intro: 'What we hold, what we can\'t see, and what you can do about it.', sections: [
    ['What we can\'t see', ['Your browser encrypts your vault before sending it. We cannot read item names, usernames, passwords, codes, expiry dates, notes, files, your name or your profile.', 'We never receive your master password or recovery code.']],
    ['What we store in readable form', ['Your email address, so you can sign in.', 'The number, type and size of your items, and when they were created or changed.', 'A history of account events, such as sign-ins, with the browser and type of device used.', 'Your two-step sign-in secret, if you turn that on.', 'If you turn alerts on: the dates to send your reminders and whether each is about a pass, password or document, but never its name. For notifications we also keep the address your browser gives us for that device.', 'Messages you send through the contact form, with the name and email you enter.']],
    ['IP addresses', ['We use your IP address to limit repeated attempts. We store only a scrambled form of it in a counter, which is removed after about a day once it is no longer active. Our hosting providers may keep their own short-term logs.']],
    ['How we use it', ['To run the service, keep it secure and answer you. We do not sell data, show ads or use tracking analytics.']],
    ['Who else is involved', ['Vercel hosts the website. Neon hosts the server and database, in Singapore.', 'If you turn on notifications, they travel through the service built into your browser, run by Google, Apple, Mozilla or Microsoft. The text is encrypted on the way. If email alerts are available and you turn them on, Brevo delivers them.', 'If you run the leak check, your browser asks Have I Been Pwned about the first five characters of a scrambled password. It does not learn the password.']],
    ['How long we keep it', ['Until you delete it, except account history, which is kept for a year. Deleting an item removes it from your vault, though encrypted copies may remain in your own backups until those are replaced or deleted. Deleting your account removes everything linked to it straight away. Our database provider keeps short-term recovery copies that expire by themselves.', 'Contact messages are kept until they are dealt with. Ask us to delete yours at any time.']],
    ['Your rights', ['You can see, correct, export and delete your data inside the app. For anything else, including a complaint, use the contact page. You may also complain to the data protection authority where you live.']],
    ['Changes', ['We will post any new version here with a new date.']] ] },
  cookies: { title: 'Cookie policy', intro: 'One cookie, and only when you sign in.', sections: [
    ['The cookie we set', ['pv_session keeps you signed in. It is set when you sign in, lasts up to 30 days, and is deleted when you sign out. Scripts cannot read it, and it is only sent to PassVault. The service can\'t work without it, so we don\'t ask for consent.']],
    ['Storage in your browser', ['We also keep a few things on your device: the key for your unlocked vault, in a form that can be used but not read, until it locks or you sign out; an encrypted copy of your vault, so it opens without internet, until you sign out or turn that off; a note that you have an active session, so the menu can say "Open vault"; a note that you closed the cookie notice; and copies of the app\'s own files, so it opens quickly.']],
    ['What we don\'t use', ['No advertising cookies, no analytics cookies and no cookies from other companies.']],
    ['Removing them', ['Sign out to remove the cookie and the key. You can clear the rest in your browser settings for this site.']] ] },
  security: { title: 'How we protect your vault', intro: 'What happens between typing your password and seeing your data.', sections: [
    ['From password to key', ['Your browser runs your master password through PBKDF2 with SHA-256, 600,000 times. The result is split in two. One half proves to the server that it is you. The other half unlocks your vault key and never leaves the device.', 'The server scrambles its half again with scrypt before storing it.']],
    ['Encrypting your data', ['A random 256-bit key encrypts every item with AES-256-GCM. The key itself is stored only in locked form, once under your master password and once under your recovery code.']],
    ['Sharing', ['Each share link has its own key, placed after the # in the address. Browsers do not send that part to servers. The server counts openings and closes the link at your limit.']],
    ['Linking a device', ['The QR code holds a one-time secret that locks your vault key. The server passes the locked key along and never sees the secret. A code works once, for three minutes, and needs your approval after both screens show the same number.']],
    ['Offline copy', ['The copy kept on your device is the same encrypted data the server has. Your master password opens it. Signing a device out from elsewhere removes the copy the next time that device is online.']],
    ['Signing in', ['Sessions use a cookie that scripts can\'t read. Repeated attempts are limited. Two-step codes work once. You can sign out any device from another one.']],
    ['Limits you should know', ['Encryption can\'t help if your device has malware, or if someone learns your master password.', 'Because the website delivers the code that encrypts your data, you are trusting us and our hosts to deliver the right code. This is true of every web-based vault.', 'PassVault has not had an outside security audit.']],
    ['Reporting a problem', ['If you find a security issue, use the contact page and choose "Security". Please give us time to fix it before you publish it.']] ] },
};
