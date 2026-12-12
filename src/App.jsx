import { Suspense, lazy } from 'react';
import { Link, Outlet, createBrowserRouter, useLocation } from 'react-router-dom';
import { common } from './lib/copy/index.js';
import { DemoProvider } from './components/DemoDialog.jsx';
import { UpdateToast } from './components/UpdateToast.jsx';
import { Footer, Header, JoinBar } from './components/Chrome.jsx';
import { usePage } from './components/usePage.js';
import Landing from './routes/Landing.jsx';

// The Scorecard, Resources and Partners are their own chunks: the landing page never loads it.
const Scorecard = lazy(() => import('./routes/Scorecard.jsx'));
const Resources = lazy(() => import('./routes/Resources.jsx'));
const Partners = lazy(() => import('./routes/Partners.jsx'));

/** The Scorecard is a focused flow with its own top bar and no footer or mobile bar. Every other page shares the chrome. */
function Layout() {
  const { pathname } = useLocation();
  const focused = pathname === '/scorecard';
  return (
    <DemoProvider>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); m?.focus(); m?.scrollIntoView(); }}>{common.a11y.skipToContent}</a>
      {focused ? null : <Header />}
      <Suspense fallback={<p role="status" className="route-loading">{common.loading.page}</p>}>
        <Outlet />
      </Suspense>
      {focused ? null : <Footer />}
      {focused ? null : <JoinBar />}
      <UpdateToast />
    </DemoProvider>
  );
}

function NotFound() {
  usePage(common.titles.notFound);
  return (
    <main id="main" tabIndex={-1} className="route-loading">
      <h1>{common.errors.notFound}</h1>
      <Link to="/" className="btn btn-primary">{common.buttons.goHome}</Link>
    </main>
  );
}

/** Root error page: one short message and a way home. Never the error text or a stack trace. */
function PageError() {
  return (
    <main id="main" tabIndex={-1} className="route-loading">
      <h1>{common.errors.page}</h1>
      <a href="/" className="btn btn-primary">{common.buttons.goHome}</a>
    </main>
  );
}

export const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <PageError />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/scorecard', element: <Scorecard /> },
      { path: '/resources', element: <Resources /> },
      { path: '/partners', element: <Partners /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
