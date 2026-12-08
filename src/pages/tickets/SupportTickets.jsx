
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
  ChevronRight,
  ChevronLeft,
  Eye,
  Send,
  UserRound,
  Package,
  Filter,
  RotateCcw,
  MessageCircle,
  Headphones,
  Tag,
  StickyNote,
  ShieldCheck,
} from "lucide-react";

import {
  getSupportTickets,
  getSupportTicket,
  createSupportTicket,
  updateSupportTicket,
  getSupportTicketStatistics,
  getSupportAgents,
  getSupportCustomers,
} from "../../services/supportTicketService";

import "./SupportTickets.css";

/*
|--------------------------------------------------------------------------
| Constants
|--------------------------------------------------------------------------
*/

const categories = [
  "Shipment Issue",
  "Tracking",
  "Pickup",
  "Delivery",
  "Billing",
  "Carrier Issue",
  "Account",
  "General Inquiry",
];

const ticketStatuses = [
  "Open",
  "In Progress",
  "Waiting for Customer",
  "Resolved",
  "Closed",
];

const priorities = ["Low", "Medium", "High", "Urgent"];

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

const statusToApi = {
  Open: "open",
  "In Progress": "in_progress",
  "Waiting for Customer": "waiting_for_customer",
  Resolved: "resolved",
  Closed: "closed",
};

const statusFromApi = {
  open: "Open",
  in_progress: "In Progress",
  waiting_for_customer: "Waiting for Customer",
  resolved: "Resolved",
  closed: "Closed",
};

const priorityToApi = {
  Low: "low",
  Medium: "medium",
  High: "high",
  Urgent: "urgent",
};

const priorityFromApi = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

const getCollection = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

const getCustomerName = (customer) => {
  if (!customer) return "—";

  return (
    customer.customer_name ||
    customer.name ||
    customer.full_name ||
    [
      customer.firstname || customer.first_name,
      customer.lastname || customer.last_name,
    ]
      .filter(Boolean)
      .join(" ") ||
    "Customer"
  );
};

const getAgentName = (agent) => {
  if (!agent) return "Unassigned";

  return (
    agent.name ||
    agent.full_name ||
    [
      agent.firstname || agent.first_name,
      agent.lastname || agent.last_name,
    ]
      .filter(Boolean)
      .join(" ") ||
    "Support Agent"
  );
};

