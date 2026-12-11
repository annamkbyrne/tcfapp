import { Suspense, lazy } from 'react';
import { Link, Outlet, createBrowserRouter } from 'react-router-dom';
import { common } from './lib/copy/index.js';
import { DemoProvider } from './components/DemoDialog.jsx';
import { UpdateToast } from './components/UpdateToast.jsx';
import Landing from './routes/Landing.jsx';

// The Scorecard is its own chunk: the landing page never loads it.
const Scorecard = lazy(() => import('./routes/Scorecard.jsx'));

function Layout() {
  return (
    <DemoProvider>
      <Suspense fallback={<p role="status" className="route-loading">{common.loading.page}</p>}>
        <Outlet />
      </Suspense>
      <UpdateToast />
    </DemoProvider>
  );
}

function NotFound() {
  return (
    <main id="main" className="route-loading">
      <h1>{common.errors.notFound}</h1>
      <Link to="/" className="btn btn-primary">{common.buttons.goHome}</Link>
    </main>
  );
}

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/scorecard', element: <Scorecard /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
