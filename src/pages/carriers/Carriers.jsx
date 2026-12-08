
import { useEffect, useMemo, useState } from "react";
import carrierService from "../../services/carrierService";
import {
  Search,
  Filter,
  RefreshCw,
  Plus,
  Truck,
  Globe2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Eye,
  Edit3,
  Trash2,
  MoreHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
  Settings,
  Activity,
  MapPin,
  Package,
  Calendar,
  ArrowRight,
  ShieldCheck,
  Zap,
  History,
  Save,
  Power,
  KeyRound,
  Server,
  Copy,
  ExternalLink,
  FileText,
  Check,
  Wifi,
  WifiOff,
  Building2,
  Layers,
  Code2,
} from "lucide-react";
import "./Carriers.css";

import { createPortal } from "react-dom";

const countries = [
  "UAE",
  "Saudi Arabia",
  "Qatar",
  "Kuwait",
  "Bahrain",
  "Oman",
];

const serviceOptions = [
  "Express",
  "Standard",
  "Same Day",
  "International",
  "Economy",
];

const emptyCarrier = {
  name: "",
  code: "",
  description: "",
  website: "",
  email: "",
  phone: "",
  headquarters: "",
  type: "Regional",
  countries: ["UAE"],
  services: ["Express"],
  pickup: true,
  packaging: false,
  tracking: true,
  returns: false,
  active: true,
  apiStatus: "Not Configured",
  apiEnvironment: "Sandbox",
  apiEndpoint: "",
  apiVersion: "v1",
};

/* =========================================
   HELPERS
========================================= */

function CarrierBadge({ status }) {
  const config = {
    Connected: ["connected", "Connected"],
    Disconnected: ["disconnected", "Disconnected"],
    "Not Configured": ["not-configured", "Not Configured"],
    Error: ["error", "Connection Error"],
  };

  const [className, label] = config[status] || config["Not Configured"];

  return (
    <span className={`carrier-api-badge ${className}`}>
      <span className="carrier-status-dot" />
      {label}
    </span>
  );
}

function CarrierLogo({ carrier, large = false }) {
  return (
    <div
      className={`carrier-logo ${carrier.color || "default"} ${
        large ? "large" : ""
      }`}
    >
      {carrier.logo || carrier.name?.slice(0, 2).toUpperCase()}
    </div>
  );
}

function ModalHeader({ eyebrow, title, description, onClose }) {
  return (
    <div className="carrier-modal-header">
      <div>
        <span className="carrier-modal-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <button
        className="carrier-modal-close"
        onClick={onClose}
        type="button"
      >
        <X size={18} />
      </button>
    </div>
  );
}

function normalizeCarrier(carrier = {}) {
  const apiConfig = carrier.api_config || carrier.apiConfig || {};
  const id = carrier.id ?? "";
  const name = carrier.name || "Unnamed carrier";
  const apiStatus = carrier.apiStatus || carrier.api_status || apiConfig.connection_status || "Not Configured";

  return {
    ...carrier,
    id,
    code: carrier.code || "",
    name,
    description: carrier.description || "",
    website: carrier.website || "",
    email: carrier.email || "",
    phone: carrier.phone || "",
    headquarters: carrier.headquarters || "",
    logo: carrier.logo || name.slice(0, 2).toUpperCase(),
    color: carrier.color || "default",
    type: carrier.type || "Regional",
    countries: Array.isArray(carrier.countries) ? carrier.countries : [],
    services: Array.isArray(carrier.services) ? carrier.services : [],
    pickup: Boolean(carrier.pickup),
    packaging: Boolean(carrier.packaging),
    tracking: Boolean(carrier.tracking),
    returns: Boolean(carrier.returns),
    active: Boolean(carrier.active),
    apiStatus,
    apiEnvironment: carrier.apiEnvironment || carrier.api_environment || apiConfig.environment || "Sandbox",
    apiEndpoint: carrier.apiEndpoint || carrier.api_endpoint || apiConfig.endpoint || "",
    apiVersion: carrier.apiVersion || carrier.api_version || apiConfig.version || "v1",
    totalShipments: carrier.totalShipments ?? carrier.total_shipments ?? null,
    delivered: carrier.delivered ?? null,
    rating: carrier.rating ?? null,
    deliveryTime: carrier.deliveryTime || carrier.delivery_time || null,
    createdAt: carrier.createdAt || carrier.created_at || null,
    lastSync: carrier.lastSync || carrier.last_sync || apiConfig.last_sync_at || null,
    currency: carrier.currency || "AED",
  };
}

function getApiError(error, fallback) {
  return error?.response?.data?.message ||
    error?.response?.data?.errors && Object.values(error.response.data.errors).flat().join(" ") ||
    error?.message || fallback;
}

/* =========================================
   MAIN COMPONENT
========================================= */

