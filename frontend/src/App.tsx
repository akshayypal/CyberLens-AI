import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Landing from './components/landing/Landing';
import Home from './pages/Home';
import History from './pages/History';
import Results from './pages/Results';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Domains from './pages/Domains';
import { AuthProvider } from './context/AuthContext';

import { TopbarProvider } from './context/TopbarContext';
import AppShell from './components/app/AppShell';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public landing */}
          <Route path="/" element={<Landing />} />

          {/* Auth routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* App section — all wrapped in the AppShell */}
          <Route
            path="/app/*"
            element={
              <TopbarProvider>
                <Routes>
                  <Route
                    path=""
                    element={
                      <AppShell>
                        <Home />
                      </AppShell>
                    }
                  />
                  <Route
                    path="history"
                    element={
                      <AppShell>
                        <History />
                      </AppShell>
                    }
                  />
                  <Route
                    path="scans/:id"
                    element={
                      <AppShell>
                        <Results />
                      </AppShell>
                    }
                  />
                  <Route
                    path="domains"
                    element={
                      <AppShell>
                        <Domains />
                      </AppShell>
                    }
                  />
                </Routes>
              </TopbarProvider>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
