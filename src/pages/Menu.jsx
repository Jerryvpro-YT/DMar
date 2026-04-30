// src/pages/Menu.jsx
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { doc, getDoc, addDoc, collection } from 'firebase/firestore';
import './Menu.css';

const Menu = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { restaurant } = location.state || {};
  
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showCartModal, setShowCartModal] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [cartItems, setCartItems] = useState([]);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [charCount, setCharCount] = useState(0);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  
  // Toast state
  const [toast, setToast] = useState({ show: false, message: '', type: '', title: '' });
  
  // Extra options state
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [extrasTotal, setExtrasTotal] = useState(0);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!restaurant) {
      navigate('/foods');
    }
  }, [restaurant, navigate]);

  const showToastMessage = (message, type = 'success', title = '') => {
    const titles = {
      success: 'Success!',
      error: 'Error!',
      info: 'Info',
      warning: 'Warning'
    };
    setToast({
      show: true,
      message,
      type,
      title: title || titles[type] || 'Notification'
    });
    setTimeout(() => setToast({ show: false, message: '', type: '', title: '' }), 6000);
  };

  const getFilteredMenuItems = () => {
    if (!restaurant?.menuItems) return [];
    
    let filtered = restaurant.menuItems;
    
    if (activeFilter !== 'all') {
      filtered = filtered.filter(item => 
        item.category?.toLowerCase() === activeFilter.toLowerCase()
      );
    }
    
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return filtered;
  };

  const filteredMenuItems = getFilteredMenuItems();

  // Handle extra option selection
  const handleExtraToggle = (extra) => {
    setSelectedExtras(prev => {
      const exists = prev.find(e => e.name === extra.name);
      if (exists) {
        return prev.filter(e => e.name !== extra.name);
      } else {
        return [...prev, extra];
      }
    });
  };

  // Calculate extras total
  useEffect(() => {
    const total = selectedExtras.reduce((sum, extra) => sum + extra.price, 0);
    setExtrasTotal(total);
  }, [selectedExtras]);

  const getItemTotalPrice = () => {
    if (!selectedItem) return 0;
    return (selectedItem.price + extrasTotal) * quantity;
  };

  // Get user's current location for order
  const getUserLocationForOrder = () => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve("Location not available");
        return;
      }
      
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
            );
            const data = await response.json();
            const city = data.address?.city || data.address?.town || data.address?.state || "";
            const country = data.address?.country || "";
            const road = data.address?.road || "";
            const suburb = data.address?.suburb || "";
            
            let locationString = "";
            if (road) locationString += road;
            if (suburb) locationString += locationString ? `, ${suburb}` : suburb;
            if (city) locationString += locationString ? `, ${city}` : city;
            if (country) locationString += locationString ? `, ${country}` : country;
            
            if (!locationString) {
              locationString = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
            }
            
            resolve(locationString);
          } catch (error) {
            resolve(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
          }
        },
        () => {
          resolve("Location permission denied");
        }
      );
    });
  };

  const handleAddToCart = () => {
    if (!currentUser) {
      showToastMessage('Please login to add items to cart', 'error', 'Login Required');
      return;
    }
    
    // Check if restaurant is closed
    if (isRestaurantClosed()) {
      showToastMessage('Sorry, this restaurant is currently closed. Please come back during opening hours.', 'error', 'Restaurant Closed');
      return;
    }
    
    const cartItem = {
      id: selectedItem.id || Date.now(),
      name: selectedItem.name,
      basePrice: selectedItem.price,
      price: selectedItem.price + extrasTotal,
      originalPrice: selectedItem.originalPrice,
      quantity: quantity,
      specialInstructions: specialInstructions,
      extras: selectedExtras,
      extrasTotal: extrasTotal,
      restaurantId: restaurant.id,
      restaurantName: restaurant.title,
      image: selectedItem.image,
      totalPrice: getItemTotalPrice()
    };
    
    setCartItems([...cartItems, cartItem]);
    setShowDetailModal(false);
    setSelectedItem(null);
    setQuantity(1);
    setSpecialInstructions('');
    setCharCount(0);
    setSelectedExtras([]);
    setExtrasTotal(0);
    
    showToastMessage(`${selectedItem.name} added to cart!`, 'success', 'Added to Cart');
  };

  const handleCartQuantityChange = (index, newQuantity) => {
    if (newQuantity < 1) return;
    const updatedCart = [...cartItems];
    updatedCart[index].quantity = newQuantity;
    updatedCart[index].totalPrice = (updatedCart[index].basePrice + updatedCart[index].extrasTotal) * newQuantity;
    updatedCart[index].price = updatedCart[index].basePrice + updatedCart[index].extrasTotal;
    setCartItems(updatedCart);
  };

  const handleRemoveFromCart = (index) => {
    const updatedCart = cartItems.filter((_, i) => i !== index);
    setCartItems(updatedCart);
    showToastMessage('Item removed from cart', 'info', 'Cart Updated');
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const calculateServiceFee = () => {
    return cartItems.length > 0 ? 1.00 : 0;
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateServiceFee();
  };

  const getStatusText = () => {
    switch(restaurant?.status?.toLowerCase()) {
      case 'open': return 'Open Now';
      case 'closed': return 'Closed Now';
      default: return 'Open Now';
    }
  };

  const getStatusColor = () => {
    switch(restaurant?.status?.toLowerCase()) {
      case 'open': return '#28a745';
      case 'closed': return '#dc3545';
      default: return '#28a745';
    }
  };

  // Check if restaurant is closed
  const isRestaurantClosed = () => {
    return restaurant?.status?.toLowerCase() === 'closed';
  };

  // Handle checkout with location tracking and modern toast
  const handleCheckout = async () => {
    if (!currentUser) {
      showToastMessage('Please login to checkout', 'error', 'Login Required');
      return;
    }

    if (cartItems.length === 0) {
      showToastMessage('Your cart is empty', 'error', 'Empty Cart');
      return;
    }

    if (isRestaurantClosed()) {
      showToastMessage('Sorry, this restaurant is currently closed. Orders cannot be placed right now.', 'error', 'Restaurant Closed');
      return;
    }

    // Show loading toast
    showToastMessage('Processing your order...', 'info', 'Please Wait');

    try {
      const userDoc = await getDoc(doc(db, "users", currentUser.uid));
      const userData = userDoc.exists() ? userDoc.data() : null;
      
      const deliveryLocation = await getUserLocationForOrder();

      const order = {
        orderId: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        restaurantId: restaurant.id,
        restaurantName: restaurant.title,
        restaurantOwnerId: restaurant.ownerId,
        userId: currentUser.uid,
        userName: userData?.fullName || userData?.businessName || currentUser.email?.split('@')[0] || 'User',
        userEmail: currentUser.email,
        userPhone: userData?.phoneNumber || '',
        userLocation: userData?.location || '',
        deliveryLocation: deliveryLocation,
        items: cartItems.map(item => ({
          name: item.name,
          basePrice: item.basePrice,
          finalPrice: item.price,
          quantity: item.quantity,
          extras: item.extras,
          specialInstructions: item.specialInstructions,
          totalPrice: item.price * item.quantity
        })),
        subtotal: calculateSubtotal(),
        deliveryFee: 0,
        serviceFee: calculateServiceFee(),
        total: calculateTotal(),
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await addDoc(collection(db, "orders"), order);
      
      setCartItems([]);
      setShowCartModal(false);
      
      showToastMessage(
        `Order placed successfully! Your food will be delivered to: ${deliveryLocation.substring(0, 60)}${deliveryLocation.length > 60 ? '...' : ''}`,
        'success',
        'Order Confirmed!'
      );
      
    } catch (error) {
      console.error("Error creating order:", error);
      showToastMessage('Failed to place order. Please try again.', 'error', 'Order Failed');
    }
  };

  if (!restaurant) {
    return null;
  }

  const isClosed = isRestaurantClosed();

  return (
    <>
      {/* Modern Toast Notification */}
      {toast.show && (
        <div className={`modern-toast ${toast.type}`}>
          <div className="toast-icon">
            {toast.type === 'success' && <i className="fas fa-check-circle"></i>}
            {toast.type === 'error' && <i className="fas fa-times-circle"></i>}
            {toast.type === 'info' && <i className="fas fa-info-circle"></i>}
            {toast.type === 'warning' && <i className="fas fa-exclamation-triangle"></i>}
          </div>
          <div className="toast-content">
            <div className="toast-title">{toast.title}</div>
            <div className="toast-message">{toast.message}</div>
          </div>
          <button className="toast-close" onClick={() => setToast({ show: false, message: '', type: '', title: '' })}>
            <i className="fas fa-times"></i>
          </button>
        </div>
      )}

      {/* Back Button */}
      <div className="menu-back-button-container">
        <button className="menu-back-btn" onClick={() => navigate('/foods')}>
          <i className="fas fa-arrow-left"></i> Back to Restaurants
        </button>
      </div>

      {/* Restaurant Card */}
      <div className="sz-container">
        <div className="sz-card">
          <div className="sz-image-section">
            <img 
              src={restaurant.thumbnail || restaurant.images?.[0] || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=350&h=350&fit=crop'} 
              alt={restaurant.title}
            />
          </div>
          <div className="sz-info-section">
            <div className="sz-header-row">
              <h1 className="sz-title">{restaurant.title}</h1>
              <div className="sz-badge" style={{ borderColor: getStatusColor(), color: getStatusColor() }}>
                <span className="sz-dot" style={{ backgroundColor: getStatusColor() }}></span>
                {getStatusText()}
              </div>
            </div>
            <p className="sz-cuisine">
              <i className="fas fa-utensils"></i> {restaurant.cuisine || 'Myanmar Cuisine'} • {restaurant.menuItems?.length || 0} Items Available
            </p>
            <hr className="sz-divider" />
            <div className="sz-stats-row">
              <div className="sz-stat-item">
                <span className="sz-stat-value">
                  <i className="fas fa-star sz-star"></i> {restaurant.rating || '4.8'}
                </span>
                <span className="sz-stat-label">{restaurant.reviewCount || '1.2k+'} Reviews</span>
              </div>
              <div className="sz-stat-item">
                <span className="sz-stat-value">
                  <i className="fas fa-truck"></i> Free Delivery
                </span>
                <span className="sz-stat-label">Minimum $10</span>
              </div>
              <div className="sz-stat-item">
                <span className="sz-stat-value">
                  <i className="fas fa-clock"></i> Time
                </span>
                <span className="sz-stat-label">{restaurant.preparationTime || '24–25'} min</span>
              </div>
            </div>
            {isClosed && (
              <div className="closed-warning">
                <i className="fas fa-info-circle"></i> This restaurant is currently closed. Orders cannot be placed right now.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Menu Section */}
      <div className="menuSection">
        {/* Filter and Search Row */}
        <div className="filter-search-row">
          <div className="filterBar">
  {['All', 'Popular', 'Salad', 'Drink', 'Soup', 'Dessert', 'Appetizer'].map(filter => (
    <button 
      key={filter}
      className={`filterBtn ${activeFilter === filter.toLowerCase() ? 'active' : ''}`}
      onClick={() => setActiveFilter(filter.toLowerCase())}
    >
      {filter}
    </button>
  ))}
</div>

          <div className="searchWrapper">
            <i className="fas fa-search searchIcon"></i>
            <input 
              type="text" 
              placeholder="Search for dishes or categories" 
              className="searchInput"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="menuGrid">
          {filteredMenuItems.length > 0 ? (
            filteredMenuItems.map((item, idx) => (
              <div className="menuItemCard" key={idx}>
                <div className="itemImageWrapper">
                  <img 
                    src={item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=150&h=150&fit=crop'} 
                    alt={item.name}
                  />
                </div>
                <div className="itemContent">
                  <div className="itemTags">
                    {item.category && <span className="tag">{item.category}</span>}
                    {item.isPopular && <span className="tag popular">Popular</span>}
                  </div>
                  <h3 className="itemTitle">{item.name}</h3>
                  <p className="itemDesc">{item.description}</p>
                  <div className="priceRow">
                    <div className="priceInfo">
                      {item.originalPrice && (
                        <span className="priceOld">AED {item.originalPrice}</span>
                      )}
                      <div className="priceCurrent">AED {item.price}</div>
                    </div>
                    <button 
                      className={`addButton ${isClosed ? 'disabled' : ''}`}
                      disabled={isClosed}
                      onClick={() => {
                        if (isClosed) {
                          showToastMessage('Cannot add items. Restaurant is closed.', 'error', 'Restaurant Closed');
                          return;
                        }
                        setSelectedItem(item);
                        setShowDetailModal(true);
                        setQuantity(1);
                        setSpecialInstructions('');
                        setCharCount(0);
                        setSelectedExtras([]);
                        setExtrasTotal(0);
                      }}
                    >
                      <i className="fas fa-plus"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="hm-empty-state">
              <i className="fas fa-utensils empty-icon"></i>
              <h3>No menu items found</h3>
              <p>Try adjusting your search or check back later.</p>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal with Extra Options - Same as before */}
      {showDetailModal && selectedItem && !isClosed && (
        <div className="hm-modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="hm-modal-container" onClick={(e) => e.stopPropagation()}>
            <button className="hm-modal-close" onClick={() => setShowDetailModal(false)}>
              <i className="fas fa-times"></i>
            </button>
            
            <div className="hm-modal-layout">
              <div className="hm-modal-gallery-section">
                <div className="hm-main-image">
                  <img 
                    src={selectedItem.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&h=400&fit=crop'} 
                    alt={selectedItem.name}
                  />
                  <button className="hm-fav-btn">
                    <i className="far fa-heart"></i>
                  </button>
                </div>
              </div>

              <div className="hm-modal-info-section">
                <div>
                  <h2>{selectedItem.name}</h2>
                  <p className="hm-item-description">{selectedItem.description}</p>
                  
                  <div className="hm-price-area">
                    {selectedItem.originalPrice && (
                      <span className="hm-old-price">AED {selectedItem.originalPrice}</span>
                    )}
                    {selectedItem.discount && (
                      <span className="hm-discount-tag">{selectedItem.discount}% Off</span>
                    )}
                    <span className="hm-current-price">AED {selectedItem.price}</span>
                  </div>
                </div>

                {/* Extra Options Section */}
                {selectedItem.extras && selectedItem.extras.length > 0 && (
                  <div className="hm-extras-section">
                    <h4><i className="fas fa-plus-circle"></i> Add Extras</h4>
                    <p className="hm-extras-subtitle">Customize your dish with extra ingredients</p>
                    <div className="hm-extras-grid">
                      {selectedItem.extras.map((extra, idx) => (
                        <label key={idx} className="hm-extra-option">
                          <input 
                            type="checkbox" 
                            checked={selectedExtras.some(e => e.name === extra.name)}
                            onChange={() => handleExtraToggle(extra)}
                          />
                          <span className="hm-extra-info">
                            <span className="hm-extra-name">{extra.name}</span>
                            <span className="hm-extra-price">+ AED {extra.price}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="hm-instructions-section">
                  <h4>Special Instructions</h4>
                  <p>Please let us know if you are allergic to anything or if we need to avoid anything</p>
                  <div className="hm-textarea-wrapper">
                    <textarea 
                      className="hm-instructions-textarea"
                      placeholder="eg. no mayo" 
                      maxLength="500"
                      value={specialInstructions}
                      onChange={(e) => {
                        setSpecialInstructions(e.target.value);
                        setCharCount(e.target.value.length);
                      }}
                    />
                    <div className="hm-char-count">{charCount}/500</div>
                  </div>
                </div>

                <div className="hm-options-section">
                  <h4>If this product is not available</h4>
                  <div className="hm-dropdown-card">
                    <span>Remove it from my order</span>
                    <i className="fas fa-chevron-down"></i>
                  </div>
                </div>

                {/* Selected Extras Summary */}
                {selectedExtras.length > 0 && (
                  <div className="hm-selected-extras-summary">
                    <h4>Selected Extras</h4>
                    <div className="hm-summary-extras-list">
                      {selectedExtras.map((extra, idx) => (
                        <div key={idx} className="hm-summary-extra-item">
                          <span>{extra.name}</span>
                          <span>+ AED {extra.price}</span>
                        </div>
                      ))}
                      <div className="hm-summary-extra-total">
                        <span>Extras Total</span>
                        <span>AED {extrasTotal}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="hm-cart-controls">
                  <div className="hm-qty-selector">
                    <button className="hm-qty-btn" onClick={() => setQuantity(Math.max(1, quantity - 1))}>
                      <i className="fas fa-minus"></i>
                    </button>
                    <span className="hm-qty-value">{quantity}</span>
                    <button className="hm-qty-btn" onClick={() => setQuantity(quantity + 1)}>
                      <i className="fas fa-plus"></i>
                    </button>
                  </div>
                  <button className="hm-add-to-cart-btn" onClick={handleAddToCart}>
                    Add To Cart • AED {getItemTotalPrice().toFixed(2)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Modal */}
      {showCartModal && (
        <div className="hm-modal-overlay" onClick={() => setShowCartModal(false)}>
          <div className="hm-cart-modal-container" onClick={(e) => e.stopPropagation()}>
            <button className="hm-modal-close" onClick={() => setShowCartModal(false)}>
              <i className="fas fa-times"></i>
            </button>
            
            <div className="hm-cart-modal-content">
              <div className="hm-cart-header">
                <h2><i className="fas fa-shopping-cart"></i> Your Cart</h2>
                <p>{cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}</p>
              </div>

              <div className="hm-delivery-info">
                <i className="fas fa-motorcycle"></i>
                <div>
                  <h4>Estimated delivery</h4>
                  <p>Standard Delivery (15-30min)</p>
                </div>
              </div>

              <div className="hm-cart-items">
                {cartItems.length > 0 ? (
                  cartItems.map((item, index) => (
                    <div className="hm-cart-item" key={index}>
                      <img src={item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=80&h=80&fit=crop'} alt={item.name} />
                      <div className="hm-cart-item-info">
                        <h4>{item.name}</h4>
                        <p>AED {item.basePrice.toFixed(2)}</p>
                        {item.extras && item.extras.length > 0 && (
                          <small className="hm-cart-extras">
                            <i className="fas fa-plus-circle"></i> 
                            {item.extras.map(e => e.name).join(', ')}
                          </small>
                        )}
                        {item.specialInstructions && (
                          <small><i className="fas fa-comment"></i> {item.specialInstructions.substring(0, 50)}</small>
                        )}
                      </div>
                      <div className="hm-cart-item-actions">
                        <div className="hm-cart-qty">
                          <button onClick={() => handleCartQuantityChange(index, item.quantity - 1)}>
                            <i className="fas fa-minus"></i>
                          </button>
                          <span>{item.quantity}</span>
                          <button onClick={() => handleCartQuantityChange(index, item.quantity + 1)}>
                            <i className="fas fa-plus"></i>
                          </button>
                        </div>
                        <button className="hm-cart-remove" onClick={() => handleRemoveFromCart(index)}>
                          <i className="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="hm-empty-cart">
                    <i className="fas fa-shopping-cart"></i>
                    <p>Your cart is empty</p>
                    <button onClick={() => setShowCartModal(false)}>Continue Shopping</button>
                  </div>
                )}
              </div>

              {cartItems.length > 0 && (
                <>
                  <div className="hm-cart-summary">
                    <div className="hm-summary-row">
                      <span>Subtotal</span>
                      <span>AED {calculateSubtotal().toFixed(2)}</span>
                    </div>
                    <div className="hm-summary-row">
                      <span>Delivery Fee</span>
                      <span className="free">Free</span>
                    </div>
                    {calculateServiceFee() > 0 && (
                      <div className="hm-summary-row">
                        <span>Service Fee</span>
                        <span>AED {calculateServiceFee().toFixed(2)}</span>
                      </div>
                    )}
                    <div className="hm-summary-total">
                      <span>Total</span>
                      <span>AED {calculateTotal().toFixed(2)}</span>
                    </div>
                  </div>

                  {!isClosed ? (
                    <button className="hm-checkout-btn" onClick={handleCheckout}>
                      Proceed to Checkout
                    </button>
                  ) : (
                    <button className="hm-checkout-btn disabled" disabled>
                      <i className="fas fa-ban"></i> Restaurant Closed
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Cart Button */}
      {cartItems.length > 0 && !showCartModal && !isClosed && (
        <button className="hm-floating-cart-btn" onClick={() => setShowCartModal(true)}>
          <i className="fas fa-shopping-cart"></i> {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'} • AED {calculateSubtotal().toFixed(2)}
        </button>
      )}
    </>
  );
};

export default Menu;