export default function Carriers() {
  const [carriers, setCarriers] = useState([]);
  const [logs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pageError, setPageError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [pagination, setPagination] = useState({
    current_page: 1, per_page: 5, total: 0, last_page: 1, from: 0, to: 0,
  });
  const [statsData, setStatsData] = useState({ total: 0, active: 0, connected: 0, issues: 0 });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [typeFilter, setTypeFilter] = useState("All Types");
  const [countryFilter, setCountryFilter] = useState("All Countries");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [showForm, setShowForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showApi, setShowApi] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const [selectedCarrier, setSelectedCarrier] = useState(null);
  const [editingCarrier, setEditingCarrier] = useState(null);
  const [menuId, setMenuId] = useState(null);

  const [formData, setFormData] = useState(emptyCarrier);
  const [formError, setFormError] = useState("");
  const [apiMessage, setApiMessage] = useState("");

  const [apiData, setApiData] = useState({
    endpoint: "", version: "v1", environment: "Sandbox", authType: "Bearer Token",
    apiKey: "", apiSecret: "", timeout: "30000", webhookUrl: "",
  });

  const [showApiKey, setShowApiKey] = useState(false);
  const [showApiSecret, setShowApiSecret] = useState(false);

  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  

  /* API DATA */
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setPageError("");
      try {
        const params = {
          page: currentPage,
          per_page: pageSize,
          search: search.trim() || undefined,
          status: ["Active", "Inactive"].includes(statusFilter)
            ? statusFilter.toLowerCase() : undefined,
          type: typeFilter !== "All Types" ? typeFilter : undefined,
          country: countryFilter !== "All Countries" ? countryFilter : undefined,
        };
        const [listResult, statsResult] = await Promise.all([
          carrierService.getCarriers(params),
          carrierService.getCarrierStats(),
        ]);
        if (cancelled) return;

        const listRoot = listResult?.data || listResult;
        const listPayload = listRoot?.data && !Array.isArray(listRoot.data)
          ? listRoot.data
          : listRoot;
        const rows = Array.isArray(listPayload?.carriers)
          ? listPayload.carriers
          : Array.isArray(listPayload?.data) ? listPayload.data : [];
        setCarriers(rows.map(normalizeCarrier));

        const page = listPayload?.pagination || {};
        setPagination({
          current_page: Number(page.current_page || currentPage),
          per_page: Number(page.per_page || pageSize),
          total: Number(page.total ?? rows.length),
          last_page: Number(page.last_page || 1),
          from: Number(page.from || (rows.length ? 1 : 0)),
          to: Number(page.to || rows.length),
        });

        const statsRoot = statsResult?.data || statsResult || {};
        const stats = statsRoot?.data || statsRoot;
        setStatsData({
          total: Number(stats.total ?? stats.total_carriers ?? 0),
          active: Number(stats.active ?? stats.active_carriers ?? 0),
          connected: Number(stats.connected ?? stats.api_connected ?? 0),
          issues: Number(stats.issues ?? stats.integration_issues ?? 0),
        });
      } catch (error) {
        if (!cancelled) setPageError(getApiError(error, "Unable to load carriers from the server."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [search, statusFilter, typeFilter, countryFilter, currentPage, pageSize, refreshKey]);

  /* FILTERING */
  const filteredCarriers = useMemo(() => {
    if (statusFilter === "Connected") {
      return carriers.filter((carrier) => carrier.apiStatus === "Connected");
    }
    if (statusFilter === "Not Connected") {
      return carriers.filter((carrier) => carrier.apiStatus !== "Connected");
    }
    return carriers;
  }, [carriers, statusFilter]);

  const totalPages = Math.max(1, pagination.last_page || 1);
  const paginatedCarriers = filteredCarriers;

  /* STATISTICS */
  const stats = [
    { label: "Total Carriers", value: statsData.total, icon: Truck, color: "orange", description: "Registered delivery partners" },
    { label: "Active Carriers", value: statsData.active, icon: CheckCircle2, color: "green", description: "Available for assignments" },
    { label: "API Connected", value: statsData.connected, icon: Zap, color: "blue", description: "Configured integrations" },
    { label: "Integration Issues", value: statsData.issues, icon: AlertCircle, color: "purple", description: "Require technical attention" },
  ];

  /* FORM */

  const openAddForm = () => {
    setEditingCarrier(null);
    setFormData({ ...emptyCarrier, countries: ["UAE"], services: ["Express"] });
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (carrier) => {
    setEditingCarrier(carrier);
    setFormData({
      ...carrier,
      countries: [...carrier.countries],
      services: [...carrier.services],
    });
    setFormError("");
    setShowForm(true);
    setMenuId(null);
    setShowDetails(false);
  };

  const updateForm = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleArrayValue = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((item) => item !== value)
        : [...prev[field], value],
    }));
  };

  const saveCarrier = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.name.trim() || !formData.code.trim() || !formData.email.trim()) {
      setFormError("Please complete all required fields.");
      return;
    }
    if (!formData.countries.length || !formData.services.length) {
      setFormError("Select at least one country and one service.");
      return;
    }

    const payload = {
      name: formData.name.trim(),
      code: formData.code.trim().toUpperCase(),
      description: formData.description,
      website: formData.website,
      email: formData.email,
      phone: formData.phone,
      headquarters: formData.headquarters,
      type: formData.type,
      currency: formData.currency || "AED",
      active: Boolean(formData.active),
      countries: formData.countries,
      services: formData.services,
      pickup: Boolean(formData.pickup),
      packaging: Boolean(formData.packaging),
      tracking: Boolean(formData.tracking),
      returns: Boolean(formData.returns),
    };

    setSaving(true);
    try {
      if (editingCarrier) {
        await carrierService.updateCarrier(editingCarrier.id, payload);
      } else {
        await carrierService.createCarrier(payload);
        setCurrentPage(1);
      }
      setShowForm(false);
      setEditingCarrier(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setFormError(getApiError(error, "Unable to save this carrier."));
    } finally {
      setSaving(false);
    }
  };

  /* DETAILS */

  const openDetails = async (carrier) => {
    setSelectedCarrier(carrier);
    setShowDetails(true);
    setMenuId(null);
    try {
      const result = await carrierService.getCarrier(carrier.id);
      const resultRoot = result?.data || result;
      const payload = resultRoot?.data || resultRoot;
      const details = payload?.carrier || payload;
      if (details && details.id) setSelectedCarrier(normalizeCarrier(details));
    } catch (error) {
      setPageError(getApiError(error, "Unable to load carrier details."));
    }
  };

  /* API CONFIGURATION */

  const openApiConfig = (carrier) => {
    setSelectedCarrier(carrier);

    setApiData({
      endpoint: carrier.apiEndpoint || "",
      version: carrier.apiVersion || "v1",
      environment: carrier.apiEnvironment || "Sandbox",
      authType: "Bearer Token",
      apiKey: "",
      apiSecret: "",
      timeout: "30000",
      webhookUrl: "",
    });

    setApiMessage("");
    setShowApi(true);
    setMenuId(null);
    setShowDetails(false);
  };

  const saveApiConfig = async (e) => {
    e.preventDefault();
    setApiMessage("API configuration persistence is not exposed by the current carrier endpoints. Add a dedicated API-config endpoint before saving credentials.");
  };

  /* CONNECTION TEST */
  const testConnection = () => {
    setApiMessage("A real connection-test endpoint is not available in the current backend routes. No simulated success has been recorded.");
  };

  /* STATUS */

  const toggleActive = async (carrier) => {
    setMenuId(null);
    try {
      await carrierService.updateCarrierStatus(carrier.id, !carrier.active);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setPageError(getApiError(error, "Unable to update carrier status."));
    }
  };

  /* DELETE */

  const openDelete = (carrier) => {
    setSelectedCarrier(carrier);
    setShowDelete(true);
    setMenuId(null);
  };

  const deleteCarrier = async () => {
    if (!selectedCarrier) return;
    setDeleting(true);
    try {
      await carrierService.deleteCarrier(selectedCarrier.id);
      setShowDelete(false);
      setSelectedCarrier(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setPageError(getApiError(error, "Unable to delete carrier."));
    } finally {
      setDeleting(false);
    }
  };

  /* FILTER RESET */

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All Statuses");
    setTypeFilter("All Types");
    setCountryFilter("All Countries");
    setCurrentPage(1);
  };

  const refreshPage = () => {
    resetFilters();
    setMenuId(null);
    setRefreshKey((value) => value + 1);
  };

  const closeModals = () => {
    setShowForm(false);
    setShowDetails(false);
    setShowApi(false);
    setShowLogs(false);
    setShowDelete(false);
  };


