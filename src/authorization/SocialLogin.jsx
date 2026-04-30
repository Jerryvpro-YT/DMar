// src/authorization/SocialLogin.jsx
import React, { useState } from 'react';
import { GoogleAuthProvider, FacebookAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth, db } from '../firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';

const SocialLogin = () => {
  const [loading, setLoading] = useState({ google: false, facebook: false });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const saveUserToFirestore = async (user, provider) => {
    const userDoc = await getDoc(doc(db, "users", user.uid));
    
    if (!userDoc.exists()) {
      await setDoc(doc(db, "users", user.uid), {
        fullName: user.displayName || user.email?.split('@')[0] || 'User',
        email: user.email,
        photoURL: user.photoURL || '',
        accountType: "user",
        createdAt: new Date().toISOString(),
        authProvider: provider
      });
    }
  };

  const handleGoogleLogin = async () => {
    setLoading({ ...loading, google: true });
    setError('');
    
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await saveUserToFirestore(result.user, 'google');
      
      console.log("Google login success:", result.user.displayName);
      navigate("/");
    } catch (error) {
      console.error("Google login error:", error);
      if (error.code === 'auth/popup-closed-by-user') {
        setError('Login cancelled. Please try again.');
      } else if (error.code === 'auth/account-exists-with-different-credential') {
        setError('An account already exists with this email. Please login with email/password.');
      } else {
        setError('Google login failed. Please try again.');
      }
    } finally {
      setLoading({ ...loading, google: false });
    }
  };

  const handleFacebookLogin = async () => {
    setLoading({ ...loading, facebook: true });
    setError('');
    
    try {
      const provider = new FacebookAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await saveUserToFirestore(result.user, 'facebook');
      
      console.log("Facebook login success:", result.user.displayName);
      navigate("/");
    } catch (error) {
      console.error("Facebook login error:", error);
      if (error.code === 'auth/popup-closed-by-user') {
        setError('Login cancelled. Please try again.');
      } else if (error.code === 'auth/account-exists-with-different-credential') {
        setError('An account already exists with this email. Please login with email/password.');
      } else {
        setError('Facebook login failed. Please try again.');
      }
    } finally {
      setLoading({ ...loading, facebook: false });
    }
  };

  return (
    <>
      <div className="social-divider">
        <span>Or continue with</span>
      </div>
      
      {error && <div className="social-error-message">{error}</div>}
      
      <div className="social-buttons-container">
        {/* Google Button */}
        <button 
          type="button" 
          className="social-login-btn google-login-btn"
          onClick={handleGoogleLogin}
          disabled={loading.google || loading.facebook}
        >
          {loading.google ? (
            <span className="loading-spinner-small"></span>
          ) : (
            <svg width="20" height="20" viewBox="0 0 22 22">
              <path d="M20.766 11.2763C20.766 10.4618 20.6999 9.91005 20.5569 9.33789H11.2559V12.8556H16.7927C16.6836 13.6181 16.1771 14.7706 15.082 15.544L15.064 15.664L17.7285 17.6769L17.9315 17.696C19.8236 15.9726 20.766 13.8416 20.766 11.2763Z" fill="#4285F4"/>
              <path d="M11.256 20.9818C13.5467 20.9818 15.482 20.2592 16.9315 17.696L15.082 15.544C14.3421 16.041 13.3576 16.3797 11.256 16.3797C9.01348 16.3797 7.11055 14.9212 6.45131 12.9141L6.33557 12.9236L3.55123 15.0192L3.51196 15.1284C4.95033 17.9693 7.86913 20.9818 11.256 20.9818Z" fill="#34A853"/>
              <path d="M6.45119 12.914C6.29731 12.4487 6.21108 11.9516 6.21108 11.4366C6.21108 10.9215 6.29731 10.4244 6.44033 9.95912L6.43491 9.83297L3.61897 7.70605L3.51186 7.76043C2.88457 8.99413 2.52148 10.382 2.52148 11.4366C2.52148 12.4912 2.88457 13.879 3.51186 15.1127L6.45119 12.914Z" fill="#FBBC05"/>
              <path d="M11.256 6.49277C13.4812 6.49277 14.9663 7.42324 15.8572 8.24293L17.9866 6.1988C15.4712 3.90084 13.5467 2.89062 11.256 2.89062C7.86913 2.89062 4.95033 5.89289 3.51196 8.7397L6.44045 10.9519C7.11055 8.94482 9.01348 6.49277 11.256 6.49277Z" fill="#EB4335"/>
            </svg>
          )}
          <span>{loading.google ? "Connecting..." : "Google"}</span>
        </button>

        {/* Facebook Button */}
        <button 
          type="button" 
          className="social-login-btn facebook-login-btn"
          onClick={handleFacebookLogin}
          disabled={loading.google || loading.facebook}
        >
          {loading.facebook ? (
            <span className="loading-spinner-small"></span>
          ) : (
            <svg width="20" height="20" viewBox="0 0 22 22">
              <path d="M12.1 21.5C6.6 21.5 2.1 17 2.1 11.5C2.1 6 6.6 1.5 12.1 1.5C17.6 1.5 22.1 6 22.1 11.5C22.1 17 17.6 21.5 12.1 21.5Z" fill="#1877F2"/>
              <path d="M13.9 21.5V13.5H16.7L17.1 9.5H13.9V7.5C13.9 6.5 14.1 5.5 15.3 5.5H17.1V1.5C16.7 1.5 15.5 1.5 14.3 1.5C11.5 1.5 9.9 3.1 9.9 6.5V9.5H7.1V13.5H9.9V21.5H13.9Z" fill="white"/>
            </svg>
          )}
          <span>{loading.facebook ? "Connecting..." : "Facebook"}</span>
        </button>
      </div>

      <style>{`
        .social-divider {
          text-align: center;
          margin: 25px 0 20px;
          position: relative;
        }
        .social-divider::before {
          content: "";
          position: absolute;
          width: 100%;
          height: 1px;
          background: #E8E6E1;
          left: 0;
          top: 50%;
        }
        .social-divider span {
          background: white;
          padding: 0 15px;
          position: relative;
          color: #B8AA98;
          font-size: 13px;
        }
        .social-error-message {
          background: #FEF2F2;
          color: #DC2626;
          padding: 10px;
          border-radius: 10px;
          font-size: 13px;
          text-align: center;
          margin: 15px 0;
        }
        .social-buttons-container {
          display: flex;
          gap: 12px;
          margin-bottom: 20px;
        }
        .social-login-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 12px;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          border: 1.5px solid #E8E6E1;
          background: white;
          color: #4B3B2C;
        }
        .social-login-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
        }
        .social-login-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .google-login-btn:hover:not(:disabled) {
          border-color: #4285F4;
          background: #F8FAFF;
        }
        .facebook-login-btn:hover:not(:disabled) {
          border-color: #1877F2;
          background: #F0F5FF;
        }
        .loading-spinner-small {
          width: 18px;
          height: 18px;
          border: 2px solid #E8E6E1;
          border-top-color: #E1901D;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
          display: inline-block;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @media (max-width: 500px) {
          .social-buttons-container {
            flex-direction: column;
            gap: 10px;
          }
        }
      `}</style>
    </>
  );
};

export default SocialLogin;