// src/pages/Rooms.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { collection, getDocs, doc, getDoc, addDoc } from 'firebase/firestore';
import './Rooms.css';

const locations = [
  "Anywhere", "Deria", "Bur Dubai", "Al Nahda", "Al Karama", "Al Qusais", 
  "Al Rigga", "International City", "Dubai Marina", "Jumeirah", "Al Barsha", 
  "Business Bay", "Downtown Dubai", "Muhaisnah", "Satwa", "Al Quoz", "Others"
];

const Rooms = () => {
  const navigate = useNavigate();
  const [selectedLoc, setSelectedLoc] = useState("Anywhere");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  const [error, setError] = useState(null);
  const [fullscreenImage, setFullscreenImage] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  
  // Filter states
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [bedrooms, setBedrooms] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [sortBy, setSortBy] = useState('status');
  
  // Available amenities list
  const availableAmenities = ['WiFi', 'AC', 'Kitchen', 'Parking', 'Pool', 'Gym', 'TV', 'Washer', 'Balcony', 'Pet Friendly'];
  
  // Toast state
  const [toast, setToast] = useState({ show: false, message: '', type: '' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
  };

  // Get current user and role
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          setUserRole(userDoc.data().accountType);
        }
      } else {
        setUserRole(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch rooms from Firebase
  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const roomsQuery = collection(db, "rooms");
      const roomsSnapshot = await getDocs(roomsQuery);
      
      const roomsList = await Promise.all(roomsSnapshot.docs.map(async (doc) => {
        const roomData = { id: doc.id, ...doc.data() };
        
        if (roomData.ownerId) {
          try {
            const ownerDoc = await getDoc(doc(db, "users", roomData.ownerId));
            if (ownerDoc.exists()) {
              roomData.owner = ownerDoc.data();
            }
          } catch (ownerError) {
            console.error("Error fetching owner:", ownerError);
          }
        }
        return roomData;
      }));
      
      setRooms(roomsList);
    } catch (error) {
      console.error("Error fetching rooms:", error);
      setError("Failed to load rooms. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  };

  // Check if room can be requested
  const canRequestRoom = (room) => {
    const status = room.status?.toLowerCase();
    return status === 'available';
  };

  // Apply all filters and sorting
  const getFilteredAndSortedRooms = () => {
    let filtered = rooms.filter(room => {
      if (selectedLoc !== "Anywhere") {
        const roomLocation = room.location || "";
        if (!roomLocation.toLowerCase().includes(selectedLoc.toLowerCase())) return false;
      }
      
      if (priceRange.min && room.price < parseFloat(priceRange.min)) return false;
      if (priceRange.max && room.price > parseFloat(priceRange.max)) return false;
      
      if (bedrooms && room.bedrooms) {
        if (bedrooms === '5+' && parseInt(room.bedrooms) < 5) return false;
        if (bedrooms !== '5+' && parseInt(room.bedrooms) !== parseInt(bedrooms)) return false;
      }
      
      if (selectedAmenities.length > 0) {
        const roomAmenities = room.amenities || [];
        const hasAllAmenities = selectedAmenities.every(amenity => roomAmenities.includes(amenity));
        if (!hasAllAmenities) return false;
      }
      
      return true;
    });
    
    if (sortBy === 'status') {
      const statusOrder = { 'available': 1, 'rented': 2, 'maintenance': 3 };
      filtered.sort((a, b) => {
        const orderA = statusOrder[a.status?.toLowerCase()] || 99;
        const orderB = statusOrder[b.status?.toLowerCase()] || 99;
        return orderA - orderB;
      });
    } else if (sortBy === 'price-asc') {
      filtered.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price-desc') {
      filtered.sort((a, b) => (b.price || 0) - (a.price || 0));
    }
    
    return filtered;
  };

  const filteredRooms = getFilteredAndSortedRooms();

  const getAmenityIcon = (amenity) => {
    const lowerAmenity = amenity.toLowerCase();
    if (lowerAmenity.includes("aircon") || lowerAmenity.includes("ac")) return "fa-wind";
    if (lowerAmenity.includes("kitchen")) return "fa-utensils";
    if (lowerAmenity.includes("wifi")) return "fa-wifi";
    if (lowerAmenity.includes("parking")) return "fa-parking";
    if (lowerAmenity.includes("pool")) return "fa-swimmer";
    if (lowerAmenity.includes("gym")) return "fa-dumbbell";
    if (lowerAmenity.includes("tv")) return "fa-tv";
    if (lowerAmenity.includes("washer")) return "fa-tshirt";
    if (lowerAmenity.includes("balcony")) return "fa-building";
    if (lowerAmenity.includes("pet")) return "fa-paw";
    return "fa-check";
  };

  const getAmenitiesDisplay = (amenities) => {
    if (!amenities || amenities.length === 0) {
      return <span className="hm-amenity">No amenities</span>;
    }
    return amenities.slice(0, 4).map((amenity, idx) => (
      <span key={idx} className="hm-amenity">
        <i className={`fa-solid ${getAmenityIcon(amenity)}`}></i>
        {amenity}
      </span>
    ));
  };

  const toggleAmenity = (amenity) => {
    setSelectedAmenities(prev =>
      prev.includes(amenity)
        ? prev.filter(a => a !== amenity)
        : [...prev, amenity]
    );
  };

  const clearFilters = () => {
    setPriceRange({ min: '', max: '' });
    setBedrooms('');
    setSelectedAmenities([]);
    setSortBy('status');
  };

  const getStatusColor = (status) => {
    switch(status?.toLowerCase()) {
      case 'available': return 'status-available';
      case 'rented': return 'status-rented';
      case 'maintenance': return 'status-maintenance';
      default: return 'status-available';
    }
  };

  const getStatusText = (status) => {
    switch(status?.toLowerCase()) {
      case 'available': return 'Available';
      case 'rented': return 'Rented';
      case 'maintenance': return 'Maintenance';
      default: return 'Available';
    }
  };

  // Handle Request - Saves to Firestore
  const handleRequest = async (room) => {
    if (!currentUser) {
      showToast('Please login to send a request', 'error');
      return;
    }

    if (currentUser.uid === room.ownerId) {
      showToast('You cannot request your own room', 'error');
      return;
    }

    // Check if room is available
    if (!canRequestRoom(room)) {
      showToast(`This room is ${getStatusText(room.status)} and cannot be requested.`, 'error');
      return;
    }

    try {
      const userDoc = await getDoc(doc(db, "users", currentUser.uid));
      const userData = userDoc.exists() ? userDoc.data() : {};
      
      await addDoc(collection(db, "requests"), {
        roomId: room.id,
        roomTitle: room.title,
        roomPrice: room.price,
        roomLocation: room.location,
        roomImage: room.thumbnail || room.images?.[0] || '',
        userId: currentUser.uid,
        userName: userData?.fullName || currentUser.email?.split('@')[0] || 'User',
        userEmail: currentUser.email,
        userPhone: userData?.phoneNumber || '',
        ownerId: room.ownerId,
        ownerName: room.ownerName,
        status: 'pending',
        message: `I'm interested in renting ${room.title}`,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      showToast('Request sent successfully! Owner will contact you soon.', 'success');
    } catch (error) {
      console.error("Error sending request:", error);
      showToast('Failed to send request. Please try again.', 'error');
    }
  };

  // Get user data for current user
  const [userData, setUserData] = useState(null);
  
  useEffect(() => {
    const fetchUserData = async () => {
      if (currentUser) {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        if (userDoc.exists()) {
          setUserData(userDoc.data());
        }
      }
    };
    fetchUserData();
  }, [currentUser]);

  if (loading) {
    return (
      <div className="hm-loading">
        <div className="loading-spinner"></div>
        <p>Loading rooms...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="hm-error">
        <i className="fa-solid fa-circle-exclamation"></i>
        <h3>{error}</h3>
        <button onClick={() => fetchRooms()}>Try Again</button>
      </div>
    );
  }

  return (
    <div className="hm-rooms-page">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`hm-toast ${toast.type}`}>
          <div className="hm-toast-content">
            {toast.type === 'success' && <i className="fa-solid fa-check-circle"></i>}
            {toast.type === 'error' && <i className="fa-solid fa-exclamation-circle"></i>}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* HEADER with Filters */}
      <header className="hm-rooms-header-main">
        <h1 className="hm-rooms-main-title">Find Your Room Anywhere in Dubai</h1>
        
        {/* Location Chips */}
        <div className="hm-rooms-chip-group">
          {locations.map((loc) => (
            <button 
              key={loc} 
              className={`hm-rooms-chip ${selectedLoc === loc ? 'hm-active' : ''}`} 
              onClick={() => setSelectedLoc(loc)}
            >
              {loc}
            </button>
          ))}
        </div>
        
        {/* Filter Bar - Button on Right Side */}
        <div className="hm-filter-bar">
          <button 
            className={`hm-filter-btn ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <i className="fas fa-sliders-h"></i>
            Filters
          </button>
        </div>
        
        {/* Filter Panel */}
        {showFilters && (
          <div className="hm-filter-panel">
            <div className="hm-filter-group">
              <label>Sort By</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="status">Status (Available First)</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
            
            <div className="hm-filter-group">
              <label>Price Range (AED/month)</label>
              <div className="hm-price-inputs">
                <input 
                  type="number" 
                  placeholder="Min" 
                  value={priceRange.min}
                  onChange={(e) => setPriceRange({...priceRange, min: e.target.value})}
                  min="0"
                />
                <span>-</span>
                <input 
                  type="number" 
                  placeholder="Max" 
                  value={priceRange.max}
                  onChange={(e) => setPriceRange({...priceRange, max: e.target.value})}
                  min="0"
                />
              </div>
            </div>
            
            <div className="hm-filter-group">
              <label>Bedrooms</label>
              <select value={bedrooms} onChange={(e) => setBedrooms(e.target.value)}>
                <option value="">Any</option>
                <option value="1">1 Bedroom</option>
                <option value="2">2 Bedrooms</option>
                <option value="3">3 Bedrooms</option>
                <option value="4">4 Bedrooms</option>
                <option value="5+">5+ Bedrooms</option>
              </select>
            </div>
            
            {selectedAmenities.length > 0 && (
              <div className="hm-selected-amenities">
                {selectedAmenities.map(amenity => (
                  <span key={amenity} className="hm-selected-amenity">
                    <i className={`fa-solid ${getAmenityIcon(amenity)}`}></i>
                    {amenity}
                    <button onClick={() => toggleAmenity(amenity)}>×</button>
                  </span>
                ))}
              </div>
            )}
            
            <div className="hm-filter-group">
              <label>Amenities (click to add)</label>
              <div className="hm-amenities-filter">
                {availableAmenities.map(amenity => (
                  <button
                    key={amenity}
                    className={`hm-amenity-pill ${selectedAmenities.includes(amenity) ? 'active' : ''}`}
                    onClick={() => toggleAmenity(amenity)}
                  >
                    <i className={`fa-solid ${getAmenityIcon(amenity)}`}></i>
                    {amenity}
                  </button>
                ))}
              </div>
            </div>
            
            {(priceRange.min || priceRange.max || bedrooms || selectedAmenities.length > 0 || sortBy !== 'status') && (
              <button className="hm-clear-filters" onClick={clearFilters}>
                <i className="fas fa-times"></i> Clear All Filters
              </button>
            )}
          </div>
        )}
        
        <p className="hm-rooms-results">{filteredRooms.length} rooms available</p>
      </header>

      {/* ROOMS GRID */}
      <section className="hm-rooms-section">
        <div className="hm-rooms-container">
          <div className="hm-rooms-header">
            <div className="hm-header-left">
              <span className="hm-status-badge-top">AVAILABLE NOW</span>
              <h2 className="hm-section-title">Available Rooms</h2>
              <p className="hm-section-subtitle">Find a comfortable place to stay.</p>
            </div>
          </div>

          <div className="hm-rooms-grid">
            {filteredRooms.length > 0 ? (
              filteredRooms.map((room) => {
                const isAvailable = canRequestRoom(room);
                return (
                  <div className="hm-room-card" key={room.id}>
                    <div className="hm-room-image-wrapper">
                      <img 
                        src={room.thumbnail || room.images?.[0] || 'https://via.placeholder.com/300x200?text=No+Image'} 
                        alt={room.title} 
                        className="hm-room-img" 
                      />
                      <span className={`hm-room-status-tag ${getStatusColor(room.status)}`}>
                        {getStatusText(room.status)}
                      </span>
                    </div>
                    <div className="hm-room-info">
                      <div className="hm-room-title-row">
                        <h3 className="hm-room-name">{room.title || 'Untitled Room'}</h3>
                        <span className="hm-room-price">AED {room.price || 'N/A'}</span>
                      </div>
                      <p className="hm-room-loc">
                        <i className="fa-solid fa-location-dot"></i> {room.location || 'Location not specified'}
                      </p>
                      <div className="hm-amenities-container">
                        {getAmenitiesDisplay(room.amenities)}
                        {room.amenities?.length > 4 && (
                          <span className="hm-amenity">+{room.amenities.length - 4} more</span>
                        )}
                      </div>
                      <div className="hm-card-buttons">
                        <button 
                          className="hm-detail-button" 
                          onClick={() => {
                            setSelectedRoom(room);
                            setSelectedImage(room.thumbnail || room.images?.[0]);
                          }}
                        >
                          View Details
                        </button>
                        {userRole !== 'owner' && (
                          <button 
                            className={`hm-request-button ${!isAvailable ? 'disabled' : ''}`}
                            onClick={() => handleRequest(room)}
                            disabled={!isAvailable}
                          >
                            <i className="fa-solid fa-paper-plane"></i> 
                            {isAvailable ? 'Request' : getStatusText(room.status)}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="hm-empty-state">
                <i className="fa-solid fa-home empty-icon"></i>
                <h3>No rooms found</h3>
                <p>Try adjusting your filters or check back later.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FULLSCREEN IMAGE MODAL */}
      {fullscreenImage && (
        <div className="hm-fullscreen-overlay" onClick={() => setFullscreenImage(null)}>
          <button className="hm-fullscreen-close" onClick={() => setFullscreenImage(null)}>
            <i className="fa-solid fa-times"></i>
          </button>
          <img src={fullscreenImage} alt="Fullscreen" />
        </div>
      )}

      {/* ROOM DETAIL MODAL */}
      {selectedRoom && (
        <div className="hm-modal-overlay" onClick={() => { setSelectedRoom(null); setSelectedImage(null); }}>
          <div className="hm-modal-container" onClick={(e) => e.stopPropagation()}>
            <button className="hm-modal-close" onClick={() => { setSelectedRoom(null); setSelectedImage(null); }}>
              <i className="fa-solid fa-times"></i>
            </button>
            
            <div className="hm-modal-layout">
              <div className="hm-modal-gallery-section">
                <div className="hm-main-image" onClick={() => setFullscreenImage(selectedImage || selectedRoom.thumbnail || selectedRoom.images?.[0])}>
                  <img 
                    src={selectedImage || selectedRoom.thumbnail || selectedRoom.images?.[0] || 'https://via.placeholder.com/600x400?text=No+Image'} 
                    alt={selectedRoom.title} 
                  />
                </div>
                {(selectedRoom.images && selectedRoom.images.length > 0) && (
                  <div className="hm-thumbnails">
                    {selectedRoom.images.map((img, idx) => (
                      <div 
                        key={idx} 
                        className={`hm-thumbnail ${selectedImage === img ? 'active' : ''}`}
                        onClick={() => setSelectedImage(img)}
                      >
                        <img src={img} alt={`${selectedRoom.title} ${idx + 1}`} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="hm-modal-info-section">
                <div className="hm-room-details">
                  <span className={`hm-room-badge ${getStatusColor(selectedRoom.status)}`}>
                    {getStatusText(selectedRoom.status)}
                  </span>
                  <h2>{selectedRoom.title || 'Untitled Room'}</h2>
                  <div className="hm-room-price-big">
                    <span className="price-amount">AED {selectedRoom.price || 'N/A'}</span>
                    <span className="price-period">/ month</span>
                  </div>
                  
                  <div className="hm-room-features">
                    <div className="hm-feature">
                      <i className="fa-solid fa-location-dot"></i>
                      <span>{selectedRoom.location || 'Location not specified'}</span>
                    </div>
                    <div className="hm-feature">
                      <i className="fa-solid fa-bed"></i>
                      <span>{selectedRoom.roomType || 'Standard Room'}</span>
                    </div>
                    {selectedRoom.bedrooms && (
                      <div className="hm-feature">
                        <i className="fa-solid fa-door-open"></i>
                        <span>{selectedRoom.bedrooms} Bedroom{selectedRoom.bedrooms !== 1 ? 's' : ''}</span>
                      </div>
                    )}
                    {selectedRoom.bathrooms && (
                      <div className="hm-feature">
                        <i className="fa-solid fa-bath"></i>
                        <span>{selectedRoom.bathrooms} Bathroom{selectedRoom.bathrooms !== 1 ? 's' : ''}</span>
                      </div>
                    )}
                    {selectedRoom.area && (
                      <div className="hm-feature">
                        <i className="fa-solid fa-arrows-alt"></i>
                        <span>{selectedRoom.area} sq ft</span>
                      </div>
                    )}
                  </div>

                  {selectedRoom.description && (
                    <div className="hm-room-description">
                      <h4>Description</h4>
                      <p>{selectedRoom.description}</p>
                    </div>
                  )}

                  {selectedRoom.amenities && selectedRoom.amenities.length > 0 && (
                    <div className="hm-room-amenities">
                      <h4>Amenities</h4>
                      <div className="hm-amenities-grid">
                        {selectedRoom.amenities.map((amenity, idx) => (
                          <span key={idx} className="hm-amenity-item">
                            <i className={`fa-solid ${getAmenityIcon(amenity)}`}></i> {amenity}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="hm-owner-card">
                  <div className="hm-owner-header">
                    <div className="hm-owner-avatar">
                      {selectedRoom.ownerPhoto ? (
                        <img src={selectedRoom.ownerPhoto} alt="Owner" />
                      ) : (
                        <div className="hm-avatar-placeholder">
                          {selectedRoom.ownerName?.charAt(0) || selectedRoom.owner?.fullName?.charAt(0) || 'O'}
                        </div>
                      )}
                    </div>
                    <div className="hm-owner-info">
                      <h4>{selectedRoom.ownerName || selectedRoom.owner?.fullName || 'Property Owner'}</h4>
                      <span className="hm-verified">
                        <i className="fa-solid fa-check-circle"></i> Verified Owner
                      </span>
                    </div>
                  </div>
                  
                  <div className="hm-contact-section">
                    {userRole !== 'owner' && canRequestRoom(selectedRoom) && (
                      <button className="hm-contact-btn" onClick={() => handleRequest(selectedRoom)}>
                        <i className="fa-solid fa-paper-plane"></i> Send Request
                      </button>
                    )}
                    {userRole !== 'owner' && !canRequestRoom(selectedRoom) && (
                      <button className="hm-contact-btn disabled" disabled>
                        <i className="fa-solid fa-ban"></i> {getStatusText(selectedRoom.status)}
                      </button>
                    )}
                  </div>
                  
                  <div className="hm-contact-info">
                    <div className="hm-contact-item">
                      <i className="fa-solid fa-envelope"></i>
                      <div>
                        <span>Email</span>
                        <p>{currentUser ? (selectedRoom.ownerEmail || selectedRoom.owner?.email || 'Not provided') : 'Login to view'}</p>
                      </div>
                    </div>
                    <div className="hm-contact-item">
                      <i className="fa-solid fa-phone"></i>
                      <div>
                        <span>Phone</span>
                        <p>{currentUser ? (selectedRoom.ownerPhone || selectedRoom.owner?.phoneNumber || 'Not provided') : 'Login to view'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Rooms;