const handleMenuClick = (carrier, event) => {
  if (menuId === carrier.id) {
    setMenuId(null);
    setSelectedCarrier(null);
    return;
  }

  const rect = event.currentTarget.getBoundingClientRect();

  const menuWidth = 210;
  const menuHeight = 250;
  const spaceBelow = window.innerHeight - rect.bottom;
  const spaceAbove = rect.top;

  let top;

  if (spaceBelow >= menuHeight + 10) {
    top = rect.bottom + 6;
  } else if (spaceAbove >= menuHeight + 10) {
    top = rect.top - menuHeight - 6;
  } else {
    top = Math.max(
      8,
      Math.min(
        rect.bottom + 6,
        window.innerHeight - menuHeight - 8
      )
    );
  }

  const left = Math.max(
    8,
    Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)
  );

  setMenuPosition({ top, left });
  setSelectedCarrier(carrier);
  setMenuId(carrier.id);
};

  /* =========================================
     RENDER
  ========================================= */

  return (
    <div className="carriers-page">

      {/* PAGE HEADER */}

      <div className="carriers-page-heading">
        <div>
          <div className="carriers-breadcrumb">
            Management <ArrowRight size={12} />
            <strong>Carriers</strong>
          </div>

          <h1>Carrier Management</h1>

          <p>
            Manage delivery partners, service coverage and API
            integration configurations.
          </p>
        </div>

        <div className="carriers-heading-actions">
          <button className="carriers-btn-secondary" onClick={refreshPage}>
            <RefreshCw size={15} />
            Refresh
          </button>

          <button
            className="carriers-btn-secondary"
            onClick={() => setShowLogs(true)}
          >
            <History size={15} />
            Integration Logs
          </button>

          <button className="carriers-btn-primary" onClick={openAddForm}>
            <Plus size={16} />
            Add Carrier
          </button>
        </div>
      </div>

      {/* STATS */}

      <div className="carriers-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="carriers-stat-card" key={stat.label}>
              <div className="carriers-stat-top">
                <div className={`carriers-stat-icon ${stat.color}`}>
                  <Icon size={20} />
                </div>
                <span className="carriers-stat-period">
                  Workspace overview
                </span>
              </div>

              <span className="carriers-stat-label">{stat.label}</span>
              <strong className="carriers-stat-number">
                {stat.value}
              </strong>
              <span className="carriers-stat-caption">
                {stat.description}
              </span>
            </div>
          );
        })}
      </div>

      {/* CARRIER TABLE */}

      <div className="carriers-table-card">
        {pageError && (
          <div className="carrier-form-error" role="alert">
            <AlertCircle size={15} /> {pageError}
            <button type="button" onClick={() => setPageError("")}> <X size={13} /> </button>
          </div>
        )}
        <div className="carriers-table-header">
          <div>
            <h3>Delivery Partners</h3>
            <p>
              Manage your shipping partners and their operational
              availability.
            </p>
          </div>

          <span className="carriers-total-pill">
            {pagination.total} Carriers
          </span>
        </div>

        {/* TOOLBAR */}

        <div className="carriers-toolbar">
          <div className="carriers-search">
            <Search size={16} />

            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search carrier, code or email..."
            />

            {search && (
              <button onClick={() => setSearch("")}>
                <X size={14} />
              </button>
            )}
          </div>

          <div className="carriers-filter-group">
            <div className="carriers-filter-select">
              <Filter size={14} />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option>All Statuses</option>
                <option>Active</option>
                <option>Inactive</option>
                <option>Connected</option>
                <option>Not Connected</option>
              </select>
            </div>

            <div className="carriers-filter-select">
              <Truck size={14} />
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option>All Types</option>
                <option>Regional</option>
                <option>International</option>
              </select>
            </div>

            <div className="carriers-filter-select">
              <Globe2 size={14} />
              <select
                value={countryFilter}
                onChange={(e) => {
                  setCountryFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option>All Countries</option>
                {countries.map((country) => (
                  <option key={country}>{country}</option>
                ))}
              </select>
            </div>

            <button
              className="carriers-reset-btn"
              onClick={resetFilters}
              title="Reset filters"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* TABLE */}

        <div className="carriers-table-responsive">
          <table className="carriers-table">
            <thead>
              <tr>
                <th>DELIVERY PARTNER</th>
                <th>TYPE</th>
                <th>COUNTRIES COVERED</th>
                <th>SERVICES</th>
                <th>SHIPMENTS</th>
                <th>API STATUS</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {!loading && paginatedCarriers.map((carrier) => (
                <tr key={carrier.id}>
                  <td>
                    <div className="carrier-identity">
                      <CarrierLogo carrier={carrier} />

                      <div className="carrier-identity-info">
                        <strong>{carrier.name}</strong>
                        <span>{carrier.code} · {carrier.id}</span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span className={`carrier-type ${carrier.type.toLowerCase()}`}>
                      {carrier.type}
                    </span>
                  </td>

                  <td>
                    <div className="carrier-countries">
                      {carrier.countries.slice(0, 3).map((country) => (
                        <span key={country}>{country}</span>
                      ))}

                      {carrier.countries.length > 3 && (
                        <span className="carrier-more-countries">
                          +{carrier.countries.length - 3}
                        </span>
                      )}
                    </div>
                  </td>

                  <td>
                    <div className="carrier-services">
                      {carrier.services.slice(0, 2).map((service) => (
                        <span key={service}>{service}</span>
                      ))}

                      {carrier.services.length > 2 && (
                        <small>+{carrier.services.length - 2}</small>
                      )}
                    </div>
                  </td>

                  <td>
                    <div className="carrier-shipment-count">
                      <strong>{carrier.totalShipments == null ? "—" : Number(carrier.totalShipments).toLocaleString()}</strong>
                      <span>
                        {carrier.delivered == null ? "Delivery data unavailable" : `${Number(carrier.delivered).toLocaleString()} delivered`}
                      </span>
                    </div>
                  </td>

                  <td>
                    <CarrierBadge status={carrier.apiStatus} />
                  </td>

                  <td>
                    <span
                      className={`carrier-active-status ${
                        carrier.active ? "active" : "inactive"
                      }`}
                    >
                      <span className="carrier-status-dot" />
                      {carrier.active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
  <div className="carriers-actions">
    <button
      className="carriers-action-icon"
      title="View details"
      onClick={() => openDetails(carrier)}
    >
      <Eye size={15} />
    </button>

    <button
      className="carriers-action-icon"
      title="More actions"
      onClick={(e) => handleMenuClick(carrier, e)}
    >
      <MoreHorizontal size={17} />
    </button>
  </div>
</td>
                </tr>
              ))}
            </tbody>
          </table>

          {menuId !== null && selectedCarrier &&
  createPortal(
    <>
      <div
        className="carriers-menu-backdrop"
        onClick={() => {
          setMenuId(null);
          setSelectedCarrier(null);
        }}
      />

      <div
        className="carriers-action-menu carriers-action-menu-portal"
        style={{
          top: menuPosition.top,
          left: menuPosition.left,
        }}
      >
        <button onClick={() => { setMenuId(null); openDetails(selectedCarrier); }}>
          <Eye size={14} /> View details
        </button>

        <button onClick={() => { setMenuId(null); openEditForm(selectedCarrier); }}>
          <Edit3 size={14} /> Edit carrier
        </button>

        <button onClick={() => { setMenuId(null); openApiConfig(selectedCarrier); }}>
          <Settings size={14} /> API configuration
        </button>

        <button onClick={() => { setMenuId(null); toggleActive(selectedCarrier); }}>
          <Power size={14} />
          {selectedCarrier.active ? "Deactivate" : "Activate"}
        </button>

        <div className="carrier-menu-divider" />

        <button
          className="danger"
          onClick={() => { setMenuId(null); openDelete(selectedCarrier); }}
        >
          <Trash2 size={14} /> Delete carrier
        </button>
      </div>
    </>,
    document.body
  )}

          {loading && (
            <div className="carriers-empty">
              <RefreshCw size={30} />
              <strong>Loading carriers...</strong>
              <p>Fetching delivery partners from the server.</p>
            </div>
          )}

          {!loading && paginatedCarriers.length === 0 && (
            <div className="carriers-empty">
              <Truck size={35} />
              <strong>No carriers found</strong>
              <p>Try changing your search or filters.</p>
              <button onClick={resetFilters}>Clear filters</button>
            </div>
          )}
        </div>

        {/* PAGINATION */}

        <div className="carriers-pagination">
          <span>
            Showing{" "}
            <strong>{pagination.from || 0}</strong>{" "}
            to{" "}
            <strong>{pagination.to || 0}</strong>{" "}
            of <strong>{pagination.total}</strong> carriers
          </span>

          <div className="carriers-pagination-controls">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value={5}>5 / page</option>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
            </select>

            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
            >
              <ChevronLeft size={15} />
            </button>

            <span>{currentPage} / {totalPages}</span>

            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}

      {showForm && (
        <div className="carrier-overlay" onClick={() => setShowForm(false)}>
          <div
            className="carrier-modal carrier-form-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalHeader
              eyebrow="CARRIER MANAGEMENT"
              title={editingCarrier ? "Edit Carrier" : "Add New Carrier"}
              description="Configure your delivery partner information and capabilities."
              onClose={() => setShowForm(false)}
            />

            <form onSubmit={saveCarrier}>
              <div className="carrier-form-body">
                <div className="carrier-form-section">
                  <h3><Building2 size={16} /> General Information</h3>

                  <div className="carrier-form-grid">
                    <label className="carrier-field">
                      Carrier Name *
                      <input
                        value={formData.name}
                        onChange={(e) => updateForm("name", e.target.value)}
                        placeholder="e.g. iMile"
                      />
                    </label>

                    <label className="carrier-field">
                      Carrier Code *
                      <input
                        value={formData.code}
                        onChange={(e) =>
                          updateForm("code", e.target.value.toUpperCase())
                        }
                        placeholder="e.g. IMILE"
                      />
                    </label>

                    <label className="carrier-field full">
                      Description
                      <textarea
                        rows="3"
                        value={formData.description}
                        onChange={(e) =>
                          updateForm("description", e.target.value)
                        }
                        placeholder="Describe the carrier's services..."
                      />
                    </label>

                    <label className="carrier-field">
                      Website
                      <input
                        value={formData.website}
                        onChange={(e) => updateForm("website", e.target.value)}
                        placeholder="https://..."
                      />
                    </label>

                    <label className="carrier-field">
                      Business Email *
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => updateForm("email", e.target.value)}
                        placeholder="operations@carrier.com"
                      />
                    </label>

                    <label className="carrier-field">
                      Phone Number
                      <input
                        value={formData.phone}
                        onChange={(e) => updateForm("phone", e.target.value)}
                        placeholder="+971..."
                      />
                    </label>

                    <label className="carrier-field">
                      Headquarters
                      <input
                        value={formData.headquarters}
                        onChange={(e) =>
                          updateForm("headquarters", e.target.value)
                        }
                        placeholder="Dubai, UAE"
                      />
                    </label>

                    <label className="carrier-field full">
                      Carrier Type
                      <select
                        value={formData.type}
                        onChange={(e) => updateForm("type", e.target.value)}
                      >
                        <option>Regional</option>
                        <option>International</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="carrier-form-section">
                  <h3><Globe2 size={16} /> Geographic Coverage</h3>
                  <p>Select the countries where this carrier operates.</p>

                  <div className="carrier-checkbox-grid">
                    {countries.map((country) => (
                      <label className="carrier-checkbox" key={country}>
                        <input
                          type="checkbox"
                          checked={formData.countries.includes(country)}
                          onChange={() =>
                            toggleArrayValue("countries", country)
                          }
                        />
                        <span>{country}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="carrier-form-section">
                  <h3><Layers size={16} /> Supported Services</h3>

                  <div className="carrier-checkbox-grid">
                    {serviceOptions.map((service) => (
                      <label className="carrier-checkbox" key={service}>
                        <input
                          type="checkbox"
                          checked={formData.services.includes(service)}
                          onChange={() =>
                            toggleArrayValue("services", service)
                          }
                        />
                        <span>{service}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="carrier-form-section">
                  <h3><Package size={16} /> Operational Capabilities</h3>

                  <div className="carrier-capabilities-grid">
                    {[
                      ["pickup", "Pickup service"],
                      ["packaging", "Packaging service"],
                      ["tracking", "Shipment tracking"],
                      ["returns", "Returns management"],
                    ].map(([field, label]) => (
                      <label className="carrier-checkbox" key={field}>
                        <input
                          type="checkbox"
                          checked={formData[field]}
                          onChange={(e) =>
                            updateForm(field, e.target.checked)
                          }
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="carrier-form-section">
                  <h3><Power size={16} /> Availability</h3>

                  <label className="carrier-toggle">
                    <input
                      type="checkbox"
                      checked={formData.active}
                      onChange={(e) =>
                        updateForm("active", e.target.checked)
                      }
                    />
                    <span>
                      <strong>Active carrier</strong>
                      <small>
                        This carrier can be considered for shipment assignments.
                      </small>
                    </span>
                  </label>
                </div>

                {formError && (
                  <div className="carrier-form-error">
                    <AlertCircle size={15} />
                    {formError}
                  </div>
                )}
              </div>

              <div className="carrier-modal-footer">
                <button
                  type="button"
                  className="carriers-btn-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="carriers-btn-primary" disabled={saving}>
                  <Save size={15} />
                  {saving ? "Saving..." : editingCarrier ? "Save Changes" : "Create Carrier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAILS MODAL */}

      {showDetails && selectedCarrier && (
        <div className="carrier-overlay" onClick={() => setShowDetails(false)}>
          <div
            className="carrier-modal carrier-details-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalHeader
              eyebrow="CARRIER PROFILE"
              title={selectedCarrier.name}
              description={`${selectedCarrier.code} · ${selectedCarrier.id}`}
              onClose={() => setShowDetails(false)}
            />

            <div className="carrier-details-body">
              <div className="carrier-profile-banner">
                <CarrierLogo carrier={selectedCarrier} large />

                <div className="carrier-profile-info">
                  <h3>{selectedCarrier.name}</h3>
                  <p>{selectedCarrier.description}</p>
                  <div className="carrier-profile-badges">
                    <CarrierBadge status={selectedCarrier.apiStatus} />
                    <span className={`carrier-active-status ${
                      selectedCarrier.active ? "active" : "inactive"
                    }`}>
                      <span className="carrier-status-dot" />
                      {selectedCarrier.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="carrier-details-stats">
                <div>
                  <span>Total Shipments</span>
                  <strong>{selectedCarrier.totalShipments == null ? "—" : Number(selectedCarrier.totalShipments).toLocaleString()}</strong>
                </div>
                <div>
                  <span>Delivered</span>
                  <strong>{selectedCarrier.delivered == null ? "—" : Number(selectedCarrier.delivered).toLocaleString()}</strong>
                </div>
                <div>
                  <span>Rating</span>
                  <strong>{selectedCarrier.rating || "—"} / 5</strong>
                </div>
              </div>

              <div className="carrier-details-grid">
                <div className="carrier-detail-box">
                  <h3><Building2 size={16} /> Company Information</h3>

                  <div className="carrier-detail-line">
                    <span>Website</span>
                    <strong>{selectedCarrier.website || "Not provided"}</strong>
                  </div>

                  <div className="carrier-detail-line">
                    <span>Email</span>
                    <strong>{selectedCarrier.email}</strong>
                  </div>

                  <div className="carrier-detail-line">
                    <span>Phone</span>
                    <strong>{selectedCarrier.phone || "Not provided"}</strong>
                  </div>

                  <div className="carrier-detail-line">
                    <span>Headquarters</span>
                    <strong>{selectedCarrier.headquarters || "Not provided"}</strong>
                  </div>

                  <div className="carrier-detail-line">
                    <span>Type</span>
                    <strong>{selectedCarrier.type}</strong>
                  </div>
                </div>

                <div className="carrier-detail-box">
                  <h3><Globe2 size={16} /> Geographic Coverage</h3>

                  <div className="carrier-detail-tags">
                    {selectedCarrier.countries.map((country) => (
                      <span key={country}>{country}</span>
                    ))}
                  </div>
                </div>

                <div className="carrier-detail-box">
                  <h3><Layers size={16} /> Available Services</h3>

                  <div className="carrier-detail-tags">
                    {selectedCarrier.services.map((service) => (
                      <span key={service}>{service}</span>
                    ))}
                  </div>
                </div>

                <div className="carrier-detail-box">
                  <h3><Package size={16} /> Capabilities</h3>

                  {[
                    ["Pickup", selectedCarrier.pickup],
                    ["Packaging", selectedCarrier.packaging],
                    ["Tracking", selectedCarrier.tracking],
                    ["Returns", selectedCarrier.returns],
                  ].map(([label, enabled]) => (
                    <div className="carrier-capability-line" key={label}>
                      <span>{label}</span>
                      {enabled ? (
                        <span className="capability-enabled">
                          <CheckCircle2 size={14} /> Available
                        </span>
                      ) : (
                        <span className="capability-disabled">
                          <X size={14} /> Unavailable
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="carrier-detail-box full">
                  <h3><Server size={16} /> API Integration Overview</h3>

                  <div className="carrier-detail-line">
                    <span>Connection</span>
                    <CarrierBadge status={selectedCarrier.apiStatus} />
                  </div>

                  <div className="carrier-detail-line">
                    <span>Environment</span>
                    <strong>{selectedCarrier.apiEnvironment}</strong>
                  </div>

                  <div className="carrier-detail-line">
                    <span>API Version</span>
                    <strong>{selectedCarrier.apiVersion}</strong>
                  </div>

                  <div className="carrier-detail-line">
                    <span>Last Synchronization</span>
                    <strong>{selectedCarrier.lastSync || "Never"}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="carrier-modal-footer">
              <button
                className="carriers-btn-secondary"
                onClick={() => openApiConfig(selectedCarrier)}
              >
                <Settings size={15} /> API Configuration
              </button>

              <button
                className="carriers-btn-primary"
                onClick={() => openEditForm(selectedCarrier)}
              >
                <Edit3 size={15} /> Edit Carrier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* API CONFIGURATION MODAL */}

      {showApi && selectedCarrier && (
        <div className="carrier-overlay" onClick={() => setShowApi(false)}>
          <div
            className="carrier-modal carrier-api-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalHeader
              eyebrow="TECHNICAL INTEGRATION"
              title="API Configuration"
              description={`Configure the integration parameters for ${selectedCarrier.name}.`}
              onClose={() => setShowApi(false)}
            />

            <form onSubmit={saveApiConfig}>
              <div className="carrier-api-body">
                <div className="carrier-api-notice">
                  <ShieldCheck size={19} />
                  <div>
                    <strong>Secure integration setup</strong>
                    <p>
                      This is a frontend configuration preview. Real
                      authentication and API requests will be handled by
                      your backend.
                    </p>
                  </div>
                </div>

                <div className="carrier-api-section">
                  <h3><Server size={16} /> Connection Settings</h3>

                  <div className="carrier-form-grid">
                    <label className="carrier-field full">
                      API Base URL *
                      <input
                        value={apiData.endpoint}
                        onChange={(e) =>
                          setApiData({
                            ...apiData,
                            endpoint: e.target.value,
                          })
                        }
                        placeholder="https://api.carrier.com"
                      />
                    </label>

                    <label className="carrier-field">
                      API Version
                      <select
                        value={apiData.version}
                        onChange={(e) =>
                          setApiData({
                            ...apiData,
                            version: e.target.value,
                          })
                        }
                      >
                        <option value="v1">Version 1</option>
                        <option value="v2">Version 2</option>
                        <option value="v3">Version 3</option>
                      </select>
                    </label>

                    <label className="carrier-field">
                      Environment
                      <select
                        value={apiData.environment}
                        onChange={(e) =>
                          setApiData({
                            ...apiData,
                            environment: e.target.value,
                          })
                        }
                      >
                        <option>Sandbox</option>
                        <option>Production</option>
                      </select>
                    </label>

                    <label className="carrier-field">
                      Authentication Type
                      <select
                        value={apiData.authType}
                        onChange={(e) =>
                          setApiData({
                            ...apiData,
                            authType: e.target.value,
                          })
                        }
                      >
                        <option>Bearer Token</option>
                        <option>API Key</option>
                        <option>Basic Authentication</option>
                        <option>OAuth 2.0</option>
                      </select>
                    </label>

                    <label className="carrier-field">
                      Request Timeout (ms)
                      <input
                        type="number"
                        value={apiData.timeout}
                        onChange={(e) =>
                          setApiData({
                            ...apiData,
                            timeout: e.target.value,
                          })
                        }
                      />
                    </label>
                  </div>
                </div>

                <div className="carrier-api-section">
                  <h3><KeyRound size={16} /> Authentication Credentials</h3>

                  <label className="carrier-field">
                    API Key / Client ID
                    <div className="carrier-secret-input">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={apiData.apiKey}
                        onChange={(e) =>
                          setApiData({
                            ...apiData,
                            apiKey: e.target.value,
                          })
                        }
                        placeholder="Enter API key or client ID"
                        autoComplete="off"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                      >
                        {showApiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </label>

                  <label className="carrier-field">
                    API Secret / Client Secret
                    <div className="carrier-secret-input">
                      <input
                        type={showApiSecret ? "text" : "password"}
                        value={apiData.apiSecret}
                        onChange={(e) =>
                          setApiData({
                            ...apiData,
                            apiSecret: e.target.value,
                          })
                        }
                        placeholder="Enter API secret"
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowApiSecret(!showApiSecret)
                        }
                      >
                        {showApiSecret ? "Hide" : "Show"}
                      </button>
                    </div>
                  </label>
                </div>

                <div className="carrier-api-section">
                  <h3><Activity size={16} /> Webhook Configuration</h3>

                  <label className="carrier-field">
                    Webhook Callback URL
                    <input
                      value={apiData.webhookUrl}
                      onChange={(e) =>
                        setApiData({
                          ...apiData,
                          webhookUrl: e.target.value,
                        })
                      }
                      placeholder="https://your-domain.com/api/webhooks/carriers"
                    />
                  </label>
                </div>

                <div className="carrier-api-warning">
                  <AlertCircle size={16} />
                  <span>
                    API credentials must be stored and encrypted by the Laravel backend. They must never be persisted in the browser.
                  </span>
                </div>
                {apiMessage && (
                  <div className="carrier-form-error" role="alert">
                    <AlertCircle size={15} /> {apiMessage}
                  </div>
                )}
              </div>

              <div className="carrier-modal-footer">
                <button
                  type="button"
                  className="carriers-btn-secondary"
                  onClick={testConnection}
                >
                  <Wifi size={15} /> Simulate Test
                </button>

                <button
                  type="button"
                  className="carriers-btn-secondary"
                  onClick={() => setShowApi(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="carriers-btn-primary">
                  <Save size={15} /> Save Configuration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INTEGRATION LOGS MODAL */}

      {showLogs && (
        <div className="carrier-overlay" onClick={() => setShowLogs(false)}>
          <div
            className="carrier-modal carrier-logs-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalHeader
              eyebrow="SYSTEM MONITORING"
              title="Integration Logs"
              description="Monitor API events and carrier integration activity recorded by the backend."
              onClose={() => setShowLogs(false)}
            />

            <div className="carrier-logs-summary">
              <div>
                <CheckCircle2 size={17} />
                <span>
                  Successful
                  <strong>{logs.filter((l) => l.type === "success").length}</strong>
                </span>
              </div>

              <div>
                <AlertCircle size={17} />
                <span>
                  Errors
                  <strong>{logs.filter((l) => l.type === "error").length}</strong>
                </span>
              </div>

              <div>
                <History size={17} />
                <span>
                  Total Events
                  <strong>{logs.length}</strong>
                </span>
              </div>
            </div>

            <div className="carrier-logs-list">
              {logs.map((log) => (
                <div className="carrier-log-item" key={log.id}>
                  <div className={`carrier-log-icon ${log.type}`}>
                    {log.type === "success" ? (
                      <CheckCircle2 size={17} />
                    ) : log.type === "error" ? (
                      <AlertCircle size={17} />
                    ) : log.type === "warning" ? (
                      <AlertCircle size={17} />
                    ) : (
                      <Activity size={17} />
                    )}
                  </div>

                  <div className="carrier-log-content">
                    <div className="carrier-log-top">
                      <strong>{log.event}</strong>
                      <span className={`carrier-log-type ${log.type}`}>
                        {log.type}
                      </span>
                    </div>

                    <p>{log.carrier}</p>

                    <div className="carrier-log-meta">
                      <span><Code2 size={12} /> {log.endpoint}</span>
                      <span><Clock size={12} /> {log.date}</span>
                      <span>{log.response}</span>
                    </div>
                  </div>
                </div>
              ))}

              {logs.length === 0 && (
                <div className="carriers-empty">
                  <History size={30} />
                  <strong>No integration events</strong>
                  <p>Events will appear here when integrations are tested.</p>
                </div>
              )}
            </div>

            <div className="carrier-modal-footer">
              <button
                className="carriers-btn-secondary"
                onClick={() => setShowLogs(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}

      {showDelete && selectedCarrier && (
        <div className="carrier-overlay" onClick={() => setShowDelete(false)}>
          <div
            className="carrier-modal carrier-delete-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="carrier-delete-icon">
              <Trash2 size={25} />
            </div>

            <h2>Delete Carrier?</h2>

            <p>
              Are you sure you want to delete{" "}
              <strong>{selectedCarrier.name}</strong>?
              This action will remove the carrier from this prototype.
            </p>

            <div className="carrier-delete-warning">
              <AlertCircle size={15} />
              In production, carrier deletion should be restricted when
              active shipments or historical records depend on it.
            </div>

            <div className="carrier-modal-footer">
              <button
                className="carriers-btn-secondary"
                onClick={() => setShowDelete(false)}
              >
                Cancel
              </button>

              <button
                className="carrier-btn-danger"
                onClick={deleteCarrier}
                disabled={deleting}
              >
                <Trash2 size={15} /> {deleting ? "Deleting..." : "Delete Carrier"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
