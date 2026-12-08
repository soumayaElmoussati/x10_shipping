
import { useCallback, useEffect, useState } from "react";
import carrierService from "../services/carrierService";

export function useCarriers() {
  const [carriers, setCarriers] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    connected: 0,
    issues: 0,
  });

  const [pagination, setPagination] = useState({
    current_page: 1,
    per_page: 10,
    total: 0,
    last_page: 1,
    from: null,
    to: null,
    has_more_pages: false,
  });

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    type: "",
    country: "",
    page: 1,
    per_page: 10,
  });

  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchCarriers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await carrierService.getAll(filters);

      setCarriers(response.data?.carriers || []);

      if (response.data?.pagination) {
        setPagination(response.data.pagination);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load carriers. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);

    try {
      const response = await carrierService.getStats();
      const data = response.data || {};

      setStats({
        total: Number(data.total ?? 0),
        active: Number(data.active ?? 0),
        connected: Number(data.connected ?? 0),
        issues: Number(data.issues ?? 0),
      });
    } catch (err) {
      console.error("Carrier statistics error:", err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([fetchCarriers(), fetchStats()]);
  }, [fetchCarriers, fetchStats]);

  useEffect(() => {
    fetchCarriers();
  }, [fetchCarriers]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const updateFilters = (newFilters) => {
    setFilters((previous) => ({
      ...previous,
      ...newFilters,
      page: newFilters.page ?? 1,
    }));
  };

  const goToPage = (page) => {
    setFilters((previous) => ({
      ...previous,
      page,
    }));
  };

  const createCarrier = async (payload) => {
    const response = await carrierService.create(payload);
    await refresh();
    return response;
  };

  const updateCarrier = async (id, payload) => {
    const response = await carrierService.update(id, payload);
    await refresh();
    return response;
  };

  const toggleCarrier = async (id, active) => {
    const response = await carrierService.updateStatus(id, active);
    await refresh();
    return response;
  };

  const deleteCarrier = async (id) => {
    const response = await carrierService.delete(id);
    await refresh();
    return response;
  };

  return {
    carriers,
    stats,
    pagination,
    filters,
    loading,
    statsLoading,
    error,
    updateFilters,
    goToPage,
    refresh,
    createCarrier,
    updateCarrier,
    toggleCarrier,
    deleteCarrier,
  };
}
