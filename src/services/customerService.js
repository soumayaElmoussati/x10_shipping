
import api from "./api";

const customerService = {
  /**
   * Retrieve customers from Laravel.
   *
   * GET /api/v1/admin/customers
   */
  async getCustomers({
    page = 1,
    search = "",
    status = "All",
  } = {}) {
    const params = {
      page,
    };

    if (search.trim()) {
      params.search = search.trim();
    }

    if (status !== "All") {
      // Laravel accepts: active / inactive
      params.status = status.toLowerCase();
    }

    const response = await api.get("/admin/customers", { params });

    if (!response.data?.success) {
      throw new Error(
        response.data?.message || "Unable to retrieve customers."
      );
    }

    const result = response.data.data;

    return {
      customers: (result.customers || []).map((customer) => ({
        id: customer.id,
        customerCode: `X10-CUS-${String(customer.id).padStart(4, "0")}`,
        firstName: customer.firstname || "",
        lastName: customer.lastname || "",
        email: customer.email || "",
        phone: customer.phone || "",
        city: customer.city || "",
        address: customer.address || "",
        country: customer.country || "—",
        status: customer.is_active ? "Active" : "Inactive",
        joined: customer.created_at
          ? customer.created_at.slice(0, 10)
          : "",
        shipments: null,
        spent: null,
        lastActivity: null,
        notes: "",
        avatar: `${customer.firstname?.[0] || ""}${customer.lastname?.[0] || ""}`.toUpperCase(),
        shipmentsHistory: [],
      })),

      pagination: {
        currentPage: result.pagination?.current_page || 1,
        perPage: result.pagination?.per_page || 10,
        total: result.pagination?.total || 0,
        lastPage: result.pagination?.last_page || 1,
        from: result.pagination?.from || 0,
        to: result.pagination?.to || 0,
        hasMorePages: result.pagination?.has_more_pages || false,
      },
    };
  },
};

export default customerService;
