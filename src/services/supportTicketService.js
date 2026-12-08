
import api from "./api";

/*
|--------------------------------------------------------------------------
| Support Tickets API
|--------------------------------------------------------------------------
| Uses the existing Axios instance from api.js.
| Authentication: existing auth:api interceptor.
|--------------------------------------------------------------------------
*/

const BASE_URL = "/admin/support/tickets";

/**
 * Extract a collection from Laravel pagination or a regular JSON response.
 */
const extractCollection = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.data?.data)) {
    return response.data.data.data;
  }

  return [];
};

/**
 * Load every page from a Laravel paginator.
 * This keeps the existing frontend search and pagination behavior.
 */
const fetchAllPages = async (url, params = {}) => {
  const firstResponse = await api.get(url, {
    params: { ...params, page: 1 },
  });

  const firstData = firstResponse.data;
  const firstItems = extractCollection(firstData);

  const lastPage =
    Number(
      firstData?.last_page ??
      firstData?.data?.last_page ??
      1
    ) || 1;

  if (lastPage <= 1) return firstItems;

  const requests = [];

  for (let page = 2; page <= lastPage; page += 1) {
    requests.push(
      api.get(url, {
        params: { ...params, page },
      })
    );
  }

  const responses = await Promise.all(requests);

  return [
    ...firstItems,
    ...responses.flatMap((response) =>
      extractCollection(response.data)
    ),
  ];
};

/*
|--------------------------------------------------------------------------
| Tickets
|--------------------------------------------------------------------------
*/

export const getSupportTickets = () =>
  fetchAllPages(BASE_URL);

export const getSupportTicket = async (reference) => {
  const response = await api.get(
    `${BASE_URL}/${encodeURIComponent(reference)}`
  );

  return response.data?.data ?? response.data;
};

export const createSupportTicket = async (payload) => {
  const response = await api.post(BASE_URL, payload);
  return response.data?.data ?? response.data;
};

export const updateSupportTicket = async (reference, payload) => {
  const response = await api.put(
    `${BASE_URL}/${encodeURIComponent(reference)}`,
    payload
  );

  return response.data?.data ?? response.data;
};

export const deleteSupportTicket = async (reference) => {
  const response = await api.delete(
    `${BASE_URL}/${encodeURIComponent(reference)}`
  );

  return response.data;
};

/*
|--------------------------------------------------------------------------
| Statistics
|--------------------------------------------------------------------------
*/

export const getSupportTicketStatistics = async () => {
  const response = await api.get(`${BASE_URL}/statistics`);
  return response.data?.data ?? response.data;
};

/*
|--------------------------------------------------------------------------
| Support Agents
|--------------------------------------------------------------------------
*/

export const getSupportAgents = async () => {
  const response = await api.get(`${BASE_URL}/agents`);
  return extractCollection(response.data);
};

/*
|--------------------------------------------------------------------------
| Customers
|--------------------------------------------------------------------------
| Used by the Create Ticket modal.
| The backend expects user_id, not free-text customer information.
|--------------------------------------------------------------------------
*/

export const getSupportCustomers = () =>
  fetchAllPages("/admin/customers");
