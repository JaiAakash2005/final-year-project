// import { createContext, useEffect, useState } from "react";
// import socket from "../socket";

// export const AuthContext = createContext();

// const GlobalLoader = () => (
//   <div className="logout-overlay">
//     <div className="spinner"></div>
//     <p>Session expired. Logging out...</p>
//   </div>
// );

// export const AuthProvider = ({ children }) => {
//   const [authLoading, setAuthLoading] = useState(false);

//   // ✅ parse user properly
//   const user = JSON.parse(localStorage.getItem("user"));

//   /* =======================
//      SOCKET CONNECT (ONCE)
//   ======================= */
//   useEffect(() => {
//     if (!user?.userId) return;

//     socket.connect();
//     socket.emit("join", { userId: user.userId });

//     return () => {
//       socket.disconnect();
//     };
//   }, [user?.userId]);

//   /* =======================
//      FORCE LOGOUT
//   ======================= */
//   useEffect(() => {
//     socket.on("force-logout", () => {
//       setAuthLoading(true);

//       setTimeout(() => {
//         localStorage.clear();
//         window.location.href = "/";
//       }, 1200);
//     });

//     return () => socket.off("force-logout");
//   }, []);

//   return (
//     <AuthContext.Provider value={{ authLoading, setAuthLoading }}>
//       {children}
//       {authLoading && <GlobalLoader />}
//     </AuthContext.Provider>
//   );
// };
import { createContext, useContext, useEffect, useState } from "react";
import { socket } from "../socket.js";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (user?.userId) {
      socket.connect();
      socket.emit("join", { userId: user.userId });
    }

    return () => {
      socket.disconnect();
    };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