const normalizeTicket = (ticket) => {
  const customer = ticket.user || null;
  const assignedAgent = ticket.customer_owner || ticket.customerOwner || null;

  return {
    id: ticket.reference || String(ticket.id),
    reference: ticket.reference || String(ticket.id),

    subject: ticket.subject || "",
    customer:
      ticket.customer_name ||
      getCustomerName(customer),

    email:
      ticket.email ||
      customer?.email ||
      "—",

    category: ticket.category || "General Inquiry",

    priority:
      priorityFromApi[ticket.priority] ||
      ticket.priority ||
      "Medium",

    status:
      statusFromApi[ticket.status] ||
      ticket.status ||
      "Open",

    assignedTo: assignedAgent
      ? getAgentName(assignedAgent)
      : "Unassigned",

    assignedToId: ticket.customer_owner_id || "",

    customerId: ticket.user_id,

    shipmentId: ticket.shipment_id || "—",
    trackingNumber: ticket.tracking_number || "—",
    carrier: ticket.carrier || "—",

    createdAt: ticket.created_at || ticket.createdAt,
    updatedAt: ticket.updated_at || ticket.updatedAt,

    description: ticket.description || "",
    attachment: ticket.attachment_url || null,

    // No messages table exists in the current backend migration.
    messages: [],
  };
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const statusClass = (status) => {
  const map = {
    Open: "open",
    "In Progress": "progress",
    "Waiting for Customer": "waiting-customer",
    Resolved: "resolved",
    Closed: "closed",
  };

  return map[status] || "open";
};

const priorityClass = (priority = "Medium") =>
  priority.toLowerCase();

/*
|--------------------------------------------------------------------------
| Badges
|--------------------------------------------------------------------------
*/

function StatusBadge({ status }) {
  return (
    <span className={`support-status support-status-${statusClass(status)}`}>
      <span className="support-status-dot" />
      {status}
    </span>
  );
}

function PriorityBadge({ priority }) {
  return (
    <span className={`support-priority support-priority-${priorityClass(priority)}`}>
      <span className="support-priority-dot" />
      {priority}
    </span>
  );
}

/*
|--------------------------------------------------------------------------
| Create Ticket Modal
|--------------------------------------------------------------------------
*/

function CreateTicketModal({
  onClose,
  onCreate,
  customers,
  loading,
}) {
  const [form, setForm] = useState({
    subject: "",
    user_id: "",
    category: "Shipment Issue",
    priority: "Medium",
    description: "",
  });

  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === String(form.user_id)
  );

  const update = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      !form.subject.trim() ||
      !form.user_id ||
      !form.description.trim()
    ) {
      return;
    }

    await onCreate({
      ...form,
      priority: priorityToApi[form.priority],
    });
  };

  return (
    <div className="support-modal-overlay" onMouseDown={onClose}>
      <div
        className="support-modal support-create-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="support-modal-header">
          <div>
            <span className="support-modal-eyebrow">
              Support center
            </span>
            <h2>Create new ticket</h2>
            <p>
              Register a customer request or shipment-related issue.
            </p>
          </div>

          <button
            className="support-icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="support-form-grid">
            <label className="support-form-field support-form-full">
              <span>
                Ticket subject <b>*</b>
              </span>

              <input
                value={form.subject}
                onChange={(event) =>
                  update("subject", event.target.value)
                }
                placeholder="Enter a short description of the issue"
                required
              />
            </label>

            <label className="support-form-field support-form-full">
              <span>
                Customer <b>*</b>
              </span>

              <select
                value={form.user_id}
                onChange={(event) =>
                  update("user_id", event.target.value)
                }
                required
              >
                <option value="">Select a customer</option>

                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {getCustomerName(customer)}
                  </option>
                ))}
              </select>
            </label>

            <label className="support-form-field">
              <span>Email address</span>

              <input
                type="email"
                value={selectedCustomer?.email || ""}
                placeholder="Customer email"
                readOnly
              />
            </label>

            <label className="support-form-field">
              <span>Category</span>

              <select
                value={form.category}
                onChange={(event) =>
                  update("category", event.target.value)
                }
              >
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>

            <label className="support-form-field">
              <span>Priority</span>

              <select
                value={form.priority}
                onChange={(event) =>
                  update("priority", event.target.value)
                }
              >
                {priorities.map((priority) => (
                  <option key={priority}>{priority}</option>
                ))}
              </select>
            </label>

            <label className="support-form-field support-form-full">
              <span>
                Description <b>*</b>
              </span>

              <textarea
                rows="4"
                value={form.description}
                onChange={(event) =>
                  update("description", event.target.value)
                }
                placeholder="Describe the request or issue..."
                required
              />
            </label>
          </div>

          <div className="support-modal-footer">
            <button
              type="button"
              className="support-btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="support-btn-primary"
              disabled={loading || customers.length === 0}
            >
              <Plus size={16} />
              {loading ? "Creating..." : "Create ticket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| Ticket Details Modal
|--------------------------------------------------------------------------
*/

function TicketDetailsModal({
  ticket,
  onClose,
  onUpdate,
  agents,
  saving,
}) {
  const [status, setStatus] = useState(ticket.status);
  const [priority, setPriority] = useState(ticket.priority);
  const [assignedTo, setAssignedTo] = useState(
    ticket.assignedToId ? String(ticket.assignedToId) : ""
  );

  const saveTicketChanges = async () => {
    await onUpdate(ticket.reference, {
      status: statusToApi[status],
      priority: priorityToApi[priority],
      customer_owner_id: assignedTo || null,
    });
  };

  return (
    <div className="support-modal-overlay" onMouseDown={onClose}>
      <div
        className="support-modal support-detail-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="support-modal-header">
          <div>
            <span className="support-modal-eyebrow">
              {ticket.reference}
            </span>

            <h2>{ticket.subject}</h2>

            <p>
              Created on {formatDateTime(ticket.createdAt)}
            </p>
          </div>

          <button
            className="support-icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>

        <div className="support-detail-body">
          <div className="support-conversation-column">
            <div className="support-conversation-heading">
              <div>
                <h3>
                  <MessageCircle size={16} />
                  Conversation
                </h3>

                <p>Customer request details</p>
              </div>

              <span>1 request</span>
            </div>

            <div className="support-conversation">
              <div className="support-ticket-description">
                <span>Initial request</span>
                <p>{ticket.description || "No description provided."}</p>
              </div>

              {ticket.attachment && (
                <div className="support-ticket-description">
                  <span>Attachment</span>
                  <p>
                    <a
                      href={ticket.attachment}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View attachment
                    </a>
                  </p>
                </div>
              )}
            </div>

            <div className="support-reply-box">
              <div className="support-reply-toolbar">
                <span>
                  <StickyNote size={14} />
                  Conversation
                </span>

                <span>Messaging API not configured</span>
              </div>

              <textarea
                value=""
                readOnly
                placeholder="Customer replies and internal notes will be available when the messaging API is implemented."
                rows="3"
                disabled
              />

              <div className="support-reply-footer">
                <span>
                  <ShieldCheck size={14} />
                  Messages are not yet stored by the backend.
                </span>

                <button
                  className="support-btn-primary"
                  disabled
                  title="Messaging API is not available yet"
                >
                  <Send size={14} />
                  Send
                </button>
              </div>
            </div>
          </div>

          <aside className="support-ticket-sidebar">
            <div className="support-sidebar-section">
              <h3>Ticket properties</h3>

              <label className="support-property-field">
                <span>Status</span>

                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {ticketStatuses.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="support-property-field">
                <span>Priority</span>

                <select
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                >
                  {priorities.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="support-property-field">
                <span>Assigned agent</span>

                <select
                  value={assignedTo}
                  onChange={(event) => setAssignedTo(event.target.value)}
                >
                  <option value="">Unassigned</option>

                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {getAgentName(agent)}
                    </option>
                  ))}
                </select>
              </label>

              <button
                className="support-save-properties"
                onClick={saveTicketChanges}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>

            <div className="support-sidebar-section">
              <h3>Customer information</h3>

              <div className="support-customer-profile">
                <div className="support-customer-avatar">
                  {getInitials(ticket.customer)}
                </div>

                <div>
                  <strong>{ticket.customer}</strong>
                  <span>{ticket.email}</span>
                </div>
              </div>
            </div>

            <div className="support-sidebar-section">
              <h3>Related shipment</h3>

              {ticket.shipmentId !== "—" && ticket.shipmentId ? (
                <div className="support-related-shipment">
                  <div>
                    <Package size={16} />
                    <strong>{ticket.shipmentId}</strong>
                  </div>

                  <span>
                    Tracking: {ticket.trackingNumber || "—"}
                  </span>

                  <span>
                    Carrier: {ticket.carrier || "—"}
                  </span>
                </div>
              ) : (
                <p className="support-no-shipment">
                  No shipment linked to this ticket.
                </p>
              )}
            </div>

            <div className="support-sidebar-section support-sidebar-meta">
              <div>
                <span>Category</span>
                <strong>{ticket.category}</strong>
              </div>

              <div>
                <span>Last updated</span>
                <strong>{formatDate(ticket.updatedAt)}</strong>
              </div>
            </div>
          </aside>
        </div>

        <div className="support-modal-footer">
          <span>
            <Clock size={14} />
            Last updated {formatDateTime(ticket.updatedAt)}
          </span>

          <button
            className="support-btn-secondary"
            onClick={onClose}
          >
            Close ticket view
          </button>
        </div>
      </div>
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| Main Component
|--------------------------------------------------------------------------
*/

export default function SupportTickets() {
  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [statistics, setStatistics] = useState({
    total: 0,
    open: 0,
    waiting: 0,
    urgent: 0,
    resolved: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [priorityFilter, setPriorityFilter] = useState("All Priorities");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [assigneeFilter, setAssigneeFilter] = useState("All Agents");

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [lastUpdated, setLastUpdated] = useState(null);

  const itemsPerPage = 6;

  /*
  |--------------------------------------------------------------------------
  | Load API data
  |--------------------------------------------------------------------------
  */

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        ticketsResponse,
        statisticsResponse,
        agentsResponse,
        customersResponse,
      ] = await Promise.all([
        getSupportTickets(),
        getSupportTicketStatistics(),
        getSupportAgents(),
        getSupportCustomers(),
      ]);

      const normalizedTickets = getCollection(ticketsResponse)
        .map(normalizeTicket);

      setTickets(normalizedTickets);
      setAgents(getCollection(agentsResponse));
      setCustomers(getCollection(customersResponse));

      setStatistics({
        total: Number(statisticsResponse?.total ?? normalizedTickets.length),
        open: Number(statisticsResponse?.open ?? 0),
        waiting: Number(statisticsResponse?.waiting ?? 0),
        urgent: Number(statisticsResponse?.urgent ?? 0),
        resolved: Number(statisticsResponse?.resolved ?? 0),
      });

      setLastUpdated(new Date());
    } catch (err) {
      console.error("Support tickets loading error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load support tickets. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Search and filters
  |--------------------------------------------------------------------------
  */

  const filteredTickets = useMemo(() => {
    const query = search.toLowerCase().trim();

    return tickets.filter((ticket) => {
      const matchesSearch =
        !query ||
        ticket.reference.toLowerCase().includes(query) ||
        ticket.subject.toLowerCase().includes(query) ||
        ticket.customer.toLowerCase().includes(query) ||
        (ticket.trackingNumber || "").toLowerCase().includes(query) ||
        (ticket.shipmentId || "").toLowerCase().includes(query);

      return (
        matchesSearch &&
        (statusFilter === "All Statuses" ||
          ticket.status === statusFilter) &&
        (priorityFilter === "All Priorities" ||
          ticket.priority === priorityFilter) &&
        (categoryFilter === "All Categories" ||
          ticket.category === categoryFilter) &&
        (assigneeFilter === "All Agents" ||
          String(ticket.assignedToId || "") === assigneeFilter)
      );
    });
  }, [
    tickets,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    assigneeFilter,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTickets.length / itemsPerPage)
  );

  const paginatedTickets = filteredTickets.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  /*
  |--------------------------------------------------------------------------
  | Reset filters
  |--------------------------------------------------------------------------
  */

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All Statuses");
    setPriorityFilter("All Priorities");
    setCategoryFilter("All Categories");
    setAssigneeFilter("All Agents");
    setCurrentPage(1);
  };

  const hasActiveFilters =
    search ||
    statusFilter !== "All Statuses" ||
    priorityFilter !== "All Priorities" ||
    categoryFilter !== "All Categories" ||
    assigneeFilter !== "All Agents";

  /*
  |--------------------------------------------------------------------------
  | Create ticket
  |--------------------------------------------------------------------------
  */

  const handleCreateTicket = async (form) => {
    setCreating(true);
    setError("");

    try {
      await createSupportTicket(form);

      setShowCreateModal(false);
      setCurrentPage(1);
      resetFilters();

      await loadData();
    } catch (err) {
      console.error("Create ticket error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to create the ticket."
      );
    } finally {
      setCreating(false);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Open ticket details
  |--------------------------------------------------------------------------
  */

  const handleOpenTicket = async (ticket) => {
    setError("");

    try {
      const response = await getSupportTicket(ticket.reference);
      const normalizedTicket = normalizeTicket(response);

      setSelectedTicket(normalizedTicket);
    } catch (err) {
      console.error("Ticket details error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load ticket details."
      );
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Update ticket
  |--------------------------------------------------------------------------
  */

  const handleUpdateTicket = async (reference, changes) => {
    setSaving(true);
    setError("");

    try {
      await updateSupportTicket(reference, changes);

      const response = await getSupportTicket(reference);
      const updatedTicket = normalizeTicket(response);

      setTickets((current) =>
        current.map((ticket) =>
          ticket.reference === reference
            ? updatedTicket
            : ticket
        )
      );

      setSelectedTicket(updatedTicket);

      // Refresh statistics after changing ticket status or priority.
      const statsResponse = await getSupportTicketStatistics();

      setStatistics({
        total: Number(statsResponse?.total ?? tickets.length),
        open: Number(statsResponse?.open ?? 0),
        waiting: Number(statsResponse?.waiting ?? 0),
        urgent: Number(statsResponse?.urgent ?? 0),
        resolved: Number(statsResponse?.resolved ?? 0),
      });

      setLastUpdated(new Date());
    } catch (err) {
      console.error("Update ticket error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to update the ticket."
      );
    } finally {
      setSaving(false);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Render
  |--------------------------------------------------------------------------
  */

  return (
    <div className="support-page">
      <div className="support-page-header">
        <div>
          <div className="support-breadcrumb">
            <span>Management</span>
            <ChevronRight size={14} />
            <strong>Support & Ticketing</strong>
          </div>

          <h1>Support & Ticketing</h1>

          <p>
            Manage customer inquiries, shipment issues and carrier-related
            support requests.
          </p>
        </div>

        <div className="support-header-actions">
          <div className="support-updated-info">
            <span className="support-live-dot" />
            Updated{" "}
            {lastUpdated
              ? lastUpdated.toLocaleTimeString("en-GB", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "—"}
          </div>

          <button
            className="support-btn-secondary"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          <button
            className="support-btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus size={16} />
            Create ticket
          </button>
        </div>
      </div>

      {error && (
        <div className="support-error-message" role="alert">
          <AlertTriangle size={16} />
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}

      <div className="support-stats-grid">
        <div className="support-stat-card">
          <div className="support-stat-top">
            <span className="support-stat-icon orange">
              <MessageSquare size={19} />
            </span>
            <span className="support-stat-label">Total tickets</span>
          </div>

          <strong className="support-stat-value">
            {loading ? "—" : statistics.total}
          </strong>

          <span className="support-stat-caption">
            All registered support requests
          </span>
        </div>

        <div className="support-stat-card">
          <div className="support-stat-top">
            <span className="support-stat-icon blue">
              <Headphones size={19} />
            </span>
            <span className="support-stat-label">Active tickets</span>
          </div>

          <strong className="support-stat-value">
            {loading ? "—" : statistics.open}
          </strong>

          <span className="support-stat-caption">
            Open and in progress
          </span>
        </div>

        <div className="support-stat-card">
          <div className="support-stat-top">
            <span className="support-stat-icon amber">
              <Clock size={19} />
            </span>
            <span className="support-stat-label">Waiting response</span>
          </div>

          <strong className="support-stat-value">
            {loading ? "—" : statistics.waiting}
          </strong>

          <span className="support-stat-caption">
            Waiting for customer
          </span>
        </div>

        <div className="support-stat-card">
          <div className="support-stat-top">
            <span className="support-stat-icon red">
              <AlertTriangle size={19} />
            </span>
            <span className="support-stat-label">Urgent tickets</span>
          </div>

          <strong className="support-stat-value">
            {loading ? "—" : statistics.urgent}
          </strong>

          <span className="support-stat-caption">
            Urgent tickets not yet resolved
          </span>
        </div>
      </div>

      <div className="support-secondary-stats">
        <div>
          <span className="support-secondary-icon green">
            <CheckCircle2 size={17} />
          </span>

          <span>
            <strong>{loading ? "—" : statistics.resolved}</strong>
            {" "}Resolved / closed tickets
          </span>
        </div>

        <div>
          <span className="support-secondary-icon orange">
            <UserRound size={17} />
          </span>

          <span>
            <strong>{agents.length}</strong>
            {" "}Support agents
          </span>
        </div>

        <div>
          <span className="support-secondary-icon blue">
            <ShieldCheck size={17} />
          </span>

          <span>
            Internal notes are private to support staff
          </span>
        </div>
      </div>

      <div className="support-table-card">
        <div className="support-table-heading">
          <div>
            <div className="support-table-title-row">
              <h2>All support tickets</h2>

              <span className="support-count-pill">
                {filteredTickets.length} tickets
              </span>
            </div>

            <p>
              Review, assign and respond to customer and carrier support
              requests.
            </p>
          </div>
        </div>

        <div className="support-toolbar">
          <div className="support-search-box">
            <Search size={17} />

            <input
              placeholder="Search ticket ID, subject, customer, tracking..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
            />

            {search && (
              <button onClick={() => setSearch("")}>
                <X size={14} />
              </button>
            )}
          </div>

          <div className="support-filters">
            <div className="support-filter-select-wrap">
              <Filter size={14} />

              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setCurrentPage(1);
                }}
              >
                <option>All Statuses</option>

                {ticketStatuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </div>

            <select
              className="support-filter-select"
              value={priorityFilter}
              onChange={(event) => {
                setPriorityFilter(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option>All Priorities</option>

              {priorities.map((priority) => (
                <option key={priority}>{priority}</option>
              ))}
            </select>

            <select
              className="support-filter-select"
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option>All Categories</option>

              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>

            <select
              className="support-filter-select"
              value={assigneeFilter}
              onChange={(event) => {
                setAssigneeFilter(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option>All Agents</option>

              {agents.map((agent) => (
                <option key={agent.id} value={String(agent.id)}>
                  {getAgentName(agent)}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                className="support-reset-btn"
                onClick={resetFilters}
              >
                <RotateCcw size={14} />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="support-table-wrap">
          <table className="support-table">
            <thead>
              <tr>
                <th>TICKET</th>
                <th>CUSTOMER</th>
                <th>CATEGORY</th>
                <th>PRIORITY</th>
                <th>STATUS</th>
                <th>ASSIGNED TO</th>
                <th>LAST UPDATE</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8">
                    <div className="support-empty-state">
                      <RefreshCw size={22} />
                      <strong>Loading tickets...</strong>
                      <p>Please wait while we retrieve support tickets.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                <>
                  {paginatedTickets.map((ticket) => (
                    <tr key={ticket.reference}>
                      <td>
                        <div className="support-ticket-id-cell">
                          <strong>{ticket.reference}</strong>
                          <span>{ticket.subject}</span>

                          {ticket.shipmentId !== "—" && (
                            <small>{ticket.shipmentId}</small>
                          )}
                        </div>
                      </td>

                      <td>
                        <div className="support-customer-cell">
                          <strong>{ticket.customer}</strong>
                          <span>{ticket.email}</span>
                        </div>
                      </td>

                      <td>
                        <span className="support-category-label">
                          <Tag size={13} />
                          {ticket.category}
                        </span>
                      </td>

                      <td>
                        <PriorityBadge priority={ticket.priority} />
                      </td>

                      <td>
                        <StatusBadge status={ticket.status} />
                      </td>

                      <td>
                        <div className="support-assignee-cell">
                          <span className="support-assignee-avatar">
                            {ticket.assignedTo === "Unassigned"
                              ? "—"
                              : getInitials(ticket.assignedTo)}
                          </span>

                          <span>{ticket.assignedTo}</span>
                        </div>
                      </td>

                      <td>
                        <div className="support-date-cell">
                          <strong>{formatDate(ticket.updatedAt)}</strong>

                          <span>
                            {ticket.updatedAt
                              ? new Date(ticket.updatedAt).toLocaleTimeString(
                                  "en-GB",
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )
                              : "—"}
                          </span>
                        </div>
                      </td>

                      <td>
                        <button
                          className="support-view-btn"
                          onClick={() => handleOpenTicket(ticket)}
                          title="View ticket"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {paginatedTickets.length === 0 && (
                    <tr>
                      <td colSpan="8">
                        <div className="support-empty-state">
                          <div>
                            <MessageSquare size={24} />
                          </div>

                          <strong>No tickets found</strong>

                          <p>
                            Try changing your search or filters.
                          </p>

                          <button onClick={resetFilters}>
                            Clear filters
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="support-pagination">
          <span>
            Showing{" "}
            <strong>
              {filteredTickets.length
                ? (currentPage - 1) * itemsPerPage + 1
                : 0}
            </strong>
            {" "}to{" "}
            <strong>
              {Math.min(
                currentPage * itemsPerPage,
                filteredTickets.length
              )}
            </strong>
            {" "}of{" "}
            <strong>{filteredTickets.length}</strong>
            {" "}tickets
          </span>

          <div className="support-pagination-actions">
            <button
              disabled={currentPage === 1}
              onClick={() =>
                setCurrentPage((page) => Math.max(1, page - 1))
              }
            >
              <ChevronLeft size={17} />
            </button>

            <span>
              Page {currentPage} of {totalPages}
            </span>

            <button
              disabled={currentPage >= totalPages}
              onClick={() =>
                setCurrentPage((page) =>
                  Math.min(totalPages, page + 1)
                )
              }
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      <div className="support-footnote">
        <ShieldCheck size={15} />

        <span>
          Ticket information and updates are synchronized with the X10
          Shipping backend. Conversation messaging and internal notes
          require a dedicated backend endpoint.
        </span>
      </div>

      {showCreateModal && (
        <CreateTicketModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateTicket}
          customers={customers}
          loading={creating}
        />
      )}

      {selectedTicket && (
        <TicketDetailsModal
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onUpdate={handleUpdateTicket}
          agents={agents}
          saving={saving}
        />
      )}
    </div>
  );
}
