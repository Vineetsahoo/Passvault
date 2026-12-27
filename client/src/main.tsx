import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Outlet, useLocation, useRouteError } from 'react-router-dom';
import { RouterProvider } from 'react-router-dom';
import '@fontsource-variable/archivo/standard.css';
import '@fontsource-variable/newsreader/opsz.css';
import './index.css';
import { VaultProvider } from './lib/store.tsx';
import SiteLayout from './site/SiteLayout.tsx';
import { IconPaint } from './icons.tsx';
import { FEATURES, LEGAL, POSTS } from './site/content.ts';

const page = (load: () => Promise<any>, name = 'default') => { const C = lazy(async () => ({ default: (await load())[name] })); return <C />; };
const site = () => import('./pages/Pages.tsx'), features = () => import('./pages/Features.tsx');
const auth = () => import('./app/AuthPages.tsx'), vault = () => import('./app/VaultPages.tsx'), activity = () => import('./app/ActivityPages.tsx'), backup = () => import('./app/BackupPages.tsx'), account = () => import('./app/AccountPages.tsx');

const LegalPage = lazy(async () => ({ default: (await site()).LegalPage }));
const legal = (k: keyof typeof LEGAL) => <LegalPage key={k} page={k} />;

const NAMES: Record<string, string> = {
  '/features': 'Features', '/how-it-works': 'How it works', '/pricing': 'Pricing', '/faq': 'Questions', '/blog': 'Blog', '/about': 'About', '/contact': 'Contact', '/download': 'Get the app', '/signin': 'Sign in', '/signup': 'Create your vault', '/recover': 'Recover your vault', '/link': 'Link this device', '/scan': 'Scan any code', '/email-alerts': 'Email alerts',
  ...Object.fromEntries(Object.entries(LEGAL).map(([k, v]) => [`/${k}`, v.title])), ...Object.fromEntries(FEATURES.map((f) => [`/features/${f.slug}`, f.name])), ...Object.fromEntries(POSTS.map((p) => [`/blog/${p.slug}`, p.title])),
};
function Root() {
  const { pathname } = useLocation(), name = NAMES[pathname.replace(/\/$/, '')] ?? (pathname.startsWith('/dashboard') ? 'Your vault' : '');
  document.title = name ? `${name} | PassVault` : 'PassVault: every pass you own, one lock';
  return <><IconPaint /><Suspense fallback={<div className="min-h-dvh" />}><Outlet /></Suspense></>;
}
function Crash() {
  console.error(useRouteError());
  return <main className="grid min-h-dvh place-items-center p-6 text-center"><div><h1 className="title text-3xl">This page stopped working</h1><p className="mb-6 mt-2 text-ash">Your vault is safe. Reload to carry on.</p><button className="btn btn-red" onClick={() => location.reload()}>Reload</button></div></main>;
}

const router = createBrowserRouter([{ element: <Root />, errorElement: <Crash />, children: [
  { element: <SiteLayout />, children: [
    { path: '/', element: page(() => import('./pages/Home.tsx')) },
    { path: '/features', element: page(features, 'Features') }, { path: '/features/:slug', element: page(features, 'FeaturePage') },
    { path: '/how-it-works', element: page(site, 'HowItWorks') }, { path: '/pricing', element: page(site, 'Pricing') }, { path: '/faq', element: page(site, 'FAQ') },
    { path: '/blog', element: page(site, 'Blog') }, { path: '/blog/:slug', element: page(site, 'BlogPost') },
    { path: '/about', element: page(site, 'About') }, { path: '/contact', element: page(site, 'Contact') }, { path: '/download', element: page(site, 'DownloadNow') },
    ...(Object.keys(LEGAL) as (keyof typeof LEGAL)[]).map((k) => ({ path: `/${k}`, element: legal(k) })),
    { path: '*', element: page(site, 'NotFound') },
  ] },
  { path: '/scan', element: page(() => import('./pages/Scan.tsx')) },
  { path: '/email-alerts', element: page(() => import('./app/LinkPages.tsx'), 'EmailAlerts') },
  { path: '/s/:id', element: page(() => import('./pages/Shared.tsx')) },
  { element: <VaultProvider><Outlet /></VaultProvider>, children: [
    { path: '/signin', element: page(auth, 'SignIn') }, { path: '/signup', element: page(auth, 'SignUp') }, { path: '/recover', element: page(auth, 'Recover') }, { path: '/link', element: page(() => import('./app/LinkPages.tsx'), 'LinkDevice') },
    { path: '/dashboard', element: page(() => import('./app/AppLayout.tsx')), children: [
      { index: true, element: page(() => import('./app/Overview.tsx')) },
      { path: 'passwords', element: page(vault, 'Passwords') }, { path: 'passes', element: page(vault, 'Passes') }, { path: 'documents', element: page(vault, 'Documents') }, { path: 'transactions', element: page(vault, 'Transactions') }, { path: 'sharing', element: page(vault, 'Sharing') },
      { path: 'notifications', element: page(activity, 'Notifications') }, { path: 'monitoring', element: page(activity, 'Monitoring') }, { path: 'history', element: page(activity, 'History') },
      { path: 'backup', element: page(backup, 'BackUp') }, { path: 'devices', element: page(backup, 'Devices') },
      { path: 'user-profile', element: page(account, 'UserProfile') }, { path: 'settings', element: page(account, 'Settings') },
    ] },
  ] },
] }]);

createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>);
