import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../firebase";
import { collection, getDocs, query, where, limit } from "firebase/firestore";
import "./Home.css";

// Import images properly for Vite build
import owner1 from "../assets/owner1.png";
import owner2 from "../assets/owner2.png";
import owner3 from "../assets/owner3.png";
import user1 from "../assets/user1.png";
import user2 from "../assets/user2.png";
import user3 from "../assets/user3.png";

function Home() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('owner');
  const [rooms, setRooms] = useState([]);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHomeData();
  }, []);

  const fetchHomeData = async () => {
    try {
      setLoading(true);
      
      const roomsQuery = query(
        collection(db, "rooms"),
        where("status", "==", "available"),
        limit(3)
      );
      const roomsSnapshot = await getDocs(roomsQuery);
      const roomsList = roomsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      const foodsQuery = query(
        collection(db, "foods"),
        where("status", "==", "open"),
        limit(3)
      );
      const foodsSnapshot = await getDocs(foodsQuery);
      const foodsList = foodsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setRooms(roomsList);
      setFoods(foodsList);
    } catch (error) {
      console.error("Error fetching home data:", error);
    } finally {
      setLoading(false);
    }
  };

  const steps = activeTab === 'owner' ? [
    { num: "01", title: "Create Profile", desc: "Sign up as an owner & set up your business profile.", img: owner1 },
    { num: "02", title: "Post Your Listing", desc: "Upload photos & videos of your room or food menu.", img: owner2 },
    { num: "03", title: "Reach Community", desc: "Manage inquiries from the dashboard & close deals.", img: owner3 }
  ] : [
    { num: "01", title: "Explore Listings", desc: "Browse verified homes & authentic Burmese food.", img: user1 },
    { num: "02", title: "Direct Contact", desc: "Connect with owners instantly via WhatsApp or Call.", img: user2 },
    { num: "03", title: "Secure Your Deal", desc: "Schedule viewings & enjoy your new home or meal.", img: user3 }
  ];

  const getAmenitiesDisplay = (amenities) => {
    if (!amenities || amenities.length === 0) return null;
    return amenities.slice(0, 3).map((amenity, idx) => (
      <span key={idx} className="hm-amenity">
        <i className={`fa-solid ${
          amenity.toLowerCase().includes("aircon") || amenity.toLowerCase().includes("ac") ? "fa-wind" : 
          amenity.toLowerCase().includes("kitchen") ? "fa-utensils" : 
          amenity.toLowerCase().includes("wifi") ? "fa-wifi" : 
          amenity.toLowerCase().includes("parking") ? "fa-parking" :
          amenity.toLowerCase().includes("pool") ? "fa-swimmer" :
          amenity.toLowerCase().includes("gym") ? "fa-dumbbell" :
          amenity.toLowerCase().includes("tv") ? "fa-tv" :
          amenity.toLowerCase().includes("washer") ? "fa-tshirt" :
          amenity.toLowerCase().includes("balcony") ? "fa-building" :
          amenity.toLowerCase().includes("pet") ? "fa-paw" : "fa-check"
        }`}></i>
        {amenity}
      </span>
    ));
  };

  const getStatusColor = (status) => {
    switch(status?.toLowerCase()) {
      case 'open': return 'open-now';
      case 'closed': return 'closed-now';
      default: return 'open-now';
    }
  };

  if (loading) {
    return (
      <div className="hm-home-wrapper">
        <div className="hm-loading-container">
          <div className="hm-loading-spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="hm-home-wrapper">
      {/* SECTION 1: HERO */}
      <section className="hm-hero-section">
        <div className="hm-hero-container">
          <div className="hm-hero-left">
            <div className="hm-hero-badge">
              <span className="hm-dot"></span> CONNECTING MYANMAR EXPATS IN DUBAI
            </div>
            <h1 className="hm-hero-title">
              Your <span className="hm-highlight-text">Myanmar</span> <br />
              Community <br />
              In Dubai
            </h1>
            <p className="hm-hero-description">
              Find the perfect room to stay or taste authentic <br />
              Myanmar food delivered right to your door.
            </p>
            <div className="hm-hero-btns">
              <button className="hm-btn-fill" onClick={() => navigate('/rooms')}>
                <i className="fa-solid fa-house"></i> Find a Room
              </button>
              <button className="hm-btn-outline-orange" onClick={() => navigate('/foods')}>
                <i className="fa-solid fa-utensils"></i> Order Food
              </button>
            </div>
          </div>
          <div className="hm-hero-right"></div>
        </div>
        <div className="hm-hero-bg-glow"></div>
      </section>

      {/* SECTION 2: AVAILABLE ROOMS */}
      <section className="hm-rooms-section">
        <div className="hm-rooms-container">
          <div className="hm-rooms-header">
            <div className="hm-header-left">
              <span className="hm-status-badge-top">AVAILABLE NOW</span>
              <h2 className="hm-section-title">Available Rooms</h2>
              <p className="hm-section-subtitle">Find a comfortable place to stay.</p>
            </div>
            <button className="hm-view-all-link" onClick={() => navigate('/rooms')}>
              View All <i className="fa-solid fa-arrow-right"></i>
            </button>
          </div>

          <div className="hm-rooms-grid">
            {rooms.length > 0 ? (
              rooms.map((room) => (
                <div className="hm-room-card" key={room.id}>
                  <div className="hm-room-image-wrapper">
                    <img 
                      src={room.thumbnail || room.images?.[0] || 'https://via.placeholder.com/400x250?text=No+Image'} 
                      alt={room.title} 
                      className="hm-room-img" 
                    />
                    <span className="hm-room-status-tag">Available</span>
                  </div>
                  <div className="hm-room-info">
                    <div className="hm-room-title-row">
                      <h3 className="hm-room-name">{room.title || 'Untitled'}</h3>
                      <span className="hm-room-price">AED {room.price || 'N/A'}</span>
                    </div>
                    <p className="hm-room-loc">
                      <i className="fa-solid fa-location-dot"></i> {room.location || 'Location not specified'}
                    </p>
                    <div className="hm-amenities-container">
                      {getAmenitiesDisplay(room.amenities)}
                      {room.amenities?.length > 3 && (
                        <span className="hm-amenity-more">+{room.amenities.length - 3}</span>
                      )}
                    </div>
                    <button 
                      className="hm-detail-button"
                      onClick={() => navigate('/rooms')}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="hm-empty-state">
                <i className="fa-solid fa-home"></i>
                <p>No rooms available at the moment</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 3: FOOD DELIVERY */}
      <section className="hm-foods-section">
        <div className="hm-rooms-container">
          <div className="hm-rooms-header">
            <div className="hm-header-left">
              <span className="hm-status-badge-top hm-food-badge">TASTE OF HOME</span>
              <h2 className="hm-section-title">Food Delivery</h2>
              <p className="hm-section-subtitle">
                Authentic Myanmar Food Delivered (<span style={{ color: "#e69138" }}>COD only</span>)
              </p>
            </div>
            <button className="hm-view-all-link" onClick={() => navigate('/foods')}>
              View All <i className="fa-solid fa-arrow-right"></i>
            </button>
          </div>
          <div className="hm-rooms-grid">
            {foods.length > 0 ? (
              foods.map((shop) => (
                <div className="hm-room-card hm-food-card" key={shop.id}>
                  <div className="hm-room-image-wrapper">
                    <img 
                      src={shop.thumbnail || shop.images?.[0] || 'https://via.placeholder.com/400x250?text=No+Image'} 
                      alt={shop.title} 
                      className="hm-room-img" 
                    />
                    <span className={`hm-status-tag ${getStatusColor(shop.status)}`}>
                      <span className="hm-status-dot"></span> {shop.status === 'open' ? 'Open Now' : 'Closed Now'}
                    </span>
                  </div>
                  <div className="hm-room-info">
                    <div className="hm-room-title-row">
                      <h3 className="hm-room-name">{shop.title || 'Untitled'}</h3>
                      <span className="hm-food-rating">
                        <i className="fa-solid fa-star"></i> {shop.rating || '4.5'}
                      </span>
                    </div>
                    <p className="hm-room-loc">
                      <i className="fa-solid fa-utensils"></i> {shop.cuisine || 'Myanmar Cuisine'} • {shop.menuItems?.length || 0} items available
                    </p>
                    <button 
                      className="hm-explore-button"
                      onClick={() => navigate('/menu', { state: { restaurant: shop } })}
                    >
                      Explore Menu
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="hm-empty-state">
                <i className="fa-solid fa-utensils"></i>
                <p>No restaurants available at the moment</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 4: COMMUNITY */}
      <section className="hm-community-section">
        <div className="hm-community-container">
          <div className="hm-community-content">
            <span className="hm-community-badge">ABOUT OUR COMMUNITY</span>
            <h2 className="hm-community-title">Built by the Community, For the Community</h2>
            <p className="hm-community-text">
              We built this platform to make life easier for Myanmar expats living in Dubai. 
              Whether you're looking for a cozy bedspace or craving a warm bowl of Mohinga, 
              we connect you directly with trusted owners.
            </p>
          </div>
          <div className="hm-community-stats-wrapper">
            <div className="hm-stats-top-row">
              <div className="hm-stat-box">
                <div className="hm-stat-icon"><i className="fa-solid fa-list-ul"></i></div>
                <h3 className="hm-stat-number">500+</h3>
                <p className="hm-stat-desc">Active Listings</p>
              </div>
              <div className="hm-stat-box">
                <div className="hm-stat-icon"><i className="fa-solid fa-hand-holding-dollar"></i></div>
                <h3 className="hm-stat-number">COD</h3>
                <p className="hm-stat-desc">Cash on Delivery</p>
              </div>
            </div>
            <div className="hm-stats-bottom-row">
              <div className="hm-stat-box">
                <div className="hm-stat-icon"><i className="fa-solid fa-users-viewfinder"></i></div>
                <h3 className="hm-stat-number">100%</h3>
                <p className="hm-stat-desc">Community Focus</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: STEPS */}
      <section className="hm-steps-section">
        <div className="hm-container">
          <h2 className="hm-steps-title">SIMPLE STEPS TO GET STARTED</h2>
          <p className="hm-steps-subtitle">Whether you're looking for a home or listing your services, we make it easy.</p>
          
          <div className="hm-toggle-container">
            <button 
              className={`hm-toggle-btn ${activeTab === 'user' ? 'hm-active' : ''}`} 
              onClick={() => setActiveTab('user')}
            >User</button>
            <button 
              className={`hm-toggle-btn ${activeTab === 'owner' ? 'hm-active' : ''}`} 
              onClick={() => setActiveTab('owner')}
            >Owner</button>
          </div>

          <div className="hm-steps-grid">
            {steps.map((step, index) => (
              <div className="hm-step-card" key={index}>
                <div className="hm-step-img-box">
                   <img src={step.img} alt={step.title} />
                </div>
                <div className="hm-step-content">
                  <h3><span>{step.num}</span> {step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <button className="hm-btn-guide" onClick={() => navigate('/guide')}>Learn More in Full Guide</button>
        </div>
      </section>
    </div>
  );
}

export default Home;