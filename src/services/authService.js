
import api from "./api";

const authService = {
  async adminLogin(credentials) {
    const response = await api.post("/admin/login", credentials);

    // Laravel response structure:
    // { success, message, data: { user, access_token, token_type, expires_in } }

    const result = response.data;

    if (!result.success || !result.data?.access_token) {
      throw new Error(
        result.message || "Authentication failed."
      );
    }

    const { user, access_token, token_type, expires_in } = result.data;

    // Store authentication data
    localStorage.setItem("x10_admin_token", access_token);
    localStorage.setItem("x10_admin", "true");

    if (user) {
      localStorage.setItem("x10_admin_user", JSON.stringify(user));
    }

    localStorage.setItem(
      "x10_admin_token_type",
      token_type || "Bearer"
    );

    localStorage.setItem(
      "x10_admin_expires_in",
      String(expires_in || 3600)
    );

    return {
      success: result.success,
      message: result.message,
      user,
      access_token,
      token_type,
      expires_in,
    };
  },

  async getProfile() {
    const response = await api.get("/auth/me");

    return response.data;
  },

  async logout() {
    try {
      if (this.isAuthenticated()) {
        await api.post("/auth/logout");
      }
    } finally {
      this.clearSession();
    }
  },

  clearSession() {
    localStorage.removeItem("x10_admin_token");
    localStorage.removeItem("x10_admin_user");
    localStorage.removeItem("x10_admin");
    localStorage.removeItem("x10_admin_token_type");
    localStorage.removeItem("x10_admin_expires_in");
  },

  getStoredUser() {
    const user = localStorage.getItem("x10_admin_user");

    try {
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },

  getToken() {
    return localStorage.getItem("x10_admin_token");
  },

  isAuthenticated() {
    return Boolean(this.getToken());
  },

  hasRole(role) {
    const user = this.getStoredUser();
    return user?.roles?.includes(role) || false;
  },

  hasPermission(permission) {
    const user = this.getStoredUser();

    return user?.permissions?.includes(permission) || false;
  },

  hasAnyPermission(permissions = []) {
    const user = this.getStoredUser();

    if (!user?.permissions) return false;

    return permissions.some((permission) =>
      user.permissions.includes(permission)
    );
  },
};

export default authService;
