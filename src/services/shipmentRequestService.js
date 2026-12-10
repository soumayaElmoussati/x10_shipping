import api from "./api";

/*
|--------------------------------------------------------------------------
| Shipment Requests API (admin)
|--------------------------------------------------------------------------
| Uses the shared Axios instance (Bearer token interceptor).
|--------------------------------------------------------------------------
*/

const BASE_URL = "/admin/shipment-requests";

const STATUS_LABELS = {
  new_request: "New Request",
  assigned: "Assigned",
};

// Carriers and filters use the short "UAE" name.
const shortCountry = (country) =>
  country === "United Arab Emirates" ? "UAE" : country;

const capitalize = (value = "") =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : "";

const formatNumber = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  return Number.isInteger(number) ? String(number) : String(number);
};

const formatPhone = (phone, code) => {
  const value = String(phone || "").trim();
  if (!value) return "—";
  if (value.startsWith("+")) return value;
  return `${code || ""} ${value}`.trim();
};

/**
 * Converts an API record to the shape used by the Shipment Requests page.
 */
export const mapShipmentRequest = (item) => {
  const dimensions = [item.length, item.width, item.height]
    .map(formatNumber)
    .filter(Boolean);

  return {
    id: item.reference,
    reference: item.reference,
    customer: item.customer?.name || "—",
    email: item.customer?.email || "—",
    phone: item.customer?.phone || "—",

    origin: item.origin_city,
    originCountry: shortCountry(item.origin_country),
    pickupAddress: item.pickup_address,
    destination: item.destination_city,
    destinationCountry: shortCountry(item.destination_country),
    deliveryAddress: item.delivery_address,

    type: item.package_type,
    weight: `${formatNumber(item.weight)} kg`,
    dimensions:
      dimensions.length === 3 ? `${dimensions.join(" × ")} cm` : "—",

    service: capitalize(item.delivery_type),
    pickupDate: item.preferred_pickup_date,
    paymentResponsibility: capitalize(item.payment_responsibility),
    date: item.created_at ? item.created_at.slice(0, 10) : "—",
    status: STATUS_LABELS[item.status] || item.status,

    carrier: item.carrier?.name || null,
    trackingNumber: item.tracking_number || null,
    assignedAt: item.assigned_at ? item.assigned_at.slice(0, 10) : null,

    description: item.notes || "No additional instructions.",
    recipient: item.recipient_name,
    recipientPhone: formatPhone(
      item.recipient_phone,
      item.recipient_phone_country_code
    ),
  };
};

/**
 * Loads every page so the page keeps its existing search,
 * filters and pagination behavior.
 */
export const getShipmentRequests = async () => {
  const perPage = 100;

  const first = await api.get(BASE_URL, {
    params: { page: 1, per_page: perPage },
  });

  let items = first.data?.data || [];
  const lastPage = Number(first.data?.meta?.last_page || 1);

  if (lastPage > 1) {
    const pages = await Promise.all(
      Array.from({ length: lastPage - 1 }, (_, i) =>
        api.get(BASE_URL, {
          params: { page: i + 2, per_page: perPage },
        })
      )
    );

    items = [...items, ...pages.flatMap((r) => r.data?.data || [])];
  }

  return items.map(mapShipmentRequest);
};

export const getShipmentRequestStats = async () => {
  const response = await api.get(`${BASE_URL}/stats`);
  return response.data?.data || {};
};

export const assignCarrierToRequest = async (reference, carrierId) => {
  const response = await api.post(`${BASE_URL}/${reference}/assign`, {
    carrier_id: carrierId,
  });

  return mapShipmentRequest(response.data.data);
};

/**
 * Carriers available for assignment (active only).
 */
export const getAssignableCarriers = async () => {
  const response = await api.get("/admin/carriers", {
    params: { status: "active", per_page: 100 },
  });

  const carriers = response.data?.data?.carriers || [];

  return carriers.map((carrier) => ({
    id: carrier.id,
    name: carrier.name,
    description: carrier.description || carrier.headquarters || "Delivery partner",
    services: carrier.services || [],
    coverage: carrier.countries || [],
    logo: (carrier.code || carrier.name || "??").slice(0, 2).toUpperCase(),
    type: carrier.type,
    active: carrier.active,
  }));
};