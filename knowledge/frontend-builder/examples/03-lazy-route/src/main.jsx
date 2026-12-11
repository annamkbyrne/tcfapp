// Top-level lazy route with Suspense and an error boundary.
// https://react.dev/reference/react/lazy  https://react.dev/reference/react/Suspense
import { Component, Suspense, lazy, useState } from 'react';
import { createRoot } from 'react-dom/client';

// lazy() is called at module top level, never inside a component (that would reset state on every render).
const Results = lazy(() => import('./Results.jsx'));

class RouteErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div role="alert">
          <p>This screen didn't load. Check your connection and try again.</p>
          <button type="button" onClick={() => location.reload()}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [route, setRoute] = useState('home');
  return (
    <main>
      {route === 'home' ? (
        <>
          <h1>Funding Readiness Scorecard</h1>
          <button type="button" onClick={() => setRoute('results')}>See my results</button>
        </>
      ) : (
        <RouteErrorBoundary>
          <Suspense fallback={<p role="status">Loading your results…</p>}>
            <Results />
          </Suspense>
        </RouteErrorBoundary>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
