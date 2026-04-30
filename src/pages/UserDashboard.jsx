// src/pages/UserDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { doc, getDoc, updateDoc, deleteDoc, collection, query, where, orderBy, onSnapshot, getDocs } from 'firebase/firestore';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import './Dashboard.css';

const UserDashboard = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [activeTab, setActiveTab] = useState('roomRequests');
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const [foodOrders, setFoodOrders] = useState([]);
  const [sortedFoodOrders, setSortedFoodOrders] = useState([]);
  const [roomRequests, setRoomRequests] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  // Profile Information State
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    phone: '',
    location: ''
  });

  // Security State
  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    show: false,
    message: '',
    onConfirm: null,
    onCancel: null
  });

  // Get current location
  const [gettingLocation, setGettingLocation] = useState(false);

  useEffect(() => {
    fetchUserData();
    fetchFoodOrders();
    fetchRoomRequests();
    cleanOldCancelledOrders();
  }, []);

  // Auto-delete cancelled orders older than 7 days
  const cleanOldCancelledOrders = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    try {
      const q = query(
        collection(db, "orders"),
        where("userId", "==", user.uid),
        where("status", "==", "cancelled"),
        where("cancelledAt", "<", sevenDaysAgo)
      );
      
      const snapshot = await getDocs(q);
      let deletedCount = 0;
      
      for (const doc of snapshot.docs) {
        await deleteDoc(doc.ref);
        deletedCount++;
      }
      
      if (deletedCount > 0) {
        console.log(`Cleaned ${deletedCount} old cancelled orders`);
      }
    } catch (error) {
      console.error("Error cleaning old cancelled orders:", error);
    }
  };

  // Sort orders: pending/preparing first, then by date
  useEffect(() => {
    const sorted = [...foodOrders].sort((a, b) => {
      // Status priority: pending (1), preparing (2), others (3)
      const getPriority = (status) => {
        if (status === 'pending') return 1;
        if (status === 'preparing') return 2;
        return 3;
      };
      
      const priorityA = getPriority(a.status);
      const priorityB = getPriority(b.status);
      
      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }
      
      // If same priority, sort by date (newest first)
      const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
      const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
      return dateB - dateA;
    });
    
    setSortedFoodOrders(sorted);
  }, [foodOrders]);

  // Real-time food orders listener
  const fetchFoodOrders = () => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, "orders"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setFoodOrders(ordersList);
      setOrdersLoading(false);
    }, (error) => {
      console.error("Error fetching orders:", error);
      setOrdersLoading(false);
    });

    return () => unsubscribe();
  };

  // Real-time room requests listener
  const fetchRoomRequests = () => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, "requests"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requestsList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRoomRequests(requestsList);
    }, (error) => {
      console.error("Error fetching room requests:", error);
    });

    return () => unsubscribe();
  };

  // Cancel Food Order (only if status is pending or preparing)
  const cancelFoodOrder = async (orderId) => {
    setConfirmDialog({
      show: true,
      message: "Are you sure you want to cancel this order? This action cannot be undone.",
      onConfirm: async () => {
        setConfirmDialog({ ...confirmDialog, show: false });
        setCancelling(true);
        try {
          const orderRef = doc(db, "orders", orderId);
          await updateDoc(orderRef, {
            status: 'cancelled',
            cancelledAt: new Date(),
            updatedAt: new Date()
          });
          showMessage('Order cancelled successfully!', 'success');
        } catch (error) {
          console.error("Error cancelling order:", error);
          showMessage('Failed to cancel order. Please try again.', 'error');
        } finally {
          setCancelling(false);
        }
      },
      onCancel: () => setConfirmDialog({ ...confirmDialog, show: false })
    });
  };

  // Cancel Room Request
  const cancelRoomRequest = async (requestId) => {
    setConfirmDialog({
      show: true,
      message: "Are you sure you want to cancel this room request? This action cannot be undone.",
      onConfirm: async () => {
        setConfirmDialog({ ...confirmDialog, show: false });
        setCancelling(true);
        try {
          const requestRef = doc(db, "requests", requestId);
          await updateDoc(requestRef, {
            status: 'cancelled',
            cancelledAt: new Date(),
            updatedAt: new Date()
          });
          showMessage('Room request cancelled successfully!', 'success');
        } catch (error) {
          console.error("Error cancelling request:", error);
          showMessage('Failed to cancel request. Please try again.', 'error');
        } finally {
          setCancelling(false);
        }
      },
      onCancel: () => setConfirmDialog({ ...confirmDialog, show: false })
    });
  };

  // Delete Room Request (for cancelled/completed ones)
  const deleteRoomRequest = async (requestId) => {
    setConfirmDialog({
      show: true,
      message: "Are you sure you want to delete this request? This action cannot be undone.",
      onConfirm: async () => {
        setConfirmDialog({ ...confirmDialog, show: false });
        setCancelling(true);
        try {
          await deleteDoc(doc(db, "requests", requestId));
          showMessage('Request deleted successfully!', 'success');
        } catch (error) {
          console.error("Error deleting request:", error);
          showMessage('Failed to delete request. Please try again.', 'error');
        } finally {
          setCancelling(false);
        }
      },
      onCancel: () => setConfirmDialog({ ...confirmDialog, show: false })
    });
  };

  const fetchUserData = async () => {
    const user = auth.currentUser;
    if (user) {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setUserData(data);
        setProfileForm({
          name: data.fullName || '',
          email: user.email || '',
          phone: data.phoneNumber || '',
          location: data.location || ''
        });
        if (data.photoURL) {
          setProfilePicturePreview(data.photoURL);
        }
      }
    }
    setLoading(false);
  };

  const showMessage = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3000);
  };

  // Handle Profile Picture Upload
  const handleProfilePictureUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicturePreview(reader.result);
        setProfilePicture(reader.result);
        saveProfilePictureToFirestore(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const saveProfilePictureToFirestore = async (photoURL) => {
    try {
      const user = auth.currentUser;
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        photoURL: photoURL,
        updatedAt: new Date().toISOString()
      });
      showMessage('Profile picture updated!', 'success');
    } catch (error) {
      console.error('Error saving photo:', error);
      showMessage('Failed to update profile picture', 'error');
    }
  };

  // Get Current Location
  const getCurrentLocation = () => {
    setGettingLocation(true);
    if (!navigator.geolocation) {
      showMessage('Geolocation is not supported by your browser', 'error');
      setGettingLocation(false);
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
          
          const city = data.address?.city || data.address?.town || data.address?.village || data.address?.state || '';
          const country = data.address?.country || '';
          const suburb = data.address?.suburb || '';
          const state = data.address?.state || '';
          
          let locationString = '';
          
          if (city) {
            locationString = city;
          } else if (suburb) {
            locationString = suburb;
          } else if (state) {
            locationString = state;
          }
          
          if (country && country !== 'Myanmar') {
            locationString = locationString ? `${locationString}, ${country}` : country;
          } else if (country === 'Myanmar') {
            locationString = locationString ? `${locationString}, Myanmar` : 'Myanmar';
          }
          
          if (!locationString || locationString === ',') {
            locationString = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
            showMessage('Could not get address. Please enter manually or try again.', 'info');
          } else {
            showMessage(`Location detected: ${locationString}`, 'success');
          }
          
          setProfileForm({ ...profileForm, location: locationString });
          
        } catch (error) {
          console.error('Reverse geocoding error:', error);
          showMessage('Could not get address. Please enter manually.', 'error');
        }
        setGettingLocation(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        if (error.code === 1) {
          showMessage('Please allow location access to auto-detect your location.', 'error');
        } else {
          showMessage('Unable to get your location. Please enter manually.', 'error');
        }
        setGettingLocation(false);
      }
    );
  };

  // Update Profile Information
  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    
    try {
      const user = auth.currentUser;
      const userRef = doc(db, "users", user.uid);
      
      await updateDoc(userRef, {
        fullName: profileForm.name,
        phoneNumber: profileForm.phone,
        location: profileForm.location,
        updatedAt: new Date().toISOString()
      });
      
      setUserData({ ...userData, fullName: profileForm.name, phoneNumber: profileForm.phone, location: profileForm.location });
      showMessage('Profile updated successfully!', 'success');
    } catch (error) {
      console.error('Update error:', error);
      showMessage('Failed to update profile. Please try again.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  // Change Password
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      showMessage('New passwords do not match!', 'error');
      return;
    }
    
    if (securityForm.newPassword.length < 6) {
      showMessage('Password must be at least 6 characters!', 'error');
      return;
    }

    if (!securityForm.currentPassword) {
      showMessage('Please enter your current password', 'error');
      return;
    }
    
    setSavingPassword(true);
    
    try {
      const user = auth.currentUser;
      const credential = EmailAuthProvider.credential(user.email, securityForm.currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, securityForm.newPassword);
      
      setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showMessage('Password changed successfully! Please login again.', 'success');
      
      setTimeout(() => {
        auth.signOut();
        window.location.href = '/login';
      }, 2000);
      
    } catch (error) {
      console.error('Password error:', error);
      if (error.code === 'auth/wrong-password') {
        showMessage('Current password is incorrect!', 'error');
      } else if (error.code === 'auth/requires-recent-login') {
        showMessage('For security, please log out and log in again to change password.', 'error');
      } else {
        showMessage('Failed to change password. Please try again.', 'error');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  // Get order status badge class and icon
  const getOrderStatusInfo = (status) => {
    switch(status) {
      case 'pending':
        return { class: 'status-pending', icon: 'fa-clock', text: 'Pending', canCancel: true };
      case 'preparing':
        return { class: 'status-preparing', icon: 'fa-utensils', text: 'Preparing', canCancel: true };
      case 'delivered':
        return { class: 'status-delivered', icon: 'fa-check-circle', text: 'Delivered', canCancel: false };
      case 'completed':
        return { class: 'status-completed', icon: 'fa-star', text: 'Completed', canCancel: false };
      case 'cancelled':
        return { class: 'status-cancelled', icon: 'fa-ban', text: 'Cancelled', canCancel: false };
      default:
        return { class: 'status-pending', icon: 'fa-clock', text: 'Pending', canCancel: true };
    }
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="user-dashboard">
      {/* Confirmation Dialog */}
      {confirmDialog.show && (
        <div className="confirm-overlay" onClick={() => confirmDialog.onCancel && confirmDialog.onCancel()}>
          <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-header">
              <i className="fas fa-question-circle"></i>
              <h3>Confirm Cancellation</h3>
            </div>
            <div className="confirm-body">
              <p>{confirmDialog.message}</p>
            </div>
            <div className="confirm-footer">
              <button className="confirm-cancel" onClick={confirmDialog.onCancel}>No, Go Back</button>
              <button className="confirm-ok" onClick={confirmDialog.onConfirm}>Yes, Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {cancelling && (
        <div className="loading-overlay">
          <div className="loading-spinner-large"></div>
        </div>
      )}

      <div className="dashboard-container">
        
        {/* Sidebar */}
        <div className="dashboard-sidebar">
          <div className="user-profile">
            {/* Profile Picture */}
            <div className="profile-picture-container">
              <div className="profile-picture">
                {profilePicturePreview ? (
                  <img src={profilePicturePreview} alt="Profile" />
                ) : (
                  <div className="profile-picture-placeholder">
                    {profileForm.name?.charAt(0) || profileForm.email?.charAt(0) || 'U'}
                  </div>
                )}
                <label className="upload-btn" htmlFor="profile-pic-input">
                  <i className="fas fa-camera"></i>
                </label>
                <input
                  type="file"
                  id="profile-pic-input"
                  accept="image/*"
                  onChange={handleProfilePictureUpload}
                  style={{ display: 'none' }}
                />
              </div>
            </div>
            <h3 className="user-name">{profileForm.name || 'User'}</h3>
            <p className="user-email">{profileForm.email}</p>
            <span className="user-badge">User Account</span>
          </div>

          <nav className="dashboard-nav">
            <button 
              className={`nav-item ${activeTab === 'roomRequests' ? 'active' : ''}`}
              onClick={() => setActiveTab('roomRequests')}
            >
              <i className="fas fa-home"></i>
              My Room Requests
              {roomRequests.filter(r => r.status === 'pending').length > 0 && (
                <span className="badge">{roomRequests.filter(r => r.status === 'pending').length}</span>
              )}
            </button>
            <button 
              className={`nav-item ${activeTab === 'foodRequests' ? 'active' : ''}`}
              onClick={() => setActiveTab('foodRequests')}
            >
              <i className="fas fa-utensils"></i>
              My Food Orders
              {foodOrders.filter(o => o.status === 'pending' || o.status === 'preparing').length > 0 && (
                <span className="badge">{foodOrders.filter(o => o.status === 'pending' || o.status === 'preparing').length}</span>
              )}
            </button>
            <button 
              className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <i className="fas fa-cog"></i>
              Settings
            </button>
          </nav>
        </div>

        {/* Main Content */}
        <div className="dashboard-content">
          
          {/* Room Requests Tab */}
          {activeTab === 'roomRequests' && (
            <div className="tab-content">
              <div className="content-header">
                <h2><i className="fas fa-home"></i> My Room Requests</h2>
                <button className="request-btn" onClick={() => navigate('/rooms')}>
                  <i className="fas fa-plus"></i> Request a Room
                </button>
              </div>
              
              <div className="requests-list">
                {roomRequests.length > 0 ? (
                  <div className="requests-grid">
                    {roomRequests.map((request) => (
                      <div className="request-card" key={request.id}>
                        <div className="request-header">
                          <div className="request-room-image">
                            <img src={request.roomImage || 'https://via.placeholder.com/80'} alt={request.roomTitle} />
                          </div>
                          <div className="request-room-info">
                            <h4>{request.roomTitle}</h4>
                            <p className="request-price">AED {request.roomPrice}/month</p>
                            <p className="request-location"><i className="fas fa-map-marker-alt"></i> {request.roomLocation}</p>
                          </div>
                          <div className="request-status">
                            <span className={`request-badge ${request.status}`}>
                              {request.status === 'pending' && <><i className="fas fa-clock"></i> Pending</>}
                              {request.status === 'accepted' && <><i className="fas fa-check-circle"></i> Accepted</>}
                              {request.status === 'rejected' && <><i className="fas fa-times-circle"></i> Rejected</>}
                              {request.status === 'cancelled' && <><i className="fas fa-ban"></i> Cancelled</>}
                            </span>
                          </div>
                        </div>
                        <div className="request-message">
                          <p><i className="fas fa-comment"></i> "{request.message}"</p>
                        </div>
                        <div className="request-date">
                          <small>Requested: {request.createdAt?.toDate ? new Date(request.createdAt.toDate()).toLocaleDateString() : new Date(request.createdAt).toLocaleDateString()}</small>
                        </div>
                        {request.status === 'pending' && (
                          <div className="request-actions">
                            <button className="cancel-request-btn" onClick={() => cancelRoomRequest(request.id)}>
                              <i className="fas fa-times"></i> Cancel Request
                            </button>
                          </div>
                        )}
                        {(request.status === 'cancelled' || request.status === 'rejected') && (
                          <div className="request-actions">
                            <button className="delete-request-btn" onClick={() => deleteRoomRequest(request.id)}>
                              <i className="fas fa-trash"></i> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <i className="fas fa-home empty-icon"></i>
                    <h3>No room requests yet</h3>
                    <p>Click "Request a Room" to start finding your perfect home</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Food Orders Tab - Sorted with pending/preparing at top */}
          {activeTab === 'foodRequests' && (
            <div className="tab-content">
              <div className="content-header">
                <h2><i className="fas fa-utensils"></i> My Food Orders</h2>
                <button className="request-btn" onClick={() => navigate('/foods')}>
                  <i className="fas fa-plus"></i> Order Food
                </button>
              </div>
              
              <div className="orders-container">
                {ordersLoading ? (
                  <div className="loading-container-small">
                    <div className="loading-spinner-small"></div>
                    <p>Loading orders...</p>
                  </div>
                ) : sortedFoodOrders.length > 0 ? (
                  <div className="orders-grid">
                    {sortedFoodOrders.map((order) => {
                      const statusInfo = getOrderStatusInfo(order.status);
                      return (
                        <div className="order-card" key={order.id}>
                          <div className="order-header">
                            <div className="order-info">
                              <span className="order-id">#{order.orderId}</span>
                              <span className={`order-status ${statusInfo.class}`}>
                                <i className={`fas ${statusInfo.icon}`}></i> {statusInfo.text}
                              </span>
                            </div>
                            <div className="order-date">
                              <i className="fas fa-calendar"></i>
                              {order.createdAt?.toDate ? new Date(order.createdAt.toDate()).toLocaleString() : new Date(order.createdAt).toLocaleString()}
                            </div>
                          </div>
                          
                          <div className="order-restaurant">
                            <h3><i className="fas fa-store"></i> {order.restaurantName}</h3>
                          </div>

                          {/* Delivery Location */}
                          {order.deliveryLocation && order.deliveryLocation !== "Location not available" && order.deliveryLocation !== "Location permission denied" && (
                            <div className="delivery-location">
                              <p><i className="fas fa-location-dot"></i> <strong>Delivered to:</strong> {order.deliveryLocation}</p>
                            </div>
                          )}
                          
                          <div className="order-items">
                            <h4><i className="fas fa-utensils"></i> Items</h4>
                            {order.items?.map((item, idx) => (
                              <div className="order-item" key={idx}>
                                <div className="order-item-info">
                                  <span className="order-item-name">{item.name}</span>
                                  <span className="order-item-quantity">x{item.quantity}</span>
                                </div>
                                <div className="order-item-price">
                                  AED {item.totalPrice?.toFixed(2)}
                                </div>
                                {item.extras && item.extras.length > 0 && (
                                  <div className="order-item-extras">
                                    <small><i className="fas fa-plus-circle"></i> {item.extras.map(e => e.name).join(', ')}</small>
                                  </div>
                                )}
                                {item.specialInstructions && (
                                  <div className="order-item-note">
                                    <small><i className="fas fa-comment"></i> {item.specialInstructions}</small>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                          
                          <div className="order-summary">
                            <div className="summary-line">
                              <span>Subtotal</span>
                              <span>AED {order.subtotal?.toFixed(2) || '0.00'}</span>
                            </div>
                            <div className="summary-line">
                              <span>Delivery Fee</span>
                              <span className="free">Free</span>
                            </div>
                            {order.serviceFee > 0 && (
                              <div className="summary-line">
                                <span>Service Fee</span>
                                <span>AED {order.serviceFee?.toFixed(2) || '0.00'}</span>
                              </div>
                            )}
                            <div className="summary-total">
                              <span>Total</span>
                              <span>AED {order.total?.toFixed(2) || '0.00'}</span>
                            </div>
                          </div>

                          {/* Cancel Button - Only for pending/preparing orders */}
                          {statusInfo.canCancel && order.status !== 'cancelled' && (
                            <div className="order-actions">
                              <button className="cancel-order-btn" onClick={() => cancelFoodOrder(order.id)}>
                                <i className="fas fa-times-circle"></i> Cancel Order
                              </button>
                            </div>
                          )}

                          {/* Show cancelled message */}
                          {order.status === 'cancelled' && (
                            <div className="cancelled-message">
                              <i className="fas fa-info-circle"></i> This order has been cancelled.
                              {order.cancelledAt && (
                                <small> Cancelled on: {order.cancelledAt?.toDate ? new Date(order.cancelledAt.toDate()).toLocaleDateString() : new Date(order.cancelledAt).toLocaleDateString()}</small>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-state">
                    <i className="fas fa-utensils empty-icon"></i>
                    <h3>No food orders yet</h3>
                    <p>Browse foods and place your first order</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="tab-content">
              <h2><i className="fas fa-cog"></i> Settings</h2>
              
              {/* Message Display */}
              {message.text && (
                <div className={`message-box ${message.type}`}>
                  <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : message.type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}`}></i>
                  {message.text}
                </div>
              )}
              
              <div className="settings-sections">
                
                {/* Profile Information Section */}
                <div className="settings-section">
                  <h3 className="section-title">
                    <i className="fas fa-user-circle"></i> Profile Information
                  </h3>
                  <form onSubmit={handleProfileUpdate} className="settings-form">
                    <div className="form-row">
                      <div className="form-group">
                        <label><i className="fas fa-user"></i> Full Name</label>
                        <input 
                          type="text" 
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({...profileForm, name: e.target.value})}
                          placeholder="Your full name"
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label><i className="fas fa-envelope"></i> Email Address</label>
                        <input 
                          type="email" 
                          value={profileForm.email}
                          disabled
                          className="readonly-field"
                        />
                        <small className="field-note">Email cannot be changed</small>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label><i className="fas fa-phone"></i> Phone Number</label>
                        <input 
                          type="tel" 
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                          placeholder="+971 XX XXX XXXX"
                        />
                      </div>

                      <div className="form-group">
                        <label><i className="fas fa-map-marker-alt"></i> Location</label>
                        <div className="location-field">
                          <input 
                            type="text" 
                            value={profileForm.location}
                            onChange={(e) => setProfileForm({...profileForm, location: e.target.value})}
                            placeholder="e.g., Yangon, Myanmar"
                          />
                          <button 
                            type="button" 
                            className="location-btn"
                            onClick={getCurrentLocation}
                            disabled={gettingLocation}
                          >
                            <i className="fas fa-location-dot"></i>
                            {gettingLocation ? ' Getting...' : ' Current Location'}
                          </button>
                        </div>
                      </div>
                    </div>

                    <button type="submit" className="save-btn" disabled={savingProfile}>
                      <i className="fas fa-save"></i>
                      {savingProfile ? ' Saving...' : ' Save Profile Changes'}
                    </button>
                  </form>
                </div>

                {/* Security Section - Change Password */}
                <div className="settings-section">
                  <h3 className="section-title">
                    <i className="fas fa-lock"></i> Change Password
                  </h3>
                  <form onSubmit={handlePasswordChange} className="settings-form">
                    <div className="form-group">
                      <label><i className="fas fa-key"></i> Current Password</label>
                      <input 
                        type="password" 
                        value={securityForm.currentPassword}
                        onChange={(e) => setSecurityForm({...securityForm, currentPassword: e.target.value})}
                        placeholder="Enter current password"
                        required
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label><i className="fas fa-lock"></i> New Password</label>
                        <input 
                          type="password" 
                          value={securityForm.newPassword}
                          onChange={(e) => setSecurityForm({...securityForm, newPassword: e.target.value})}
                          placeholder="Min. 6 characters"
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label><i className="fas fa-check-circle"></i> Confirm New Password</label>
                        <input 
                          type="password" 
                          value={securityForm.confirmPassword}
                          onChange={(e) => setSecurityForm({...securityForm, confirmPassword: e.target.value})}
                          placeholder="Confirm new password"
                          required
                        />
                      </div>
                    </div>

                    <div className="security-tips">
                      <h4><i className="fas fa-shield-alt"></i> Password Requirements:</h4>
                      <ul>
                        <li><i className="fas fa-circle fa-2xs"></i> Minimum 6 characters</li>
                        <li><i className="fas fa-circle fa-2xs"></i> Use a mix of letters and numbers</li>
                        <li><i className="fas fa-circle fa-2xs"></i> Avoid common passwords</li>
                      </ul>
                    </div>

                    <button type="submit" className="change-pwd-btn" disabled={savingPassword}>
                      <i className="fas fa-save"></i>
                      {savingPassword ? ' Updating...' : ' Save New Password'}
                    </button>
                  </form>
                </div>

              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;