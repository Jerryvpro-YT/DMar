// src/pages/OwnerDashboard.jsx
import React, { useState, useEffect } from "react";
import { auth, db } from "../firebase";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  onSnapshot,
  orderBy,
} from "firebase/firestore";
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import "./Dashboard.css";

const OwnerDashboard = () => {
  const [userData, setUserData] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  const [stats, setStats] = useState({
    totalSales: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalCustomers: 0,
    completedOrders: 0
  });

  const [listings, setListings] = useState([]);
  const [listingType, setListingType] = useState("room");
  const [imagePreviews, setImagePreviews] = useState([]);
  const [dishImagePreview, setDishImagePreview] = useState(null);
  const [requests, setRequests] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editingMenuItem, setEditingMenuItem] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    price: "",
    location: "",
    image: "",
    images: [],
    amenities: [],
    status: "available",
    roomType: "",
    description: "",
    bedrooms: "",
    bathrooms: "",
    area: "",
    cuisine: "",
    name: "",
    category: "",
    restaurantId: "",
    restaurantName: "",
    dishDescription: "",
    hasOptions: false,
    extras: [{ name: "", price: "" }],
  });

  const [confirmDialog, setConfirmDialog] = useState({
    show: false,
    message: "",
    onConfirm: null,
    onCancel: null,
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  useEffect(() => {
    const loadData = async () => {
      await fetchOwnerData();
      await fetchListings();
    };
    loadData();
  }, []);

  // Real-time orders listener
  useEffect(() => {
    let unsubscribe;
    const user = auth.currentUser;
    if (user) {
      const q = query(
        collection(db, "orders"),
        where("restaurantOwnerId", "==", user.uid),
        orderBy("createdAt", "desc")
      );
      
      unsubscribe = onSnapshot(q, 
        (snapshot) => {
          const ordersList = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setOrders(ordersList);
          
          const activeCount = ordersList.filter(o => o.status === 'pending' || o.status === 'preparing').length;
          setActiveOrdersCount(activeCount);
          
          const totalOrders = ordersList.length;
          const completedOrders = ordersList.filter(o => o.status === 'completed').length;
          const totalSales = ordersList
            .filter(order => order.status === 'completed')
            .reduce((sum, order) => sum + (order.total || 0), 0);
          
          setStats(prev => ({
            ...prev,
            totalOrders: totalOrders,
            totalSales: totalSales,
            completedOrders: completedOrders
          }));
        },
        (error) => {
          console.error("Orders listener error:", error);
        }
      );
    }
    
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [auth.currentUser]);

  // Real-time requests listener
  useEffect(() => {
    let unsubscribe;
    const user = auth.currentUser;
    if (user) {
      const q = query(
        collection(db, "requests"),
        where("ownerId", "==", user.uid),
        orderBy("createdAt", "desc")
      );
      
      unsubscribe = onSnapshot(q, 
        (snapshot) => {
          const requestsList = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setRequests(requestsList);
        },
        (error) => {
          console.error("Requests listener error:", error);
        }
      );
    }
    
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [auth.currentUser]);

  useEffect(() => {
    if (showModal) {
      document.body.classList.add("modal-open");
    } else {
      document.body.classList.remove("modal-open");
    }
    return () => {
      document.body.classList.remove("modal-open");
    };
  }, [showModal]);

  const fetchOwnerData = async () => {
    const user = auth.currentUser;
    if (user) {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setUserData(data);
        if (data.photoURL) {
          setProfilePicturePreview(data.photoURL);
        }
      }
    }
    setLoading(false);
  };

  const fetchListings = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const roomsQuery = query(collection(db, "rooms"), where("ownerId", "==", user.uid));
      const roomsSnapshot = await getDocs(roomsQuery);
      const roomsList = roomsSnapshot.docs.map((doc) => ({
        id: doc.id,
        type: "room",
        ...doc.data(),
      }));

      const foodsQuery = query(collection(db, "foods"), where("ownerId", "==", user.uid));
      const foodsSnapshot = await getDocs(foodsQuery);
      const foodsList = foodsSnapshot.docs.map((doc) => ({
        id: doc.id,
        type: "food",
        ...doc.data(),
      }));

      setListings([...roomsList, ...foodsList]);
      
      const totalProducts = roomsList.length + foodsList.length;
      setStats(prev => ({ ...prev, totalProducts: totalProducts }));
    } catch (error) {
      console.error("Error fetching listings:", error);
    }
  };

  const toggleRestaurantStatus = async (restaurantId, currentStatus) => {
    try {
      const newStatus = currentStatus === 'open' ? 'closed' : 'open';
      const restaurantRef = doc(db, "foods", restaurantId);
      await updateDoc(restaurantRef, {
        status: newStatus,
        updatedAt: new Date()
      });
      showToast(`Restaurant is now ${newStatus === 'open' ? 'Open' : 'Closed'}!`, "success");
      await fetchListings();
    } catch (error) {
      console.error("Error toggling status:", error);
      showToast("Failed to update status", "error");
    }
  };

  const updateRequestStatus = async (requestId, newStatus) => {
    try {
      const requestRef = doc(db, "requests", requestId);
      await updateDoc(requestRef, {
        status: newStatus,
        updatedAt: new Date()
      });
      showToast(`Request ${newStatus}!`, "success");
    } catch (error) {
      console.error("Error updating request:", error);
      showToast("Failed to update request", "error");
    }
  };

  const updateBusinessInfo = async () => {
    const user = auth.currentUser;
    if (!user) {
      showToast("Please login again", "error");
      return;
    }
    
    const businessName = document.getElementById('businessName')?.value;
    const phoneNumber = document.getElementById('phoneNumber')?.value;
    const businessAddress = document.getElementById('businessAddress')?.value;
    
    try {
      const userRef = doc(db, "users", user.uid);
      const updateData = { updatedAt: new Date().toISOString() };
      if (businessName) updateData.businessName = businessName;
      if (phoneNumber) updateData.phoneNumber = phoneNumber;
      if (businessAddress) updateData.businessAddress = businessAddress;
      
      await updateDoc(userRef, updateData);
      setUserData(prev => ({ ...prev, ...updateData }));
      
      showToast("Business info updated successfully!", "success");
    } catch (error) {
      console.error("Error updating business info:", error);
      showToast("Failed to update info", "error");
    }
  };

  const updatePasswordFunc = async () => {
    const currentPassword = document.getElementById('currentPassword')?.value;
    const newPassword = document.getElementById('newPassword')?.value;
    const confirmPassword = document.getElementById('confirmPassword')?.value;
    
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast("Please fill all password fields", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match!", "error");
      return;
    }
    if (newPassword.length < 6) {
      showToast("Password must be at least 6 characters!", "error");
      return;
    }
    
    try {
      const user = auth.currentUser;
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      showToast("Password changed successfully! Please login again.", "success");
      document.getElementById('currentPassword').value = '';
      document.getElementById('newPassword').value = '';
      document.getElementById('confirmPassword').value = '';
      setTimeout(() => {
        auth.signOut();
        window.location.href = '/login';
      }, 2000);
    } catch (error) {
      console.error("Error changing password:", error);
      if (error.code === 'auth/wrong-password') {
        showToast("Current password is incorrect!", "error");
      } else if (error.code === 'auth/requires-recent-login') {
        showToast("Please log out and log in again to change password.", "error");
      } else {
        showToast("Failed to change password. Please try again.", "error");
      }
    }
  };

  const getCurrentLocation = () => {
    setGettingLocation(true);
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported by your browser", "error");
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
          const city = data.address?.city || data.address?.town || data.address?.state || "";
          const country = data.address?.country || "";
          const locationString = [city, country].filter(Boolean).join(", ");
          setFormData({ ...formData, location: locationString || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}` });
          showToast("Location detected!", "success");
        } catch (error) {
          console.error("Reverse geocoding error:", error);
          showToast("Could not get address. Please enter manually.", "error");
        }
        setGettingLocation(false);
      },
      (error) => {
        console.error("Geolocation error:", error);
        showToast("Unable to get your location. Please allow location access.", "error");
        setGettingLocation(false);
      }
    );
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    
    for (const file of files) {
      if (file.size > 2 * 1024 * 1024) {
        showToast(`Image ${file.name} is larger than 2MB`, "error");
        return;
      }
    }
    
    if (imagePreviews.length + files.length > 5) {
      showToast("You can upload maximum 5 images", "error");
      return;
    }
    
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDishImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Image size should be less than 2MB", "error");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setDishImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = (index) => {
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleProfilePictureUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please upload an image file", "error");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Image size should be less than 2MB", "error");
      return;
    }
    setUploading(true);
    
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result;
      setProfilePicturePreview(base64String);
      
      try {
        const user = auth.currentUser;
        const userRef = doc(db, "users", user.uid);
        await updateDoc(userRef, { 
          photoURL: base64String, 
          updatedAt: new Date().toISOString() 
        });
        showToast("Profile picture updated!", "success");
        await fetchOwnerData();
      } catch (error) {
        console.error("Error saving profile picture:", error);
        showToast("Failed to update profile picture", "error");
      }
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleAddExtra = () => {
    setFormData({ ...formData, extras: [...formData.extras, { name: "", price: "" }] });
  };

  const handleRemoveExtra = (index) => {
    const newExtras = formData.extras.filter((_, i) => i !== index);
    setFormData({ ...formData, extras: newExtras });
  };

  const handleExtraChange = (index, field, value) => {
    const newExtras = [...formData.extras];
    newExtras[index][field] = value;
    setFormData({ ...formData, extras: newExtras });
  };

  const validatePrice = (value) => {
    const num = parseFloat(value);
    if (num < 0) return 0;
    return num;
  };

  const updateOrderToNextStatus = async (order) => {
    const statusFlow = {
      'pending': 'preparing',
      'preparing': 'delivered',
      'delivered': 'completed',
      'completed': 'completed'
    };
    
    const currentStatus = order.status;
    const newStatus = statusFlow[currentStatus];
    
    if (currentStatus === 'completed' || !newStatus || newStatus === currentStatus) {
      showToast("Order is already completed!", "info");
      return;
    }
    
    try {
      const orderRef = doc(db, "orders", order.id);
      await updateDoc(orderRef, {
        status: newStatus,
        updatedAt: new Date()
      });
      
      const statusMessages = {
        'preparing': "Order status updated to: Preparing",
        'delivered': "Order status updated to: Delivered", 
        'completed': "Order completed!"
      };
      
      showToast(statusMessages[newStatus] || `Order updated to ${newStatus}!`, "success");
    } catch (error) {
      console.error("Error updating order:", error);
      showToast("Failed to update order status", "error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;

    setIsSubmitting(true);

    try {
      if (listingType === "food") {
        const ownerEmail = user?.email || "";
        const ownerPhone = userData?.phoneNumber || "";
        
        let existingMenuItems = [];
        if (editingItem) {
          const existingRestaurantDoc = await getDoc(doc(db, "foods", editingItem.id));
          if (existingRestaurantDoc.exists()) {
            existingMenuItems = existingRestaurantDoc.data().menuItems || [];
          }
        }
        
        const restaurantData = {
          title: formData.title,
          location: formData.location,
          cuisine: formData.cuisine,
          description: formData.description,
          status: "open",
          ownerId: user.uid,
          ownerName: userData?.fullName || userData?.businessName,
          ownerEmail: ownerEmail,
          ownerPhone: ownerPhone,
          updatedAt: new Date(),
          images: imagePreviews,
          thumbnail: imagePreviews[0] || "",
          menuItems: existingMenuItems,
        };
        
        if (!editingItem) {
          restaurantData.createdAt = new Date();
        }
        
        if (editingItem) {
          await updateDoc(doc(db, "foods", editingItem.id), restaurantData);
          showToast("Restaurant updated successfully!", "success");
        } else {
          await addDoc(collection(db, "foods"), restaurantData);
          showToast("Restaurant added successfully!", "success");
        }
      } else if (listingType === "menuItem") {
        const validExtras = formData.extras.filter(extra => extra.name && extra.price);
        
        const menuItemData = {
          name: formData.name,
          price: validatePrice(formData.price),
          category: formData.category,
          description: formData.dishDescription,
          image: dishImagePreview || "",
          hasOptions: formData.hasOptions,
          extras: validExtras,
          createdAt: editingMenuItem ? editingMenuItem.createdAt : new Date(),
        };
        
        const restaurantRef = doc(db, "foods", formData.restaurantId);
        const restaurantDoc = await getDoc(restaurantRef);
        
        if (restaurantDoc.exists()) {
          const currentMenuItems = restaurantDoc.data().menuItems || [];
          let updatedMenuItems;
          
          if (editingMenuItem) {
            updatedMenuItems = currentMenuItems.map(item => {
              if (item.createdAt === editingMenuItem.createdAt) {
                return menuItemData;
              }
              if (item.name === editingMenuItem.name && item.price === editingMenuItem.price && !item.createdAt) {
                return menuItemData;
              }
              return item;
            });
          } else {
            updatedMenuItems = [...currentMenuItems, menuItemData];
          }
          
          await updateDoc(restaurantRef, { 
            menuItems: updatedMenuItems, 
            updatedAt: new Date() 
          });
          
          showToast(editingMenuItem ? "Menu item updated successfully!" : "Menu item added successfully!", "success");
        }
      } else if (listingType === "room") {
        const ownerEmail = user?.email || '';
        const ownerPhone = userData?.phoneNumber || '';
        const ownerPhoto = userData?.photoURL || '';
        const ownerFullName = userData?.fullName || userData?.businessName || '';
        const roomData = {
          title: formData.title,
          price: validatePrice(formData.price),
          location: formData.location,
          roomType: formData.roomType,
          description: formData.description,
          amenities: formData.amenities,
          area: formData.area,
          status: formData.status,
          bedrooms: formData.bedrooms || '',
          bathrooms: formData.bathrooms || '',
          ownerId: user.uid,
          ownerName: ownerFullName,
          ownerEmail: ownerEmail,
          ownerPhone: ownerPhone,
          ownerPhoto: ownerPhoto,
          updatedAt: new Date(),
          images: imagePreviews,
          thumbnail: imagePreviews[0] || "",
        };
        if (!editingItem) {
          roomData.createdAt = new Date();
        }
        if (editingItem) {
          await updateDoc(doc(db, "rooms", editingItem.id), roomData);
          showToast("Room updated successfully!", "success");
        } else {
          await addDoc(collection(db, "rooms"), roomData);
          showToast("Room added successfully!", "success");
        }
      }
      
      setShowModal(false);
      resetForm();
      await fetchListings();
      
    } catch (error) {
      console.error("Error saving:", error);
      showToast("Failed to save. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteListing = async (type, id) => {
    setConfirmDialog({
      show: true,
      message: "Are you sure you want to delete this listing?",
      onConfirm: async () => {
        setConfirmDialog({ ...confirmDialog, show: false });
        setIsDeleting(true);
        try {
          const collectionName = type === "room" ? "rooms" : "foods";
          await deleteDoc(doc(db, collectionName, id));
          await fetchListings();
          showToast("Listing deleted successfully!", "success");
        } catch (error) {
          console.error("Error deleting listing:", error);
          showToast("Failed to delete listing.", "error");
        } finally {
          setIsDeleting(false);
        }
      },
      onCancel: () => setConfirmDialog({ show: false, message: "", onConfirm: null, onCancel: null }),
    });
  };

  const handleDeleteMenuItem = async (restaurantId, itemToDelete) => {
    setConfirmDialog({
      show: true,
      message: "Are you sure you want to delete this menu item?",
      onConfirm: async () => {
        setConfirmDialog({ ...confirmDialog, show: false });
        setIsDeleting(true);
        try {
          const restaurantRef = doc(db, "foods", restaurantId);
          await updateDoc(restaurantRef, { 
            menuItems: arrayRemove(itemToDelete),
            updatedAt: new Date() 
          });
          await fetchListings();
          showToast("Menu item deleted successfully!", "success");
        } catch (error) {
          console.error("Error deleting menu item:", error);
          showToast("Failed to delete menu item.", "error");
        } finally {
          setIsDeleting(false);
        }
      },
      onCancel: () => setConfirmDialog({ show: false, message: "", onConfirm: null, onCancel: null }),
    });
  };

  const handleEditMenuItem = (restaurant, menuItem) => {
    setEditingMenuItem(menuItem);
    setListingType("menuItem");
    setFormData({
      ...formData,
      restaurantId: restaurant.id,
      restaurantName: restaurant.title,
      name: menuItem.name,
      price: menuItem.price,
      category: menuItem.category || "",
      dishDescription: menuItem.description || "",
      hasOptions: menuItem.hasOptions || false,
      extras: menuItem.extras && menuItem.extras.length > 0 ? menuItem.extras : [{ name: "", price: "" }],
    });
    setDishImagePreview(menuItem.image || null);
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      title: "",
      price: "",
      location: "",
      image: "",
      images: [],
      amenities: [],
      status: "available",
      roomType: "",
      description: "",
      bedrooms: "",
      bathrooms: "",
      area: "",
      cuisine: "",
      name: "",
      category: "",
      restaurantId: "",
      restaurantName: "",
      dishDescription: "",
      hasOptions: false,
      extras: [{ name: "", price: "" }],
    });
    setImagePreviews([]);
    setDishImagePreview(null);
    setEditingItem(null);
    setEditingMenuItem(null);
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
    <div className="owner-dashboard">
      {(isSubmitting || isDeleting || uploading) && (
        <div className="loading-overlay">
          <div className="loading-spinner-large"></div>
        </div>
      )}

      {toast.show && (
        <div className={`toast-notification ${toast.type}`}>
          <div className="toast-content">
            {toast.type === "success" && <i className="fas fa-check-circle"></i>}
            {toast.type === "error" && <i className="fas fa-exclamation-circle"></i>}
            {toast.type === "info" && <i className="fas fa-info-circle"></i>}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {confirmDialog.show && (
        <div className="confirm-overlay" onClick={() => confirmDialog.onCancel && confirmDialog.onCancel()}>
          <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-header">
              <i className="fas fa-question-circle"></i>
              <h3>Confirm Action</h3>
            </div>
            <div className="confirm-body">
              <p>{confirmDialog.message}</p>
            </div>
            <div className="confirm-footer">
              <button className="confirm-cancel" onClick={confirmDialog.onCancel}>Cancel</button>
              <button className="confirm-ok" onClick={confirmDialog.onConfirm}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}

      <div className="dashboard-container">
        {/* Sidebar */}
        <div className="dashboard-sidebar">
          <div className="user-profile">
            <div className="profile-picture-container">
              <div className="profile-picture">
                {profilePicturePreview ? (
                  <img src={profilePicturePreview} alt="Profile" />
                ) : (
                  <div className="profile-picture-placeholder">
                    {userData?.businessName?.charAt(0) || userData?.fullName?.charAt(0) || "O"}
                  </div>
                )}
                <label className="upload-btn" htmlFor="owner-profile-pic">
                  {uploading ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-camera"></i>}
                </label>
                <input type="file" id="owner-profile-pic" accept="image/*" onChange={handleProfilePictureUpload} style={{ display: "none" }} disabled={uploading} />
              </div>
            </div>
            <h3 className="user-name">{userData?.businessName || userData?.fullName || "Owner"}</h3>
            <p className="user-email">{userData?.email || auth.currentUser?.email}</p>
            <span className="user-badge">Owner Account</span>
          </div>

          <nav className="dashboard-nav">
            <button className={`nav-item ${activeTab === "overview" ? "active" : ""}`} onClick={() => setActiveTab("overview")}><i className="fas fa-chart-line"></i> Overview</button>
            <button className={`nav-item ${activeTab === "rooms" ? "active" : ""}`} onClick={() => setActiveTab("rooms")}><i className="fas fa-home"></i> My Rooms</button>
            <button className={`nav-item ${activeTab === "foods" ? "active" : ""}`} onClick={() => setActiveTab("foods")}><i className="fas fa-utensils"></i> My Foods</button>
            <button className={`nav-item ${activeTab === "orders" ? "active" : ""}`} onClick={() => setActiveTab("orders")}>
              <i className="fas fa-shopping-cart"></i> Orders
              {activeOrdersCount > 0 && <span className="badge">{activeOrdersCount}</span>}
            </button>
            <button className={`nav-item ${activeTab === "requests" ? "active" : ""}`} onClick={() => setActiveTab("requests")}>
              <i className="fas fa-inbox"></i> Requests
              {requests.filter(r => r.status === 'pending').length > 0 && <span className="badge">{requests.filter(r => r.status === 'pending').length}</span>}
            </button>
            <button className={`nav-item ${activeTab === "settings" ? "active" : ""}`} onClick={() => setActiveTab("settings")}><i className="fas fa-cog"></i> Settings</button>
          </nav>
        </div>

        {/* Main Content */}
        <div className="dashboard-content">
          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <div className="tab-content">
              <div className="content-header">
                <h2><i className="fas fa-chart-line"></i> Dashboard Overview</h2>
                <p className="welcome-text">Welcome back, {userData?.fullName || "Owner"}!</p>
              </div>
              <div className="stats-overview-grid">
                <div className="stat-overview-card">
                  <div className="stat-overview-icon total-sales"><i className="fas fa-dollar-sign"></i></div>
                  <div className="stat-overview-info">
                    <h3>Total Sales</h3>
                    <p className="stat-value">AED {stats.totalSales.toFixed(2)}</p>
                  </div>
                </div>
                <div className="stat-overview-card">
                  <div className="stat-overview-icon total-orders"><i className="fas fa-shopping-bag"></i></div>
                  <div className="stat-overview-info">
                    <h3>Total Orders</h3>
                    <p className="stat-value">{stats.totalOrders}</p>
                  </div>
                </div>
                <div className="stat-overview-card">
                  <div className="stat-overview-icon completed-orders"><i className="fas fa-check-circle"></i></div>
                  <div className="stat-overview-info">
                    <h3>Completed Orders</h3>
                    <p className="stat-value">{stats.completedOrders}</p>
                  </div>
                </div>
                <div className="stat-overview-card">
                  <div className="stat-overview-icon total-products"><i className="fas fa-box"></i></div>
                  <div className="stat-overview-info">
                    <h3>Total Products</h3>
                    <p className="stat-value">{stats.totalProducts}</p>
                  </div>
                </div>
              </div>
              <div className="recent-orders-section">
                <div className="section-header">
                  <h3><i className="fas fa-clock"></i> Recent Orders</h3>
                </div>
                <div className="orders-table-container">
                  <table className="orders-table">
                    <thead>
                      <tr><th>Order ID</th><th>Customer</th><th>Products</th><th>Amount</th><th>Date</th></tr></thead>
                    <tbody>
                      {orders.slice(0, 5).map((order) => (
                        <tr key={order.id}>
                          <td>#{order.orderId}</td>
                          <td>{order.userName}</td>
                          <td>{order.items?.length || 0} items</td>
                          <td>AED {order.total?.toFixed(2)}</td>
                          <td>{order.createdAt?.toDate ? new Date(order.createdAt.toDate()).toLocaleDateString() : new Date(order.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                      {orders.length === 0 && (
                        <tr><td colSpan="5" style={{ textAlign: "center", padding: "40px" }}>No orders yet</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ROOMS TAB */}
          {activeTab === "rooms" && (
            <div className="tab-content">
              <div className="content-header">
                <h2><i className="fas fa-home"></i> My Rooms</h2>
                <button className="add-btn" onClick={() => { setListingType("room"); setEditingItem(null); resetForm(); setShowModal(true); }}><i className="fas fa-plus"></i> Add New Room</button>
              </div>
              <div className="listings-grid">
                {listings.filter((l) => l.type === "room").length > 0 ? (
                  listings.filter((l) => l.type === "room").map((room) => (
                    <div className="listing-card" key={room.id}>
                      <div className="listing-image"><img src={room.thumbnail || "https://via.placeholder.com/300x200"} alt={room.title} /><span className={`listing-status ${room.status}`}>{room.status}</span></div>
                      <div className="listing-info">
                        <h4>{room.title}</h4>
                        <p className="listing-price">AED {room.price}/month</p>
                        <p className="listing-location"><i className="fas fa-map-marker-alt"></i> {room.location}</p>
                        <div className="listing-actions">
                          <button className="edit-btn" onClick={() => { setEditingItem(room); setListingType("room"); setFormData({ ...room }); setImagePreviews(room.images || []); setShowModal(true); }}><i className="fas fa-edit"></i> Edit</button>
                          <button className="delete-btn" onClick={() => handleDeleteListing("room", room.id)}><i className="fas fa-trash"></i> Delete</button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-state"><i className="fas fa-home empty-icon"></i><h3>No rooms yet</h3><p>Click "Add New Room" to list your first property</p></div>
                )}
              </div>
            </div>
          )}

          {/* FOODS TAB - Updated without Main Dish */}
          {activeTab === "foods" && (
            <div className="tab-content">
              <div className="content-header">
                <h2><i className="fas fa-utensils"></i> My Restaurants</h2>
                <button className="add-btn" onClick={() => { setListingType("food"); setEditingItem(null); resetForm(); setShowModal(true); }}><i className="fas fa-plus"></i> Add Restaurant</button>
              </div>
              <div className="restaurants-grid">
                {listings.filter((l) => l.type === "food").length > 0 ? (
                  listings.filter((l) => l.type === "food").map((restaurant) => (
                    <div className="restaurant-card" key={restaurant.id}>
                      <div className="restaurant-header">
                        <div className="restaurant-image">
                          <img src={restaurant.thumbnail || "https://via.placeholder.com/120x120"} alt={restaurant.title} />
                          <span className={`restaurant-status ${restaurant.status}`}>{restaurant.status === 'open' ? 'Open' : 'Closed'}</span>
                        </div>
                        <div className="restaurant-info">
                          <h3>{restaurant.title}</h3>
                          <p className="restaurant-location"><i className="fas fa-map-marker-alt"></i> {restaurant.location}</p>
                          <p className="restaurant-cuisine"><i className="fas fa-utensils"></i> {restaurant.cuisine || "Myanmar Cuisine"}</p>
                          <div className="restaurant-actions">
                            <button className={`status-toggle-btn ${restaurant.status === 'open' ? 'open' : 'closed'}`} onClick={() => toggleRestaurantStatus(restaurant.id, restaurant.status)}>
                              <i className={`fas ${restaurant.status === 'open' ? 'fa-toggle-on' : 'fa-toggle-off'}`}></i>
                              {restaurant.status === 'open' ? 'Close Restaurant' : 'Open Restaurant'}
                            </button>
                            <button className="edit-restaurant-btn" onClick={() => { setEditingItem(restaurant); setListingType("food"); setFormData({ ...restaurant }); setImagePreviews(restaurant.images || []); setShowModal(true); }}><i className="fas fa-edit"></i> Edit</button>
                            <button className="delete-restaurant-btn" onClick={() => handleDeleteListing("food", restaurant.id)}><i className="fas fa-trash"></i> Delete</button>
                          </div>
                        </div>
                      </div>
                      <div className="menu-items-section">
                        <div className="menu-header">
                          <h4><i className="fas fa-list-ul"></i> Menu Items</h4>
                          <button className="add-menu-btn" onClick={() => { 
                            setListingType("menuItem"); 
                            setEditingMenuItem(null);
                            setFormData({ 
                              ...formData, 
                              restaurantId: restaurant.id, 
                              restaurantName: restaurant.title, 
                              category: "",
                              name: "",
                              price: "",
                              dishDescription: "",
                              hasOptions: false,
                              extras: [{ name: "", price: "" }]
                            }); 
                            setDishImagePreview(null);
                            setShowModal(true); 
                          }}>
                            <i className="fas fa-plus"></i> Add Menu Item
                          </button>
                        </div>
                        {restaurant.menuItems && restaurant.menuItems.length > 0 ? (
                          ["popular", "salad", "drink", "soup", "dessert", "appetizer"].map((cat) => {
                            const categoryItems = restaurant.menuItems.filter((item) => item.category === cat);
                            if (categoryItems.length === 0) return null;
                            const categoryNames = { 
                              popular: "Popular Items", 
                              salad: "Salads", 
                              drink: "Drinks", 
                              soup: "Soups", 
                              dessert: "Desserts", 
                              appetizer: "Appetizers" 
                            };
                            return (
                              <div key={cat} className="menu-category-section">
                                <h5 className="menu-category-title">{categoryNames[cat]}</h5>
                                <div className="menu-items-grid">
                                  {categoryItems.map((item, idx) => (
                                    <div className="menu-item-card" key={idx}>
                                      {item.image && <img src={item.image} alt={item.name} className="menu-item-image" />}
                                      <div className="menu-item-info">
                                        <h5>{item.name}</h5>
                                        <p className="menu-description">{item.description}</p>
                                        <span className="menu-price">AED {item.price}</span>
                                        {item.extras && item.extras.length > 0 && (
                                          <div className="menu-options">
                                            <small><i className="fas fa-plus-circle"></i> Extras: {item.extras.map(opt => `${opt.name} (+${opt.price} AED)`).join(', ')}</small>
                                          </div>
                                        )}
                                      </div>
                                      <div className="menu-item-actions">
                                        <button className="edit-menu-btn" onClick={() => handleEditMenuItem(restaurant, item)}><i className="fas fa-edit"></i></button>
                                        <button className="delete-menu-item-btn" onClick={() => handleDeleteMenuItem(restaurant.id, item)}><i className="fas fa-trash"></i></button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="no-menu-items"><p>No menu items yet. Click "Add Menu Item" to start adding dishes.</p></div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-state"><i className="fas fa-utensils empty-icon"></i><h3>No restaurants yet</h3><p>Click "Add Restaurant" to create your first restaurant</p></div>
                )}
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === "orders" && (
            <div className="tab-content">
              <div className="content-header">
                <h2><i className="fas fa-shopping-cart"></i> All Orders</h2>
                <p className="orders-subtitle">Pending → Preparing → Delivered → Completed</p>
              </div>
              
              <div className="orders-container">
                {orders.length > 0 ? (
                  <div className="orders-grid">
                    {orders.map((order) => (
                      <div className="order-card" key={order.id}>
                        <div className="order-header">
                          <div className="order-info">
                            <span className="order-id">#{order.orderId}</span>
                            <span className={`order-status ${order.status}`}>
                              {order.status === 'pending' && <><i className="fas fa-clock"></i> Pending</>}
                              {order.status === 'preparing' && <><i className="fas fa-utensils"></i> Preparing</>}
                              {order.status === 'delivered' && <><i className="fas fa-check-circle"></i> Delivered</>}
                              {order.status === 'completed' && <><i className="fas fa-star"></i> Completed</>}
                            </span>
                          </div>
                          <div className="order-date">
                            <i className="fas fa-calendar"></i>
                            {order.createdAt?.toDate ? new Date(order.createdAt.toDate()).toLocaleString() : new Date(order.createdAt).toLocaleString()}
                          </div>
                        </div>
                        
                        <div className="order-customer">
                          <div className="customer-avatar"><i className="fas fa-user-circle"></i></div>
                          <div className="customer-details">
                            <h4>{order.userName || 'Customer'}</h4>
                            <p><i className="fas fa-envelope"></i> {order.userEmail}</p>
                            {order.userPhone && <p><i className="fas fa-phone"></i> {order.userPhone}</p>}
                          </div>
                        </div>

                        {order.deliveryLocation && order.deliveryLocation !== "Location not available" && order.deliveryLocation !== "Location permission denied" && (
                          <div className="delivery-location">
                            <p><i className="fas fa-location-dot"></i> <strong>Delivery to:</strong> {order.deliveryLocation}</p>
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
                              <div className="order-item-price">AED {item.totalPrice?.toFixed(2)}</div>
                              {item.extras && item.extras.length > 0 && (
                                <div className="order-item-extras"><small><i className="fas fa-plus-circle"></i> {item.extras.map(e => e.name).join(', ')}</small></div>
                              )}
                              {item.specialInstructions && (
                                <div className="order-item-note"><small><i className="fas fa-comment"></i> {item.specialInstructions}</small></div>
                              )}
                            </div>
                          ))}
                        </div>
                        
                        <div className="order-summary">
                          <div className="summary-line"><span>Subtotal</span><span>AED {order.subtotal?.toFixed(2) || '0.00'}</span></div>
                          <div className="summary-line"><span>Delivery Fee</span><span className="free">Free</span></div>
                          {order.serviceFee > 0 && <div className="summary-line"><span>Service Fee</span><span>AED {order.serviceFee?.toFixed(2) || '0.00'}</span></div>}
                          <div className="summary-total"><span>Total</span><span>AED {order.total?.toFixed(2) || '0.00'}</span></div>
                        </div>
                        
                        <div className="order-actions">
                          {order.status === 'pending' && (
                            <button className="next-status-btn" onClick={() => updateOrderToNextStatus(order)}>
                              <i className="fas fa-utensils"></i> Start Preparing
                            </button>
                          )}
                          {order.status === 'preparing' && (
                            <button className="next-status-btn" onClick={() => updateOrderToNextStatus(order)}>
                              <i className="fas fa-motorcycle"></i> Mark as Delivered
                            </button>
                          )}
                          {order.status === 'delivered' && (
                            <button className="next-status-btn" onClick={() => updateOrderToNextStatus(order)}>
                              <i className="fas fa-check-double"></i> Complete Order
                            </button>
                          )}
                          {order.status === 'completed' && (
                            <button className="next-status-btn completed" disabled>
                              <i className="fas fa-check-circle"></i> Completed
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state"><i className="fas fa-shopping-cart empty-icon"></i><h3>No orders yet</h3><p>When customers place orders, they will appear here.</p></div>
                )}
              </div>
            </div>
          )}

          {/* REQUESTS TAB */}
          {activeTab === "requests" && (
            <div className="tab-content">
              <div className="content-header">
                <h2><i className="fas fa-inbox"></i> Rental Requests</h2>
                <p className="requests-subtitle">Review and manage incoming rental requests</p>
              </div>
              <div className="requests-container">
                {requests.length > 0 ? (
                  <div className="requests-grid">
                    {requests.map((request) => (
                      <div className="request-card" key={request.id}>
                        <div className="request-header">
                          <div className="request-room-image"><img src={request.roomImage || 'https://via.placeholder.com/80'} alt={request.roomTitle} /></div>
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
                            </span>
                          </div>
                        </div>
                        <div className="request-user-info">
                          <div className="request-user-details">
                            <p><i className="fas fa-user"></i> <strong>{request.userName}</strong></p>
                            <p><i className="fas fa-envelope"></i> {request.userEmail}</p>
                            <p><i className="fas fa-phone"></i> {request.userPhone || 'Not provided'}</p>
                          </div>
                          <div className="request-message"><p><i className="fas fa-comment"></i> "{request.message}"</p></div>
                          <div className="request-date"><small>Requested: {request.createdAt?.toDate ? new Date(request.createdAt.toDate()).toLocaleDateString() : new Date(request.createdAt).toLocaleDateString()}</small></div>
                        </div>
                        {request.status === 'pending' && (
                          <div className="request-actions">
                            <button className="accept-request" onClick={() => updateRequestStatus(request.id, 'accepted')}><i className="fas fa-check"></i> Accept</button>
                            <button className="reject-request" onClick={() => updateRequestStatus(request.id, 'rejected')}><i className="fas fa-times"></i> Reject</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state"><i className="fas fa-inbox empty-icon"></i><h3>No requests yet</h3><p>When users request your rooms, they will appear here.</p></div>
                )}
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === "settings" && (
            <div className="tab-content">
              <h2><i className="fas fa-cog"></i> Owner Settings</h2>
              <div className="settings-sections">
                <div className="settings-section">
                  <h3 className="section-title"><i className="fas fa-store"></i> Business Information</h3>
                  <form className="settings-form" onSubmit={(e) => e.preventDefault()}>
                    <div className="form-row">
                      <div className="form-group"><label>Business Name</label><input type="text" id="businessName" defaultValue={userData?.businessName || ""} placeholder="Your business name" /></div>
                      <div className="form-group"><label>Business License</label><input type="text" id="businessLicense" placeholder="License number" /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>Email</label><input type="email" defaultValue={userData?.email || auth.currentUser?.email} disabled className="readonly-field" /></div>
                      <div className="form-group"><label>Phone Number</label><input type="tel" id="phoneNumber" defaultValue={userData?.phoneNumber || ""} placeholder="Contact number" /></div>
                    </div>
                    <div className="form-group"><label>Business Address</label><input type="text" id="businessAddress" placeholder="Full address" /></div>
                    <button type="button" className="save-btn" onClick={updateBusinessInfo}><i className="fas fa-save"></i> Save Business Info</button>
                  </form>
                </div>
                <div className="settings-section">
                  <h3 className="section-title"><i className="fas fa-lock"></i> Security</h3>
                  <form className="settings-form" onSubmit={(e) => e.preventDefault()}>
                    <div className="form-group"><label>Current Password</label><input type="password" id="currentPassword" placeholder="Enter current password" /></div>
                    <div className="form-row">
                      <div className="form-group"><label>New Password</label><input type="password" id="newPassword" placeholder="Min. 6 characters" /></div>
                      <div className="form-group"><label>Confirm Password</label><input type="password" id="confirmPassword" placeholder="Confirm new password" /></div>
                    </div>
                    <button type="button" className="change-pwd-btn" onClick={updatePasswordFunc}><i className="fas fa-key"></i> Change Password</button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ADD/EDIT MODAL */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content compact-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingItem ? "Edit" : "Add New"} {listingType === "room" ? "Room" : listingType === "menuItem" ? "Menu Item" : "Restaurant"}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><i className="fas fa-times"></i></button>
            </div>
            <form onSubmit={handleSubmit} className="compact-form">
              {listingType === "food" && (
                <>
                  <div className="form-row-compact">
                    <div className="form-group-compact"><label>Restaurant Name</label><input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required placeholder="e.g., Shwe Zun Restaurant" /></div>
                    <div className="form-group-compact"><label>Cuisine Type</label><select value={formData.cuisine} onChange={(e) => setFormData({ ...formData, cuisine: e.target.value })}><option value="">Select</option><option value="Myanmar">Myanmar (Burmese)</option><option value="Shan">Shan</option><option value="Rakhine">Rakhine</option></select></div>
                  </div>
                  <div className="form-row-compact">
                    <div className="form-group-compact"><label>Location</label><div className="location-input-group"><input type="text" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} required placeholder="e.g., Al Nahda, Dubai" /><button type="button" className="location-btn" onClick={getCurrentLocation} disabled={gettingLocation}><i className="fas fa-location-dot"></i> {gettingLocation ? "Getting..." : "Auto"}</button></div></div>
                    <div className="form-group-compact"><label>Restaurant Description</label><input type="text" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Brief description..." /></div>
                  </div>
                  <div className="form-group-compact"><label>Restaurant Images (Max 5)</label><div className="image-upload-compact"><label className="image-upload-btn-compact"><i className="fas fa-cloud-upload-alt"></i> Upload Images<input type="file" accept="image/*" multiple onChange={handleImageUpload} style={{ display: "none" }} /></label>{imagePreviews.length > 0 && (<div className="image-preview-compact">{imagePreviews.map((preview, index) => (<div key={index} className="preview-thumb"><img src={preview} alt="" />{index === 0 && <span className="thumb-badge">Main</span>}<button type="button" onClick={() => removeImage(index)} className="remove-thumb"><i className="fas fa-times"></i></button></div>))}</div>)}</div></div>
                </>
              )}

              {listingType === "menuItem" && (
                <>
                  <div className="form-group-compact"><label>Restaurant</label><input type="text" value={formData.restaurantName || ""} disabled className="readonly-field" /></div>
                  <div className="form-row-compact">
                    <div className="form-group-compact"><label>Dish Name</label><input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required placeholder="e.g., Mohinga" /></div>
                    <div className="form-group-compact"><label>Price (AED)</label><input type="number" min="0" step="0.5" value={formData.price} onChange={(e) => setFormData({ ...formData, price: Math.max(0, parseFloat(e.target.value) || 0) })} required placeholder="Base price" /></div>
                  </div>
                  <div className="form-group-compact"><label>Category</label><select value={formData.category || ""} onChange={(e) => setFormData({ ...formData, category: e.target.value })} required>
                    <option value="">Select category</option>
                    <option value="popular">Popular</option>
                    <option value="salad">Salad</option>
                    <option value="drink">Drink</option>
                    <option value="soup">Soup</option>
                    <option value="dessert">Dessert</option>
                    <option value="appetizer">Appetizer</option>
                  </select></div>
                  <div className="form-group-compact"><label>Dish Description</label><input type="text" value={formData.dishDescription} onChange={(e) => setFormData({ ...formData, dishDescription: e.target.value })} placeholder="Describe the dish..." /></div>
                  <div className="form-group-compact"><label>Dish Image (Optional)</label><div className="dish-image-upload">{dishImagePreview ? (<div className="dish-image-preview"><img src={dishImagePreview} alt="Dish" /><button type="button" onClick={() => { setDishImagePreview(null); }} className="remove-dish-image"><i className="fas fa-times"></i></button></div>) : (<label className="dish-image-upload-btn"><i className="fas fa-image"></i> Add Photo<input type="file" accept="image/*" onChange={handleDishImageUpload} style={{ display: "none" }} /></label>)}</div></div>
                  <div className="checkbox-group"><label className="checkbox-label"><input type="checkbox" checked={formData.hasOptions} onChange={(e) => setFormData({ ...formData, hasOptions: e.target.checked })} /> Add extra options (extra meat, extra cheese, sauce, etc.)</label></div>
                  {formData.hasOptions && (<div className="extras-section"><label>Extra Options (Customers can add these for extra charge)</label>{formData.extras.map((extra, index) => (<div className="option-row-compact" key={index}><input type="text" placeholder="Option name (e.g., Extra Egg)" value={extra.name} onChange={(e) => handleExtraChange(index, "name", e.target.value)} /><input type="number" min="0" step="0.5" placeholder="Extra price (AED)" value={extra.price} onChange={(e) => handleExtraChange(index, "price", Math.max(0, parseFloat(e.target.value) || 0))} />{formData.extras.length > 1 && (<button type="button" className="remove-option-compact" onClick={() => handleRemoveExtra(index)}><i className="fas fa-trash"></i></button>)}</div>))}<button type="button" className="add-option-compact" onClick={handleAddExtra}><i className="fas fa-plus"></i> Add Extra Option</button></div>)}
                </>
              )}

              {listingType === "room" && (
                <>
                  <div className="form-row-compact">
                    <div className="form-group-compact"><label>Room Title</label><input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required placeholder="e.g., Cozy Studio" /></div>
                    <div className="form-group-compact"><label>Price (AED/month)</label><input type="number" min="0" value={formData.price} onChange={(e) => setFormData({ ...formData, price: Math.max(0, parseFloat(e.target.value) || 0) })} required placeholder="Monthly rent" /></div>
                  </div>
                  <div className="form-row-compact">
                    <div className="form-group-compact"><label>Location</label><div className="location-input-group"><input type="text" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} required placeholder="e.g., Dubai Marina" /><button type="button" className="location-btn" onClick={getCurrentLocation} disabled={gettingLocation}><i className="fas fa-location-dot"></i></button></div></div>
                    <div className="form-group-compact"><label>Room Type</label><select value={formData.roomType} onChange={(e) => setFormData({ ...formData, roomType: e.target.value })}><option value="">Select</option><option value="Studio">Studio</option><option value="1 Bedroom">1 Bedroom</option><option value="2 Bedroom">2 Bedroom</option><option value="3 Bedroom">3 Bedroom</option><option value="Shared">Shared Room</option><option value="Master">Master Room</option></select></div>
                  </div>
                  <div className="form-row-compact">
                    <div className="form-group-compact"><label>Bedrooms</label><input type="number" min="0" value={formData.bedrooms} onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })} placeholder="Count" /></div>
                    <div className="form-group-compact"><label>Bathrooms</label><input type="number" min="0" step="1" value={formData.bathrooms} onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })} placeholder="Count" /></div>
                  </div>
                  <div className="form-row-compact">
                    <div className="form-group-compact"><label>Area (sq ft)</label><input type="text" value={formData.area} onChange={(e) => setFormData({ ...formData, area: e.target.value })} placeholder="e.g., 800" /></div>
                    <div className="form-group-compact"><label>Status</label><select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}><option value="available">Available</option><option value="rented">Rented</option><option value="maintenance">Maintenance</option></select></div>
                  </div>
                  <div className="form-group-compact"><label>Description</label><textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Brief description of the room..." rows="2" style={{ width: "100%", padding: "10px", borderRadius: "10px", border: "1.5px solid #e0d8c8", fontFamily: "inherit", resize: "vertical" }} /></div>
                  <div className="form-group-compact"><label>Amenities</label><div className="amenities-pill-grid">{[{ name: "WiFi", icon: "fa-wifi" }, { name: "AC", icon: "fa-wind" }, { name: "Kitchen", icon: "fa-utensils" }, { name: "Parking", icon: "fa-parking" }, { name: "Pool", icon: "fa-swimmer" }, { name: "Gym", icon: "fa-dumbbell" }, { name: "TV", icon: "fa-tv" }, { name: "Washer", icon: "fa-tshirt" }, { name: "Balcony", icon: "fa-building" }, { name: "Pet Friendly", icon: "fa-paw" }].map((amenity) => (<button key={amenity.name} type="button" className={`amenity-pill ${formData.amenities?.includes(amenity.name) ? 'active' : ''}`} onClick={() => { const newAmenities = formData.amenities?.includes(amenity.name) ? formData.amenities.filter(a => a !== amenity.name) : [...(formData.amenities || []), amenity.name]; setFormData({ ...formData, amenities: newAmenities }); }}><i className={`fas ${amenity.icon}`}></i>{amenity.name}</button>))}</div></div>
                  <div className="form-group-compact"><label>Room Images (Max 5)</label><div className="image-upload-compact"><label className="image-upload-btn-compact"><i className="fas fa-cloud-upload-alt"></i> Upload<input type="file" accept="image/*" multiple onChange={handleImageUpload} style={{ display: "none" }} /></label>{imagePreviews.length > 0 && (<div className="image-preview-compact">{imagePreviews.map((preview, index) => (<div key={index} className="preview-thumb"><img src={preview} alt="" />{index === 0 && <span className="thumb-badge">Main</span>}<button type="button" onClick={() => removeImage(index)} className="remove-thumb"><i className="fas fa-times"></i></button></div>))}</div>)}</div></div>
                </>
              )}

              <div className="modal-buttons-compact">
                <button type="button" className="cancel-btn-compact" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="submit-btn-compact" disabled={isSubmitting}>
                  <i className={`fas ${isSubmitting ? 'fa-spinner fa-spin' : 'fa-save'}`}></i>
                  {isSubmitting ? (editingItem || editingMenuItem ? "Updating..." : "Saving...") : (editingItem || editingMenuItem ? "Update" : "Save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;