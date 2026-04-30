import React from "react";
import { useNavigate } from "react-router-dom";
import "./footer.css";

const Footer = () => {
  const navigate = useNavigate();

  const handleNavigation = (path) => {
    navigate(path);
    window.scrollTo(0, 0);
  };

  return (
    <footer className="footer">
      <div className="footer__container">
        
        {/* LEFT SECTION */}
        <div className="footer__brand">
          <h1 className="footer__logo" onClick={() => handleNavigation("/")} style={{ cursor: "pointer" }}>
            DMar
          </h1>

          <p className="footer__tagline">
            Connecting the Myanmar Community in Dubai for Homes & Food.
          </p>

          <div className="footer__socials">
            <span className="footer__social-icon" onClick={() => window.open("https://wa.me/", "_blank")} style={{ cursor: "pointer" }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M17 2.91005C16.0831 1.98416 14.991 1.25002 13.7875 0.750416C12.584 0.250812 11.2931 -0.00426317 9.99 5.38951e-05C4.53 5.38951e-05 0.0800002 4.45005 0.0800002 9.91005C0.0800002 11.6601 0.54 13.3601 1.4 14.8601L0 20.0001L5.25 18.6201C6.7 19.4101 8.33 19.8301 9.99 19.8301C15.45 19.8301 19.9 15.3801 19.9 9.92005C19.9 7.27005 18.87 4.78005 17 2.91005ZM9.99 18.1501C8.51 18.1501 7.06 17.7501 5.79 17.0001L5.49 16.8201L2.37 17.6401L3.2 14.6001L3 14.2901C2.17755 12.9771 1.74092 11.4593 1.74 9.91005C1.74 5.37005 5.44 1.67005 9.98 1.67005C12.18 1.67005 14.25 2.53005 15.8 4.09005C16.5676 4.85392 17.1759 5.7626 17.5896 6.76338C18.0033 7.76417 18.2142 8.83714 18.21 9.92005C18.23 14.4601 14.53 18.1501 9.99 18.1501ZM14.51 11.9901C14.26 11.8701 13.04 11.2701 12.82 11.1801C12.59 11.1001 12.43 11.0601 12.26 11.3001C12.09 11.5501 11.62 12.1101 11.48 12.2701C11.34 12.4401 11.19 12.4601 10.94 12.3301C10.69 12.2101 9.89 11.9401 8.95 11.1001C8.21 10.4401 7.72 9.63005 7.57 9.38005C7.43 9.13005 7.55 9.00005 7.68 8.87005C7.79 8.76005 7.93 8.58005 8.05 8.44005C8.17 8.30005 8.22 8.19005 8.3 8.03005C8.38 7.86005 8.34 7.72005 8.28 7.60005C8.22 7.48005 7.72 6.26005 7.52 5.76005C7.32 5.28005 7.11 5.34005 6.96 5.33005H6.48C6.31 5.33005 6.05 5.39005 5.82 5.64005C5.6 5.89005 4.96 6.49005 4.96 7.71005C4.96 8.93005 5.85 10.1101 5.97 10.2701C6.09 10.4401 7.72 12.9401 10.2 14.0101C10.79 14.2701 11.25 14.4201 11.61 14.5301C12.2 14.7201 12.74 14.6901 13.17 14.6301C13.65 14.5601 14.64 14.0301 14.84 13.4501C15.05 12.8701 15.05 12.3801 14.98 12.2701C14.91 12.1601 14.76 12.1101 14.51 11.9901Z" fill="#FFFDF5" fillOpacity="0.956863"/>
              </svg>
            </span>
            <span className="footer__social-icon" onClick={() => window.open("https://t.me/", "_blank")} style={{ cursor: "pointer" }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M5.764 17.225C6.354 16.965 7.014 16.916 7.632 17.086C8.402 17.296 9.197 17.402 10 17.4C14.585 17.4 18 14.114 18 9.7C18 5.286 14.585 2 10 2C5.415 2 2 5.287 2 9.7C2 11.97 2.896 13.972 4.466 15.376C4.75126 15.6287 4.98194 15.9369 5.14391 16.2818C5.30589 16.6268 5.39575 17.0011 5.408 17.382L5.764 17.225ZM10 0C15.634 0 20 4.127 20 9.7C20 15.273 15.633 19.4 10 19.4C9.02222 19.4012 8.04864 19.2721 7.105 19.016C6.9278 18.9673 6.73924 18.9811 6.571 19.055L4.586 19.931C4.46613 19.984 4.33508 20.0067 4.20437 19.9972C4.07367 19.9876 3.94731 19.9461 3.8364 19.8763C3.72549 19.8065 3.63344 19.7105 3.56833 19.5967C3.50322 19.483 3.46705 19.355 3.463 19.224L3.409 17.444C3.4051 17.3357 3.37924 17.2294 3.333 17.1314C3.28676 17.0334 3.2211 16.9458 3.14 16.874C1.195 15.134 0 12.616 0 9.7C0 4.127 4.366 0 10 0ZM3.995 12.537L6.932 7.877C7.0425 7.70155 7.18818 7.55092 7.35984 7.43462C7.53149 7.31831 7.7254 7.23886 7.92931 7.20127C8.13322 7.16368 8.34271 7.16878 8.54455 7.21624C8.74639 7.2637 8.9362 7.35249 9.102 7.477L11.438 9.227C11.5421 9.3056 11.669 9.34813 11.7995 9.34813C11.93 9.34813 12.0569 9.3056 12.161 9.227L15.316 6.832C15.737 6.512 16.287 7.016 16.005 7.463L13.068 12.123C12.9575 12.2984 12.8118 12.4491 12.6402 12.5654C12.4685 12.6817 12.2746 12.7611 12.0707 12.7987C11.8668 12.8363 11.6573 12.8312 11.4555 12.7838C11.2536 12.7363 11.0638 12.6475 10.898 12.523L8.562 10.773C8.45787 10.6944 8.33097 10.6519 8.2005 10.6519C8.07004 10.6519 7.94313 10.6944 7.839 10.773L4.684 13.17C4.263 13.489 3.713 12.985 3.995 12.537Z" fill="#FFFDF5" fillOpacity="0.956863"/>
              </svg>
            </span>
            <span className="footer__social-icon" onClick={() => window.open("https://facebook.com/", "_blank")} style={{ cursor: "pointer" }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 10C20 4.48 15.52 0 10 0C4.48 0 0 4.48 0 10C0 14.84 3.44 18.87 8 19.8V13H6V10H8V7.5C8 5.57 9.57 4 11.5 4H14V7H12C11.45 7 11 7.45 11 8V10H14V13H11V19.95C16.05 19.45 20 15.19 20 10Z" fill="#FFFDF5" fillOpacity="0.956863"/>
              </svg>
            </span>
          </div>
        </div>

        {/* LINKS SECTION */}
        <div className="footer__links">

          {/* COLUMN 1 - For Users */}
          <div className="footer__column">
            <h3 className="footer__column-title">For Users</h3>
            <ul className="footer__list">
              <li className="footer__item" onClick={() => handleNavigation("/rooms")}>Find Rooms</li>
              <li className="footer__item" onClick={() => handleNavigation("/foods")}>Order Food</li>
              <li className="footer__item" onClick={() => handleNavigation("/guide")}>How it works</li>
              <li className="footer__item" onClick={() => handleNavigation("/user-dashboard")}>User Dashboard</li>
              <li className="footer__item" onClick={() => handleNavigation("/about")}>About Us</li>
            </ul>
          </div>

          {/* COLUMN 2 - For Owners */}
          <div className="footer__column">
            <h3 className="footer__column-title">For Owners</h3>
            <ul className="footer__list">
              <li className="footer__item" onClick={() => handleNavigation("/owner-dashboard")}>List Your Property</li>
              <li className="footer__item" onClick={() => handleNavigation("/owner-dashboard")}>Post Your Menu</li>
              <li className="footer__item" onClick={() => handleNavigation("/guide")}>How it works</li>
              <li className="footer__item" onClick={() => handleNavigation("/owner-dashboard")}>Owner Dashboard</li>
              <li className="footer__item" onClick={() => handleNavigation("/about")}>About Us</li>
            </ul>
          </div>

          {/* COLUMN 3 - Support & Legal */}
          <div className="footer__column">
            <h3 className="footer__column-title">Support & Legal</h3>
            <ul className="footer__list">
              <li className="footer__item" onClick={() => handleNavigation("/guide")}>Help Center</li>
              <li className="footer__item" onClick={() => handleNavigation("/about")}>Contact Us</li>
              <li className="footer__item" onClick={() => handleNavigation("/privacy")}>Privacy Policy</li>
              <li className="footer__item" onClick={() => handleNavigation("/terms")}>Terms of Service</li>
            </ul>
          </div>

        </div>
      </div>

      {/* BOTTOM */}
      <div className="footer__bottom">
        <p className="footer__bottom-left">
          Designed for the Myanmar Community in Dubai.
        </p>
        <p className="footer__bottom-right">
          © 2026 DMar. All Rights Reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;