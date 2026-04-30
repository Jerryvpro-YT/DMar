import React, { useEffect, useState } from 'react';
import './About.css';

const About = () => {
  const [counters, setCounters] = useState({
    listings: 0,
    codOrders: 0,
    responseTime: 0
  });

  useEffect(() => {
    const observerOptions = {
      threshold: 0.3,
      rootMargin: '0px'
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate');
          
          // Start counter animation for stats
          if (entry.target.classList.contains('about-stats-container')) {
            animateCounters();
          }
        }
      });
    }, observerOptions);

    const elements = document.querySelectorAll('.animate-on-scroll');
    elements.forEach(el => observer.observe(el));

    return () => {
      elements.forEach(el => observer.unobserve(el));
    };
  }, []);

  const animateCounters = () => {
    const targets = [
      { element: document.querySelector('.counter-listings'), target: 128 },
      { element: document.querySelector('.counter-cod'), target: 100 },
      { element: document.querySelector('.counter-time'), target: 15 }
    ];

    targets.forEach(({ element, target }) => {
      if (!element) return;
      let current = 0;
      const increment = target / 50;
      const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
          element.textContent = target;
          clearInterval(timer);
        } else {
          element.textContent = Math.floor(current);
        }
      }, 20);
    });
  };

  return (
    <>
      {/* Hero Section - Full Screen Video Style */}
      <section className="about-hero-premium">
        <div className="about-hero-bg-gradient"></div>
        <div className="about-hero-particle"></div>
        <div className="about-hero-content-premium">
          <div className="about-hero-badge-premium">
            <span className="about-hero-badge-text">Since 2024</span>
            <span className="about-hero-badge-dot"></span>
            <span className="about-hero-badge-text">Community First</span>
          </div>
          <h1 className="about-hero-title-premium">
            Where Myanmar 
            <span className="about-hero-title-gradient"> Expats</span> 
            <br />Find Their Second Home
          </h1>
          <p className="about-hero-subtitle-premium">
            Bridging the gap between authentic Myanmar cuisine and comfortable living spaces 
            for the Myanmar community in Dubai.
          </p>
          <div className="about-hero-buttons">
            <button className="about-hero-primary" onClick={() => window.location.href = '/rooms'}>
              Start Exploring
              <i className="fas fa-arrow-right"></i>
            </button>
            <button className="about-hero-secondary" onClick={() => window.location.href = '/foods'}>
              Order Food Now
              <i className="fas fa-utensils"></i>
            </button>
          </div>
        </div>
        <div className="about-hero-scroll">
          <span>Scroll to discover</span>
          <div className="about-hero-scroll-mouse"></div>
        </div>
      </section>

      {/* Mission Section - Split Screen with Parallax */}
      <section className="about-mission-premium">
        <div className="about-mission-inner">
          <div className="about-mission-left animate-on-scroll">
            <div className="about-mission-icon-box">
              <i className="fas fa-bullseye"></i>
            </div>
            <h2>Our Mission</h2>
            <p>
              Moving to a new country is challenging. <strong>Dubai Myanmar Hub</strong> was created to 
              bridge the gap for Myanmar expats living in the UAE, making your transition smoother 
              and your stay more enjoyable.
            </p>
            <div className="about-mission-features">
              <div className="about-mission-feature">
                <i className="fas fa-home"></i>
                <span>Safe Accommodation</span>
              </div>
              <div className="about-mission-feature">
                <i className="fas fa-utensils"></i>
                <span>Authentic Food</span>
              </div>
              <div className="about-mission-feature">
                <i className="fas fa-users"></i>
                <span>Community Driven</span>
              </div>
            </div>
          </div>
          <div className="about-mission-right animate-on-scroll">
            <div className="about-mission-grid">
              <div className="about-mission-grid-item about-mission-grid-main">
                <img 
                  src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800" 
                  alt="Myanmar Food"
                />
                <div className="about-mission-grid-overlay">
                  <span>Authentic Myanmar Cuisine</span>
                </div>
              </div>
              <div className="about-mission-grid-item">
                <img 
                  src="https://images.unsplash.com/photo-1611892440504-42a792e24d32?q=80&w=500" 
                  alt="Cozy Room"
                />
              </div>
              <div className="about-mission-grid-item">
                <img 
                  src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=500" 
                  alt="Community"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section - Modern Cards */}
      <section className="about-values-premium">
        <div className="about-values-header animate-on-scroll">
          <span className="about-values-badge">Core Values</span>
          <h2>What Drives Us</h2>
          <p>Our principles that guide everything we do</p>
        </div>
        <div className="about-values-grid">
          <div className="about-value-card animate-on-scroll">
            <div className="about-value-icon">
              <i className="fas fa-handshake"></i>
              <div className="about-value-icon-bg"></div>
            </div>
            <h3>Trust & Transparency</h3>
            <p>We build trust through verified owners and transparent communication.</p>
          </div>
          <div className="about-value-card animate-on-scroll">
            <div className="about-value-icon">
              <i className="fas fa-heart"></i>
              <div className="about-value-icon-bg"></div>
            </div>
            <h3>Community First</h3>
            <p>Everything we do is designed to benefit and strengthen our community.</p>
          </div>
          <div className="about-value-card animate-on-scroll">
            <div className="about-value-icon">
              <i className="fas fa-bolt"></i>
              <div className="about-value-icon-bg"></div>
            </div>
            <h3>Simplicity</h3>
            <p>No hidden fees, no complicated processes. Just simple connections.</p>
          </div>
        </div>
      </section>
      

      {/* How It Works - Timeline Style */}
      <section className="about-steps-premium">
        <div className="about-steps-header animate-on-scroll">
          <span className="about-steps-badge">Simple Process</span>
          <h2>How It Works</h2>
          <p>Three simple steps to get started</p>
        </div>
        <div className="about-steps-timeline">
          <div className="about-step animate-on-scroll">
            <div className="about-step-number">01</div>
            <div className="about-step-content">
              <div className="about-step-icon">
                <i className="fas fa-search"></i>
              </div>
              <h3>Browse & Explore</h3>
              <p>Discover rooms and food options from our curated listings.</p>
            </div>
            <div className="about-step-line"></div>
          </div>
          <div className="about-step animate-on-scroll">
            <div className="about-step-number">02</div>
            <div className="about-step-content">
              <div className="about-step-icon">
                <i className="fas fa-comment-dots"></i>
              </div>
              <h3>Connect & Order</h3>
              <p>Request rooms or order food directly with Cash on Delivery.</p>
            </div>
            <div className="about-step-line"></div>
          </div>
          <div className="about-step animate-on-scroll">
            <div className="about-step-number">03</div>
            <div className="about-step-content">
              <div className="about-step-icon">
                <i className="fas fa-smile-wink"></i>
              </div>
              <h3>Enjoy & Thrive</h3>
              <p>Settle into your new home or enjoy authentic Myanmar cuisine.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section - Bold */}
      <section className="about-cta-premium">
        <div className="about-cta-premium-bg">
          <div className="about-cta-premium-overlay"></div>
          <div className="about-cta-premium-content animate-on-scroll">
            <h2>Ready to Find Your New Home?</h2>
            <p>Join the Myanmar expat community in Dubai today</p>
            <div className="about-cta-premium-buttons">
              <button className="about-cta-premium-primary" onClick={() => window.location.href = '/rooms'}>
                Get Started Now
                <i className="fas fa-arrow-right"></i>
              </button>
              <button className="about-cta-premium-secondary" onClick={() => window.location.href = '/foods'}>
                Order Food
                <i className="fas fa-utensils"></i>
              </button>
            </div>
          </div>
        </div>
      </section>

      
    </>
  );
};

export default About;