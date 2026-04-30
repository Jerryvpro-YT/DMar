import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import Lenis from "@studio-freight/lenis";

import Login from "./authorization/login";
import Signup from "./authorization/signup";
import Nav from "./Nav/nav";
import Home from "./pages/Home";
import Rooms from "./pages/Rooms.jsx";
import Foods from "./pages/Foods";
import Menu from "./pages/Menu";  // 👈 ADD THIS IMPORT
import Guide from "./pages/Guide";
import About from "./pages/About";
import UserDashboard from "./pages/UserDashboard";
import OwnerDashboard from "./pages/OwnerDashboard";
import Footer from "./Footer/footer";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Lenis smooth scroll setup
    const lenis = new Lenis({
      smooth: true,
      lerp: 0.1,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  // Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  // Layout wrapper for pages with Nav and Footer
  const Layout = ({ children }) => (
    <>
      <Nav />
      {children}
      <Footer />
    </>
  );

  // Layout without Nav/Footer for Menu (optional - you can also use Layout if you want nav)
  const MenuLayout = ({ children }) => (
    <>
      <Nav />
      {children}
      <Footer />
    </>
  );

  return (
    <Router>
      <Routes>
        {/* Auth Routes - If logged in, redirect to home */}
        <Route
          path="/login"
          element={
            !user ? (
              <Layout>
                <Login />
              </Layout>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/signup"
          element={
            !user ? (
              <Layout>
                <Signup />
              </Layout>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Public Routes - Everyone can see these pages */}
        <Route
          path="/"
          element={
            <Layout>
              <Home />
            </Layout>
          }
        />

        <Route
          path="/rooms"
          element={
            <Layout>
              <Rooms />
            </Layout>
          }
        />

        <Route
          path="/foods"
          element={
            <Layout>
              <Foods />
            </Layout>
          }
        />

        {/* 👈 ADD THIS MENU ROUTE */}
        <Route
          path="/menu"
          element={
            <MenuLayout>
              <Menu />
            </MenuLayout>
          }
        />

        <Route
          path="/guide"
          element={
            <Layout>
              <Guide />
            </Layout>
          }
        />

        <Route
          path="/about"
          element={
            <Layout>
              <About />
            </Layout>
          }
        />

        {/* Protected Route - Dashboard requires login */}
        <Route
          path="/user-dashboard"
          element={
            user ? (
              <Layout>
                <UserDashboard />
              </Layout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/owner-dashboard"
          element={
            user ? (
              <Layout>
                <OwnerDashboard />
              </Layout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Catch all - redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;