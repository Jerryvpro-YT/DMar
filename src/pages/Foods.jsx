// src/pages/Foods.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import './Foods.css';

const Foods = () => {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const foodsQuery = collection(db, "foods");
      const foodsSnapshot = await getDocs(foodsQuery);
      
      const restaurantsList = await Promise.all(foodsSnapshot.docs.map(async (doc) => {
        const restaurantData = { id: doc.id, ...doc.data() };
        
        if (restaurantData.ownerId) {
          try {
            const ownerDoc = await getDoc(doc(db, "users", restaurantData.ownerId));
            if (ownerDoc.exists()) {
              restaurantData.owner = ownerDoc.data();
            }
          } catch (ownerError) {
            console.error("Error fetching owner:", ownerError);
          }
        }
        return restaurantData;
      }));
      
      // Sort restaurants: Open stores first, then Closed
      const sortedRestaurants = restaurantsList.sort((a, b) => {
        const statusOrder = { 'open': 1, 'closed': 2 };
        const orderA = statusOrder[a.status?.toLowerCase()] || 2;
        const orderB = statusOrder[b.status?.toLowerCase()] || 2;
        return orderA - orderB;
      });
      
      setRestaurants(sortedRestaurants);
    } catch (error) {
      console.error("Error fetching restaurants:", error);
      setError("Failed to load restaurants. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  };

  const getFilteredRestaurants = () => {
    let filtered = [...restaurants];
    
    if (searchTerm) {
      filtered = filtered.filter(restaurant => 
        restaurant.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        restaurant.cuisine?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (filterType === 'open') {
      filtered = filtered.filter(restaurant => restaurant.status === 'open');
    } else if (filterType === 'top') {
      filtered = filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (filterType === 'all') {
      // Keep open stores first (already sorted from fetch)
      filtered.sort((a, b) => {
        const statusOrder = { 'open': 1, 'closed': 2 };
        const orderA = statusOrder[a.status?.toLowerCase()] || 2;
        const orderB = statusOrder[b.status?.toLowerCase()] || 2;
        return orderA - orderB;
      });
    }
    
    return filtered;
  };

  const filteredRestaurants = getFilteredRestaurants();

  const getStatusColor = (status) => {
    switch(status?.toLowerCase()) {
      case 'open': return 'status-open';
      case 'closed': return 'status-closed';
      case 'unavailable': return 'status-unavailable';
      default: return 'status-open';
    }
  };

  const getStatusText = (status) => {
    switch(status?.toLowerCase()) {
      case 'open': return 'Open Now';
      case 'closed': return 'Closed Now';
      case 'unavailable': return 'Unavailable';
      default: return 'Open Now';
    }
  };

  const handleExplore = (restaurant) => {
    navigate('/menu', { state: { restaurant } });
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading restaurants...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <i className="fas fa-exclamation-circle"></i>
        <h3>{error}</h3>
        <button onClick={() => fetchRestaurants()}>Try Again</button>
      </div>
    );
  }

  return (
    <div className="foods-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-bg">
          <div className="hero-content">
            <h1 className="hero-title">
              A Taste of <span className="highlight">Myanmar</span>,<br />
              Just Like Home
            </h1>
            <p className="hero-subtitle">Your favorite Mohinga, just a tap away.</p>
            
            <div className="search-form">
              <div className="search-box">
                <i className="fas fa-search search-icon"></i>
                <input 
                  type="text" 
                  className="search-input"
                  placeholder="Search for restaurants, dishes or categories"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button className="search-btn">Search</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Restaurants Section */}
      <section className="restaurants-section">
        <div className="section-header">
          <div className="title-area">
            <h2>Available <span className="orange">Food Stores</span></h2>
            <p>Select a shop below to view its menu and order delicious food.</p>
          </div>
          
          <div className="filter-buttons">
            <button 
              className={`filter-btn ${filterType === 'all' ? 'active primary' : 'secondary'}`}
              onClick={() => setFilterType('all')}
            >
              All Shop
            </button>
            <button 
              className={`filter-btn ${filterType === 'top' ? 'active primary' : 'secondary'}`}
              onClick={() => setFilterType('top')}
            >
              Top Rated
            </button>
          </div>
        </div>

        <div className="cards-grid">
          {filteredRestaurants.length > 0 ? (
            filteredRestaurants.map((restaurant) => (
              <div className="food-card" key={restaurant.id}>
                <div className="card-image-wrapper">
                  <img 
                    src={restaurant.thumbnail || restaurant.images?.[0] || 'https://via.placeholder.com/420x240?text=No+Image'} 
                    alt={restaurant.title} 
                    className="card-img"
                  />
                  <div className={`status-badge ${getStatusColor(restaurant.status)}`}>
                    <span className={`status-dot ${getStatusColor(restaurant.status)}`}></span>
                    <span>{getStatusText(restaurant.status)}</span>
                  </div>
                </div>
                
                <div className="card-body">
                  <div className="card-header">
                    <h3 className="restaurant-name">{restaurant.title}</h3>
                    <span className="rating">
                      <i className="fas fa-star"></i> {restaurant.rating || '4.5'}
                    </span>
                  </div>
                  
                  <div className="card-info">
                    <span className="cuisine">
                      <i className="fas fa-utensils"></i> {restaurant.cuisine || 'Burmese'}
                    </span>
                    <span className="time">
                      <i className="fas fa-clock"></i> {restaurant.preparationTime || '20-30'} min
                    </span>
                  </div>
                  
                  <button 
                    className="explore-btn"
                    onClick={() => handleExplore(restaurant)}
                  >
                    Explore Menu
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <i className="fas fa-utensils empty-icon"></i>
              <h3>No restaurants found</h3>
              <p>Try adjusting your search or check back later.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Foods;