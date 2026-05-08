import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:3000",
});

api.interceptors.request.use(
  (config) => {
    const raw = localStorage.getItem("user");
    if (raw) {
      const user = JSON.parse(raw);

      if (user?.token) {
        config.headers.Authorization = `Bearer ${user.token}`;
        console.log("🟢 Sending token:", user.token);
      } else {
        console.warn("🟠 No token in localStorage user");
      }
    } else {
      console.warn("🟠 No user in localStorage");
    }

    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      console.warn("🔴 401 received, logging out");
      localStorage.removeItem("user");
      window.location.replace("/");
    }
    return Promise.reject(err);
  },
);

export default api;
