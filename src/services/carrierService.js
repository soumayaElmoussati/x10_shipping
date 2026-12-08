
import api from "./api";

const carrierService = {
  // Get all carriers with search, filters and pagination
  getCarriers: async (params = {}) => {
    const response = await api.get("/admin/carriers", {
      params,
    });

    return response.data;
  },

  // Get carriers statistics
  getCarrierStats: async () => {
    const response = await api.get("/admin/carriers/stats");

    return response.data;
  },

  // Get a single carrier
  getCarrier: async (id) => {
    const response = await api.get(`/admin/carriers/${id}`);

    return response.data;
  },

  // Create a new carrier
  createCarrier: async (data) => {
    const response = await api.post("/admin/carriers", data);

    return response.data;
  },

  // Update an existing carrier
  updateCarrier: async (id, data) => {
    const response = await api.put(`/admin/carriers/${id}`, data);

    return response.data;
  },

  // Activate / Deactivate carrier
  updateCarrierStatus: async (id, active) => {
    const response = await api.patch(
      `/admin/carriers/${id}/status`,
      { active }
    );

    return response.data;
  },

  // Delete carrier
  deleteCarrier: async (id) => {
    const response = await api.delete(`/admin/carriers/${id}`);

    return response.data;
  },
};

export default carrierService;
