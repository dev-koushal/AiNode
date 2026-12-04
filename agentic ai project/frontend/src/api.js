
import axios from "axios";

const api = axios.create({
  // An empty base URL keeps production requests on the current origin so the
  // existing HTTPS reverse proxy can route /api to the private API container.
  baseURL: import.meta.env.VITE_SERVER_URL || "",
  withCredentials: true,
});

export default api;
