
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { createPortal } from "react-dom";

import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Search,
  X,
  Filter,
  RotateCcw,
  Download,
  Plus,
  Eye,
  Pencil,
  MoreHorizontal,
  Ban,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Package,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Building2,
  User,
  FileText,
  Clock,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from "lucide-react";

import customerService from "../../services/customerService";

import "./Customers.css";

/* =========================================
   HELPERS
========================================= */

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (customer) => {
  const first = customer.firstName?.[0] || "";
  const last = customer.lastName?.[0] || "";

  return `${first}${last}`.toUpperCase() || "CU";
};

const formatMoney = (amount) => {
  if (amount === null || amount === undefined) return "—";

  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    maximumFractionDigits: 2,
  }).format(Number(amount));
};

const getCustomerName = (customer) => {
  return (
    `${customer.firstName || ""} ${customer.lastName || ""}`.trim() ||
    customer.name ||
    "Unnamed Customer"
  );
};

/* =========================================
   MAIN COMPONENT
========================================= */

export default function Customers() {
  /* DATA */

  const [customers, setCustomers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  /* SERVER FILTERS */

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [currentPage, setCurrentPage] = useState(1);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    perPage: 10,
    total: 0,
    lastPage: 1,
    from: 0,
    to: 0,
    hasMorePages: false,
  });

  /* DROPDOWN */

  const [openMenu, setOpenMenu] = useState(null);

  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
  });

  /* MODALS */

  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [formMode, setFormMode] = useState("create");

  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  const [actionLoading, setActionLoading] = useState(false);

  /* FORM */

  const emptyForm = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    country: "",
    city: "",
    address: "",
    status: "Active",
    notes: "",
  };

  const [formData, setFormData] = useState(emptyForm);

  const [statusReason, setStatusReason] = useState("");

  /* =========================================
     LOAD CUSTOMERS
  ========================================= */

  const loadCustomers = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const response = await customerService.getCustomers({
          page: currentPage,
          search,
          status: statusFilter,
        });

        setCustomers(response.customers || []);

        setPagination(
          response.pagination || {
            currentPage: 1,
            perPage: 10,
            total: 0,
            lastPage: 1,
            from: 0,
            to: 0,
            hasMorePages: false,
          }
        );
      } catch (err) {
        console.error("Customers API error:", err);

        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load customers. Please try again."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [currentPage, search, statusFilter]
  );

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadCustomers();
    }, 350);

    return () => clearTimeout(timeout);
  }, [loadCustomers]);

  /* =========================================
     CLOSE DROPDOWN
  ========================================= */

  useEffect(() => {
    const closeMenu = () => setOpenMenu(null);

    document.addEventListener("click", closeMenu);

    window.addEventListener("scroll", closeMenu, true);

    window.addEventListener("resize", closeMenu);

    return () => {
      document.removeEventListener("click", closeMenu);

      window.removeEventListener("scroll", closeMenu, true);

      window.removeEventListener("resize", closeMenu);
    };
  }, []);

  /* =========================================
     DROPDOWN POSITION
  ========================================= */

  const toggleCustomerMenu = (event, customerId) => {
    event.stopPropagation();

    if (openMenu === customerId) {
      setOpenMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();

    const menuWidth = 210;
    const menuHeight = 205;

    let left = rect.right - menuWidth;
    let top = rect.bottom + 6;

    left = Math.max(
      10,
      Math.min(left, window.innerWidth - menuWidth - 10)
    );

    if (top + menuHeight > window.innerHeight - 10) {
      top = rect.top - menuHeight - 6;
    }

    top = Math.max(10, top);

    setMenuPosition({
      top,
      left,
    });

    setOpenMenu(customerId);
  };

  const menuCustomer = customers.find(
    (customer) => String(customer.id) === String(openMenu)
  );

  /* =========================================
     STATS
  ========================================= */

  const activeCustomers = customers.filter(
    (customer) => customer.status === "Active"
  ).length;

  const inactiveCustomers = customers.filter(
    (customer) => customer.status === "Inactive"
  ).length;

  const newCustomers = customers.filter((customer) => {
    if (!customer.joined) return false;

    const joinedDate = new Date(customer.joined);

    const now = new Date();

    return (
      joinedDate.getMonth() === now.getMonth() &&
      joinedDate.getFullYear() === now.getFullYear()
    );
  }).length;

  /* =========================================
     ACTIONS
  ========================================= */

  const openDetails = (customer) => {
    setOpenMenu(null);
    setSelectedCustomer(customer);
    setShowDetailsModal(true);
  };

  const openCreateModal = () => {
    setOpenMenu(null);

    setSelectedCustomer(null);

    setFormData(emptyForm);

    setFormMode("create");

    setFormError("");

    setShowFormModal(true);
  };

  const openEditModal = (customer) => {
    setOpenMenu(null);

    setSelectedCustomer(customer);

    setFormData({
      firstName: customer.firstName || "",
      lastName: customer.lastName || "",
      email: customer.email || "",
      phone: customer.phone || "",
      country: customer.country || "",
      city: customer.city || "",
      address: customer.address || "",
      status: customer.status || "Active",
      notes: customer.notes || "",
    });

    setFormMode("edit");

    setFormError("");

    setShowFormModal(true);
  };

  const openStatusModal = (customer) => {
    setOpenMenu(null);

    setSelectedCustomer(customer);

    setStatusReason("");

    setActionError("");

    setShowStatusModal(true);
  };

  const openDeleteModal = (customer) => {
    setOpenMenu(null);

    setSelectedCustomer(customer);

    setActionError("");

    setShowDeleteModal(true);
  };

  /* =========================================
     API ACTION PLACEHOLDER
  ========================================= */

  const handleSaveCustomer = async (event) => {
    event.preventDefault();

    setFormError(
      formMode === "create"
        ? "Customer creation is not available yet. The Laravel API endpoint has not been implemented."
        : "Customer updates are not available yet. The Laravel API endpoint has not been implemented."
    );
  };

  const handleStatusChange = async () => {
    setActionError(
      "Customer status management is not available yet. The Laravel API endpoint has not been implemented."
    );
  };

  const handleDeleteCustomer = async () => {
    setActionError(
      "Customer deletion is not available yet. The Laravel API endpoint has not been implemented."
    );
  };

  /* =========================================
     FILTERS
  ========================================= */

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setCurrentPage(1);
    setOpenMenu(null);
  };

  const handleStatusFilter = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handleSearch = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  /* =========================================
     EXPORT CSV
  ========================================= */

  const exportCSV = () => {
    if (!customers.length) return;

    const headers = [
      "Customer ID",
      "First Name",
      "Last Name",
      "Email",
      "Phone",
      "City",
      "Address",
      "Status",
      "Joined",
    ];

    const rows = customers.map((customer) => [
      customer.customerCode || customer.id,
      customer.firstName,
      customer.lastName,
      customer.email,
      customer.phone,
      customer.city,
      customer.address,
      customer.status,
      customer.joined,
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => {
            const safeValue = String(value ?? "").replace(/"/g, '""');

            return `"${safeValue}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = `x10-customers-page-${currentPage}.csv`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  /* =========================================
     PAGINATION
  ========================================= */

  const goToPage = (page) => {
    if (page < 1 || page > pagination.lastPage) return;

    setCurrentPage(page);

    setOpenMenu(null);
  };

  /* =========================================
     RENDER
  ========================================= */

  return (
    <div className="customers-page">

      {/* PAGE HEADING */}

      <div className="customers-page-heading">
        <div>
          <div className="customers-breadcrumb">
            <span>Management</span>
            <span>/</span>
            <strong>Customers</strong>
          </div>

          <h1>Customers Management</h1>

          <p>
            Manage customer accounts, monitor activity and access
            customer information.
          </p>
        </div>

        <div className="customers-heading-actions">
          <button
            type="button"
            className="customer-btn-secondary"
            onClick={exportCSV}
            disabled={!customers.length}
          >
            <Download size={15} />
            Export CSV
          </button>

          <button
            type="button"
            className="customer-btn-primary"
            onClick={openCreateModal}
          >
            <Plus size={16} />
            Add Customer
          </button>
        </div>
      </div>

      {/* STATS */}

      <div className="customers-stats-grid">

        <div className="customer-stat-card">
          <div className="customer-stat-top">
            <div className="customer-stat-icon orange">
              <Users size={20} />
            </div>

            <span className="customer-stat-trend neutral">
              All records
            </span>
          </div>

          <span className="customer-stat-label">
            Total Customers
          </span>

          <div className="customer-stat-number">
            {pagination.total}
          </div>

          <span className="customer-stat-caption">
            Total registered customers
          </span>
        </div>

        <div className="customer-stat-card">
          <div className="customer-stat-top">
            <div className="customer-stat-icon green">
              <UserCheck size={20} />
            </div>

            <span className="customer-stat-trend neutral">
              Current page
            </span>
          </div>

          <span className="customer-stat-label">
            Active Customers
          </span>

          <div className="customer-stat-number">
            {activeCustomers}
          </div>

          <span className="customer-stat-caption">
            Active customers on this page
          </span>
        </div>

        <div className="customer-stat-card">
          <div className="customer-stat-top">
            <div className="customer-stat-icon blue">
              <UserPlus size={20} />
            </div>

            <span className="customer-stat-trend neutral">
              Current page
            </span>
          </div>

          <span className="customer-stat-label">
            New This Month
          </span>

          <div className="customer-stat-number">
            {newCustomers}
          </div>

          <span className="customer-stat-caption">
            Registered this month on this page
          </span>
        </div>

        <div className="customer-stat-card">
          <div className="customer-stat-top">
            <div className="customer-stat-icon red">
              <UserX size={20} />
            </div>

            <span className="customer-stat-trend neutral">
              Current page
            </span>
          </div>

          <span className="customer-stat-label">
            Inactive Customers
          </span>

          <div className="customer-stat-number">
            {inactiveCustomers}
          </div>

          <span className="customer-stat-caption">
            Inactive customers on this page
          </span>
        </div>

      </div>

      {/* TABLE CARD */}

      <div className="customers-table-card">

        <div className="customers-table-header">
          <div>
            <h3>All Customers</h3>

            <p>
              Customer directory and account information
            </p>
          </div>

          <span className="customers-total-pill">
            {pagination.total} Customers
          </span>
        </div>

        {/* TOOLBAR */}

        <div className="customers-toolbar">

          <div className="customer-search-box">
            <Search size={16} />

            <input
              type="text"
              placeholder="Search by name, email or phone..."
              value={search}
              onChange={(event) =>
                handleSearch(event.target.value)
              }
            />

            {search && (
              <button
                type="button"
                onClick={() => handleSearch("")}
                title="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="customer-filter-group">

            <div className="customer-select-wrapper">
              <Filter size={14} />

              <select
                value={statusFilter}
                onChange={(event) =>
                  handleStatusFilter(event.target.value)
                }
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <button
              type="button"
              className="customer-reset-btn"
              onClick={resetFilters}
              title="Reset filters"
            >
              <RotateCcw size={15} />
            </button>

            <button
              type="button"
              className="customer-reset-btn"
              onClick={() => loadCustomers(true)}
              title="Refresh customers"
              disabled={refreshing}
            >
              <RefreshCw
                size={15}
                className={refreshing ? "customer-spin" : ""}
              />
            </button>

          </div>

        </div>

        {/* TABLE */}

        <div className="customers-table-responsive">

          <table className="customers-table">

            <thead>
              <tr>
                <th>CUSTOMER</th>
                <th>CONTACT</th>
                <th>LOCATION</th>
                <th>SHIPMENTS</th>
                <th>TOTAL SPENT</th>
                <th>JOINED DATE</th>
                <th>STATUS</th>
                <th className="customer-actions-column">
                  ACTIONS
                </th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan="8">
                    <div className="customers-empty-state">
                      <Loader2 size={30} className="customer-spin" />

                      <strong>Loading customers...</strong>

                      <p>Please wait while we retrieve the data.</p>
                    </div>
                  </td>
                </tr>

              ) : error ? (

                <tr>
                  <td colSpan="8">
                    <div className="customers-empty-state">
                      <AlertCircle size={32} />

                      <strong>Unable to load customers</strong>

                      <p>{error}</p>

                      <button
                        type="button"
                        onClick={() => loadCustomers()}
                      >
                        Try Again
                      </button>
                    </div>
                  </td>
                </tr>

              ) : customers.length === 0 ? (

                <tr>
                  <td colSpan="8">
                    <div className="customers-empty-state">
                      <Users size={35} />

                      <strong>No customers found</strong>

                      <p>
                        No customers match your current search or filters.
                      </p>

                      <button
                        type="button"
                        onClick={resetFilters}
                      >
                        Reset Filters
                      </button>
                    </div>
                  </td>
                </tr>

              ) : (

                customers.map((customer) => (

                  <tr key={customer.id}>

                    {/* CUSTOMER */}

                    <td>
                      <button
                        type="button"
                        className="customer-identity"
                        onClick={() => openDetails(customer)}
                      >
                        <div className="customer-table-avatar">
                          {getInitials(customer)}
                        </div>

                        <div className="customer-identity-info">
                          <strong>
                            {getCustomerName(customer)}
                          </strong>

                          <small>
                            {customer.customerCode || `X10-CUS-${String(customer.id).padStart(4, "0")}`}
                          </small>
                        </div>
                      </button>
                    </td>

                    {/* CONTACT */}

                    <td>
                      <div className="customer-contact">
                        <span>
                          <Mail size={12} />
                          {customer.email || "—"}
                        </span>

                        <span>
                          <Phone size={12} />
                          {customer.phone || "—"}
                        </span>
                      </div>
                    </td>

                    {/* LOCATION */}

                    <td>
                      <div className="customer-location">
                        <strong>
                          {customer.city || "—"}
                        </strong>

                        <small>
                          {customer.country || "Country unavailable"}
                        </small>
                      </div>
                    </td>

                    {/* SHIPMENTS */}

                    <td>
                      <span className="customer-shipment-count">
                        <Package size={14} />
                        {customer.shipments ?? "—"}
                      </span>
                    </td>

                    {/* SPENT */}

                    <td>
                      <span className="customer-spent">
                        {formatMoney(customer.spent)}
                      </span>
                    </td>

                    {/* JOINED */}

                    <td>
                      <span className="customer-date">
                        {formatDate(customer.joined)}
                      </span>
                    </td>

                    {/* STATUS */}

                    <td>
                      <span
                        className={`customer-status ${
                          customer.status === "Active"
                            ? "customer-status-active"
                            : customer.status === "Suspended"
                            ? "customer-status-suspended"
                            : "customer-status-inactive"
                        }`}
                      >
                        <span />
                        {customer.status}
                      </span>
                    </td>

                    {/* ACTIONS */}

                    <td className="customer-actions-column">

                      <div className="customer-row-actions">

                        <button
                          type="button"
                          className="customer-action-icon"
                          title="View profile"
                          onClick={() => openDetails(customer)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          className="customer-action-icon"
                          title="Edit customer"
                          onClick={() => openEditModal(customer)}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          className="customer-action-icon"
                          title="More actions"
                          onClick={(event) =>
                            toggleCustomerMenu(event, customer.id)
                          }
                        >
                          <MoreHorizontal size={18} />
                        </button>

                      </div>

                    </td>

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

        {/* PAGINATION */}

        {!loading && !error && (

          <div className="customers-pagination">

            <div className="pagination-info">
              Showing{" "}
              <strong>{pagination.from || 0}</strong>
              {" "}to{" "}
              <strong>{pagination.to || 0}</strong>
              {" "}of{" "}
              <strong>{pagination.total}</strong>
              {" "}customers
            </div>

            <div className="pagination-controls">

              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                title="Previous page"
              >
                <ChevronLeft size={16} />
              </button>

              <span className="pagination-current">
                {pagination.currentPage || currentPage}
                {" / "}
                {pagination.lastPage || 1}
              </span>

              <button
                type="button"
                disabled={!pagination.hasMorePages}
                onClick={() => goToPage(currentPage + 1)}
                title="Next page"
              >
                <ChevronRight size={16} />
              </button>

            </div>

          </div>

        )}

      </div>

      {/* =====================================
          DROPDOWN - OUTSIDE TABLE
      ===================================== */}

      {openMenu && menuCustomer && createPortal(

        <div
          className="customer-action-menu customer-action-menu-portal"
          style={{
            position: "fixed",
            top: `${menuPosition.top}px`,
            left: `${menuPosition.left}px`,
            zIndex: 999999,
          }}
          onClick={(event) => event.stopPropagation()}
        >

          <button
            type="button"
            onClick={() => openDetails(menuCustomer)}
          >
            <Eye size={15} />
            View profile
          </button>

          <button
            type="button"
            onClick={() => openEditModal(menuCustomer)}
          >
            <Pencil size={15} />
            Edit customer
          </button>

          <button
            type="button"
            onClick={() => openStatusModal(menuCustomer)}
          >
            <Ban size={15} />
            {menuCustomer.status === "Active"
              ? "Suspend customer"
              : "Reactivate customer"}
          </button>

          <button
            type="button"
            className="delete-action"
            onClick={() => openDeleteModal(menuCustomer)}
          >
            <Trash2 size={15} />
            Delete customer
          </button>

        </div>,

        document.body

      )}

      {/* =====================================
          CUSTOMER DETAILS MODAL
      ===================================== */}

      {showDetailsModal && selectedCustomer && (

        <div
          className="customer-modal-overlay"
          onClick={() => setShowDetailsModal(false)}
        >

          <div
            className="customer-modal customer-modal-wide"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="customer-details-header">

              <button
                type="button"
                className="customer-modal-close"
                onClick={() => setShowDetailsModal(false)}
              >
                <X size={17} />
              </button>

              <div className="customer-profile-main">

                <div className="customer-profile-avatar">
                  {getInitials(selectedCustomer)}
                </div>

                <div className="customer-profile-info">

                  <h2>
                    {getCustomerName(selectedCustomer)}
                  </h2>

                  <p>
                    {selectedCustomer.customerCode ||
                      `X10-CUS-${String(selectedCustomer.id).padStart(4, "0")}`}
                  </p>

                  <span
                    className={`customer-status ${
                      selectedCustomer.status === "Active"
                        ? "customer-status-active"
                        : "customer-status-inactive"
                    }`}
                  >
                    <span />
                    {selectedCustomer.status}
                  </span>

                </div>

              </div>

              <button
                type="button"
                className="customer-btn-primary"
                onClick={() => {
                  setShowDetailsModal(false);
                  openEditModal(selectedCustomer);
                }}
              >
                <Pencil size={14} />
                Edit Customer
              </button>

            </div>

            <div className="customer-details-body">

              {/* KPI */}

              <div className="customer-detail-kpis">

                <div>
                  <Package size={18} />
                  <span>Total Shipments</span>
                  <strong>
                    {selectedCustomer.shipments ?? "—"}
                  </strong>
                </div>

                <div>
                  <Wallet size={18} />
                  <span>Total Spent</span>
                  <strong>
                    {formatMoney(selectedCustomer.spent)}
                  </strong>
                </div>

                <div>
                  <Calendar size={18} />
                  <span>Joined Date</span>
                  <strong>
                    {formatDate(selectedCustomer.joined)}
                  </strong>
                </div>

              </div>

              {/* PERSONAL INFORMATION */}

              <div className="customer-details-grid">

                <div className="customer-detail-section">

                  <h3>
                    <User size={16} />
                    Personal Information
                  </h3>

                  <div className="customer-detail-line">
                    <span>First Name</span>
                    <strong>
                      {selectedCustomer.firstName || "—"}
                    </strong>
                  </div>

                  <div className="customer-detail-line">
                    <span>Last Name</span>
                    <strong>
                      {selectedCustomer.lastName || "—"}
                    </strong>
                  </div>

                  <div className="customer-detail-line">
                    <span>Email</span>
                    <strong>
                      {selectedCustomer.email || "—"}
                    </strong>
                  </div>

                  <div className="customer-detail-line">
                    <span>Phone</span>
                    <strong>
                      {selectedCustomer.phone || "—"}
                    </strong>
                  </div>

                </div>

                {/* ADDRESS */}

                <div className="customer-detail-section">

                  <h3>
                    <MapPin size={16} />
                    Address Information
                  </h3>

                  <div className="customer-detail-line">
                    <span>Country</span>
                    <strong>
                      {selectedCustomer.country || "Not available"}
                    </strong>
                  </div>

                  <div className="customer-detail-line">
                    <span>City</span>
                    <strong>
                      {selectedCustomer.city || "—"}
                    </strong>
                  </div>

                  <div className="customer-detail-line">
                    <span>Address</span>
                    <strong>
                      {selectedCustomer.address || "—"}
                    </strong>
                  </div>

                  <div className="customer-detail-line">
                    <span>Last Activity</span>
                    <strong>
                      {formatDate(selectedCustomer.lastActivity)}
                    </strong>
                  </div>

                </div>

              </div>

              {/* NOTES */}

              <div className="customer-detail-section">

                <h3>
                  <FileText size={16} />
                  Internal Notes
                </h3>

                <div className="customer-notes-box">
                  <p>
                    {selectedCustomer.notes ||
                      "No internal notes available."}
                  </p>
                </div>

              </div>

              {/* HISTORY */}

              <div className="customer-detail-section customer-history-section">

                <div className="customer-history-heading">

                  <h3>
                    <Package size={16} />
                    Recent Shipment History
                  </h3>

                  <span>
                    {selectedCustomer.shipmentsHistory?.length || 0} records
                  </span>

                </div>

                <div className="customer-history-list">

                  {selectedCustomer.shipmentsHistory?.length > 0 ? (

                    selectedCustomer.shipmentsHistory.map(
                      (shipment, index) => (

                        <div
                          className="customer-history-item"
                          key={shipment.id || index}
                        >

                          <div className="customer-history-icon">
                            <Package size={16} />
                          </div>

                          <div className="customer-history-info">

                            <strong>
                              {shipment.reference || shipment.id || "Shipment"}
                            </strong>

                            <span>
                              {shipment.destination || "Destination unavailable"}
                            </span>

                          </div>

                          <span className="customer-history-date">
                            {formatDate(shipment.date)}
                          </span>

                          <span className="shipment-history-status">
                            {shipment.status || "Unknown"}
                          </span>

                          <strong className="customer-history-amount">
                            {formatMoney(shipment.amount)}
                          </strong>

                        </div>

                      )

                    )

                  ) : (

                    <div className="customer-history-empty">

                      <Package size={25} />

                      <strong>No shipment history available</strong>

                      <span>
                        Shipment history will appear here when the
                        corresponding API is available.
                      </span>

                    </div>

                  )}

                </div>

              </div>

            </div>

          </div>

        </div>

      )}

      {/* =====================================
          CREATE / EDIT MODAL
      ===================================== */}

      {showFormModal && (

        <div
          className="customer-modal-overlay"
          onClick={() => setShowFormModal(false)}
        >

          <div
            className="customer-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="customer-modal-header">

              <div>

                <span className="customer-modal-eyebrow">
                  CUSTOMER MANAGEMENT
                </span>

                <h2>
                  {formMode === "create"
                    ? "Add New Customer"
                    : "Edit Customer"}
                </h2>

                <p>
                  Manage customer personal and contact information.
                </p>

              </div>

              <button
                type="button"
                className="customer-modal-close"
                onClick={() => setShowFormModal(false)}
              >
                <X size={17} />
              </button>

            </div>

            <form
              className="customer-form"
              onSubmit={handleSaveCustomer}
            >

              <h3 className="customer-form-section-title">
                <User size={16} />
                Personal Information
              </h3>

              <div className="customer-form-grid">

                <div className="customer-form-field">
                  <label>First Name</label>

                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        firstName: event.target.value,
                      })
                    }
                    placeholder="Enter first name"
                    required
                  />
                </div>

                <div className="customer-form-field">
                  <label>Last Name</label>

                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        lastName: event.target.value,
                      })
                    }
                    placeholder="Enter last name"
                    required
                  />
                </div>

                <div className="customer-form-field">
                  <label>Email Address</label>

                  <input
                    type="email"
                    value={formData.email}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        email: event.target.value,
                      })
                    }
                    placeholder="customer@example.com"
                    required
                  />
                </div>

                <div className="customer-form-field">
                  <label>Phone Number</label>

                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        phone: event.target.value,
                      })
                    }
                    placeholder="+971 50 000 0000"
                  />
                </div>

              </div>

              <h3 className="customer-form-section-title">
                <MapPin size={16} />
                Address Information
              </h3>

              <div className="customer-form-grid">

                <div className="customer-form-field">
                  <label>Country</label>

                  <input
                    type="text"
                    value={formData.country}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        country: event.target.value,
                      })
                    }
                    placeholder="Country"
                  />
                </div>

                <div className="customer-form-field">
                  <label>City</label>

                  <input
                    type="text"
                    value={formData.city}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        city: event.target.value,
                      })
                    }
                    placeholder="City"
                  />
                </div>

                <div className="customer-form-field full-width">
                  <label>Full Address</label>

                  <textarea
                    value={formData.address}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        address: event.target.value,
                      })
                    }
                    placeholder="Enter full address..."
                  />
                </div>

              </div>

              <h3 className="customer-form-section-title">
                <FileText size={16} />
                Internal Notes
              </h3>

              <div className="customer-form-grid">

                <div className="customer-form-field full-width">

                  <label>Notes</label>

                  <textarea
                    value={formData.notes}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        notes: event.target.value,
                      })
                    }
                    placeholder="Add internal notes..."
                  />

                </div>

              </div>

              {formError && (
                <div className="customer-form-error">
                  <AlertCircle size={15} />
                  {formError}
                </div>
              )}

              <div className="customer-modal-footer">

                <button
                  type="button"
                  className="customer-btn-secondary"
                  onClick={() => setShowFormModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="customer-btn-primary"
                >
                  <CheckCircle2 size={15} />

                  {formMode === "create"
                    ? "Create Customer"
                    : "Save Changes"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* =====================================
          STATUS MODAL
      ===================================== */}

      {showStatusModal && selectedCustomer && (

        <div
          className="customer-modal-overlay"
          onClick={() => setShowStatusModal(false)}
        >

          <div
            className="customer-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="customer-confirm-modal">

              <div
                className={`customer-confirm-icon ${
                  selectedCustomer.status === "Active"
                    ? "danger"
                    : "success"
                }`}
              >
                <ShieldCheck size={27} />
              </div>

              <h2>
                {selectedCustomer.status === "Active"
                  ? "Suspend Customer?"
                  : "Reactivate Customer?"}
              </h2>

              <p>
                You are about to change the account status of{" "}
                <strong>{getCustomerName(selectedCustomer)}</strong>.
              </p>

              <div className="customer-form-field customer-reason-field">

                <label>Reason (Optional)</label>

                <textarea
                  value={statusReason}
                  onChange={(event) =>
                    setStatusReason(event.target.value)
                  }
                  placeholder="Enter reason..."
                />

              </div>

              {actionError && (
                <div className="customer-form-error">
                  <AlertCircle size={15} />
                  {actionError}
                </div>
              )}

              <div className="customer-modal-footer">

                <button
                  type="button"
                  className="customer-btn-secondary"
                  onClick={() => setShowStatusModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className={
                    selectedCustomer.status === "Active"
                      ? "customer-btn-danger"
                      : "customer-btn-primary"
                  }
                  onClick={handleStatusChange}
                >
                  Confirm
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

      {/* =====================================
          DELETE MODAL
      ===================================== */}

      {showDeleteModal && selectedCustomer && (

        <div
          className="customer-modal-overlay"
          onClick={() => setShowDeleteModal(false)}
        >

          <div
            className="customer-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="customer-confirm-modal">

              <div className="customer-confirm-icon danger">
                <Trash2 size={26} />
              </div>

              <h2>Delete Customer?</h2>

              <p>
                Are you sure you want to delete{" "}
                <strong>{getCustomerName(selectedCustomer)}</strong>?
                This action requires backend support before it can
                be completed.
              </p>

              <div className="customer-delete-warning">
                <AlertCircle size={17} />

                <span>
                  Customer records and associated shipment information
                  may be affected. Please verify the account before
                  proceeding.
                </span>
              </div>

              {actionError && (
                <div className="customer-form-error">
                  <AlertCircle size={15} />
                  {actionError}
                </div>
              )}

              <div className="customer-modal-footer">

                <button
                  type="button"
                  className="customer-btn-secondary"
                  onClick={() => setShowDeleteModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="customer-btn-danger"
                  onClick={handleDeleteCustomer}
                >
                  <Trash2 size={14} />
                  Delete Customer
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}
