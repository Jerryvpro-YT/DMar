import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from 'react-router-dom';
import { auth, db } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, collection, query, where, onSnapshot } from "firebase/firestore";
import "./nav.css";

function Nav() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [activeLink, setActiveLink] = useState("");
    const [user, setUser] = useState(null);
    const [userRole, setUserRole] = useState(null);
    const [notifications, setNotifications] = useState({
        orders: 0,
        requests: 0,
        userOrders: 0,
        userRequests: 0
    });
    const [showNotifications, setShowNotifications] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    const navItems = [
        { id: "home", label: "Home", path: "/" },
        { id: "rooms", label: "Rooms", path: "/rooms" },
        { id: "foods", label: "Foods", path: "/foods" },
        { id: "guide", label: "Guide", path: "/guide" },
        { id: "about", label: "About", path: "/about" }
    ];

    // Listen for auth state changes and fetch user role
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);
            
            if (currentUser) {
                try {
                    const userDoc = await getDoc(doc(db, "users", currentUser.uid));
                    if (userDoc.exists()) {
                        const userData = userDoc.data();
                        setUserRole(userData.accountType || "user");
                    } else {
                        setUserRole("user");
                    }
                } catch (error) {
                    console.error("Error fetching user role:", error);
                    setUserRole("user");
                }
            } else {
                setUserRole(null);
                setNotifications({ orders: 0, requests: 0, userOrders: 0, userRequests: 0 });
            }
        });
        return () => unsubscribe();
    }, []);

    // Listen for orders (for owners)
    useEffect(() => {
        if (!user || userRole !== "owner") return;

        const ordersQuery = query(
            collection(db, "orders"),
            where("restaurantOwnerId", "==", user.uid),
            where("status", "in", ["pending", "preparing"])
        );

        const unsubscribeOrders = onSnapshot(ordersQuery, (snapshot) => {
            const pendingOrders = snapshot.docs.filter(doc => doc.data().status === 'pending').length;
            const preparingOrders = snapshot.docs.filter(doc => doc.data().status === 'preparing').length;
            
            setNotifications(prev => ({
                ...prev,
                orders: pendingOrders + preparingOrders
            }));
        });

        return () => unsubscribeOrders();
    }, [user, userRole]);

    // Listen for room requests (for owners)
    useEffect(() => {
        if (!user || userRole !== "owner") return;

        const requestsQuery = query(
            collection(db, "requests"),
            where("ownerId", "==", user.uid),
            where("status", "==", "pending")
        );

        const unsubscribeRequests = onSnapshot(requestsQuery, (snapshot) => {
            setNotifications(prev => ({
                ...prev,
                requests: snapshot.size
            }));
        });

        return () => unsubscribeRequests();
    }, [user, userRole]);

    // Listen for user's own orders (for users)
    useEffect(() => {
        if (!user || userRole !== "user") return;

        const ordersQuery = query(
            collection(db, "orders"),
            where("userId", "==", user.uid),
            where("status", "in", ["pending", "preparing"])
        );

        const unsubscribeOrders = onSnapshot(ordersQuery, (snapshot) => {
            const activeOrders = snapshot.docs.filter(doc => 
                doc.data().status === 'pending' || doc.data().status === 'preparing'
            ).length;
            
            setNotifications(prev => ({
                ...prev,
                userOrders: activeOrders
            }));
        });

        return () => unsubscribeOrders();
    }, [user, userRole]);

    // Listen for user's own room requests (for users)
    useEffect(() => {
        if (!user || userRole !== "user") return;

        const requestsQuery = query(
            collection(db, "requests"),
            where("userId", "==", user.uid),
            where("status", "==", "pending")
        );

        const unsubscribeRequests = onSnapshot(requestsQuery, (snapshot) => {
            setNotifications(prev => ({
                ...prev,
                userRequests: snapshot.size
            }));
        });

        return () => unsubscribeRequests();
    }, [user, userRole]);

    // Set active link based on current path
    useEffect(() => {
        const currentPath = location.pathname;
        const activeItem = navItems.find(item => item.path === currentPath);
        if (activeItem) {
            setActiveLink(activeItem.id);
        } else if (currentPath === "/user-dashboard") {
            setActiveLink("user-dashboard");
        } else if (currentPath === "/owner-dashboard") {
            setActiveLink("owner-dashboard");
        } else {
            setActiveLink("");
        }
    }, [location]);

    const toggleMenu = () => {
        setIsMenuOpen(!isMenuOpen);
    };

    const handleLinkClick = (linkId, path) => {
        setActiveLink(linkId);
        setIsMenuOpen(false);
        navigate(path);
    };

    const handleDashboardClick = () => {
        setIsMenuOpen(false);
        setShowNotifications(false);
        if (userRole === "owner") {
            navigate("/owner-dashboard");
            setActiveLink("owner-dashboard");
        } else {
            navigate("/user-dashboard");
            setActiveLink("user-dashboard");
        }
    };

    const handleLogout = async () => {
        try {
            await signOut(auth);
            console.log("User logged out successfully");
            navigate("/");
        } catch (error) {
            console.error("Logout error:", error);
        }
    };

    // For owners: total of orders + requests
    // For users: total of their active orders + pending requests
    const totalNotifications = userRole === "owner" 
        ? notifications.orders + notifications.requests
        : notifications.userOrders + notifications.userRequests;

    return (
        <nav className="dmar-nav">
            <div className="nav-container">
                {/* Logo / Brand */}
                <div className="nav-brand">
                    <a 
                        href="/" 
                        className="brand-name" 
                        onClick={(e) => {
                            e.preventDefault();
                            handleLinkClick("home", "/");
                        }}
                    >
                        D<span>Mar</span>
                    </a>
                </div>

                {/* Navigation Links */}
                <ul className={`nav-links ${isMenuOpen ? "mobile-open" : ""}`}>
                    {navItems.map((item) => (
                        <li key={item.id}>
                            <a
                                href={item.path}
                                onClick={(e) => {
                                    e.preventDefault();
                                    handleLinkClick(item.id, item.path);
                                }}
                                className={activeLink === item.id ? "active" : ""}
                            >
                                {item.label}
                            </a>
                        </li>
                    ))}
                </ul>

                {/* Right Side Actions */}
                <div className="nav-actions">
                    {!user ? (
                        <>
                            <button 
                                className="login-nav-btn" 
                                onClick={() => navigate("/login")}
                            >
                                Login
                            </button>
                            <button 
                                className="signup-nav-btn" 
                                onClick={() => navigate("/signup")}
                            >
                                Sign Up
                            </button>
                        </>
                    ) : (
                        <>
                            {/* Dashboard Button with Notification Badge */}
                            <div className="dashboard-wrapper">
                                <button 
                                    className="dashboard-btn" 
                                    onClick={handleDashboardClick}
                                >
                                    <i className="fas fa-chart-line"></i>
                                    <span>
                                        {userRole === "owner" ? "Owner Dashboard" : "User Dashboard"}
                                    </span>
                                    {totalNotifications > 0 && (
                                        <span className="notification-badge">
                                            {totalNotifications}
                                        </span>
                                    )}
                                </button>
                            </div>
                            <button className="logout-btn" onClick={handleLogout}>
                                <i className="fas fa-sign-out-alt"></i>
                                <span>Log Out</span>
                            </button>
                        </>
                    )}
                </div>

                {/* Mobile Menu Toggle Button */}
                <button className="mobile-menu-toggle" onClick={toggleMenu} aria-label="Menu">
                    <i className={`fas ${isMenuOpen ? "fa-times" : "fa-bars"}`}></i>
                </button>
            </div>
        </nav>
    );
}

export default Nav;