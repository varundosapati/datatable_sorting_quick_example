import axios from "axios";
import { runtimeConfig } from "../../config/runtimeLoader";

const apiUrl = await runtimeConfig.get("REACT_APP_URL") as string;
console.log("auth apiURL"+apiUrl);
const apiWithAuth = axios.create({
  baseURL: apiUrl
});


apiWithAuth.interceptors.request.use(
  async (config) => {
    const secretToken = await runtimeConfig.get("SECRET_TOKEN") as string;
    if (secretToken) {
      config.headers.Authorization = `${secretToken}`;
      config.headers["Content-Type"] = "application/json";
      // config.headers["Access-Control-Allow-Origin"] = "*";
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiWithAuth.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.log("Authentication failed:", error.response?.data?.message);
      // no header at all, receiving "Missing Authorization Header"
      if (error.response?.data?.message === "Missing Authorization Header") {
        console.log("Missing Authorization Header");
      }
      // Wrong user name password, receiving Invalid Credentials
      if (error.response?.data?.message === "Invalid Credentials") {
        console.log("Invalid Credentials");
      }
      // any other issue, receiving "Authentication failed"
      if (error.response?.data?.message === "Authentication failed") {
        console.log("Authentication failed");
      }
    }
    return Promise.reject(error);
  }
);

export default apiWithAuth;
