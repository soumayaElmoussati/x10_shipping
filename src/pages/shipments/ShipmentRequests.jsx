import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search, Filter, RefreshCw, Plus, Package, Truck,
  Clock, CheckCircle2, AlertCircle, MapPin, Calendar,
  ArrowUpRight, Eye, MoreHorizontal, X, ChevronLeft,
  ChevronRight, Weight, User, Phone, Mail, Box,
  ArrowRight, Building2, ClipboardList, Send,
  Globe2, History, Check, RotateCcw, FileText
} from "lucide-react";
import {
  getShipmentRequests,
  getShipmentRequestStats,
  getAssignableCarriers,
  assignCarrierToRequest,
} from "../../services/shipmentRequestService";
import "./ShipmentRequests.css";

const statusOptions = ["New Request", "Assigned"];

const statusClass = (status) => {
  const map = {
    "New Request": "new",
    "Under Review": "review",
    "Ready for Assignment": "ready",
    Assigned: "assigned",
    "Pickup Scheduled": "scheduled",
    "Picked Up": "picked",
    "In Transit": "transit",
    Delivered: "delivered",
    Cancelled: "cancelled",
  };
  return map[status] || "review";
};

function StatusBadge({ status }) {
  return (
    <span className={`shipment-status status-${statusClass(status)}`}>
      <span className="status-dot" />
      {status}
    </span>
  );
}

function ShipmentRequests() {
  const [shipments, setShipments] = useState([]);
  const [apiStats, setApiStats] = useState(null);
  const [carriers, setCarriers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [countryFilter, setCountryFilter] = useState("All Countries");
  const [serviceFilter, setServiceFilter] = useState("All Services");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const [requests, statsData, carrierList] = await Promise.all([
        getShipmentRequests(),
        getShipmentRequestStats(),
        getAssignableCarriers(),
      ]);

      setShipments(requests);
      setApiStats(statsData);
      setCarriers(carrierList);
    } catch (error) {
      setLoadError(
        error.response?.data?.message ||
          "Unable to load shipment requests. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const [selectedShipment, setSelectedShipment] = useState(null);
  const [showAssignment, setShowAssignment] = useState(false);
  const [selectedCarrier, setSelectedCarrier] = useState("");
  const [assignmentError, setAssignmentError] = useState("");
  const [menuId, setMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  // The action menu is positioned with fixed coordinates so it is never
  // clipped by the scrollable table container.
  const toggleMenu = (event, shipmentId) => {
    if (menuId === shipmentId) {
      setMenuId(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 175;
    const menuHeight = 100;
    const openUp = window.innerHeight - rect.bottom < menuHeight + 12;

    setMenuPosition({
      top: openUp ? rect.top - menuHeight - 5 : rect.bottom + 5,
      left: Math.max(8, rect.right - menuWidth),
    });
    setMenuId(shipmentId);
  };

  useEffect(() => {
    if (!menuId) return undefined;

    const close = () => setMenuId(null);

    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("click", close);

    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("click", close);
    };
  }, [menuId]);

  const filteredShipments = useMemo(() => {
    return shipments.filter((shipment) => {
      const query = search.toLowerCase();

      const matchesSearch =
        shipment.id.toLowerCase().includes(query) ||
        shipment.customer.toLowerCase().includes(query) ||
        shipment.destination.toLowerCase().includes(query) ||
        shipment.origin.toLowerCase().includes(query) ||
        (shipment.trackingNumber || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All Statuses" ||
        shipment.status === statusFilter;

      const matchesCountry =
        countryFilter === "All Countries" ||
        shipment.destinationCountry === countryFilter;

      const matchesService =
        serviceFilter === "All Services" ||
        shipment.service === serviceFilter;

      return matchesSearch && matchesStatus && matchesCountry && matchesService;
    });
  }, [shipments, search, statusFilter, countryFilter, serviceFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredShipments.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedShipments = filteredShipments.slice(
    startIndex,
    startIndex + pageSize
  );

  const stats = [
    {
      label: "Total Requests",
      value: apiStats?.total ?? shipments.length,
      icon: Package,
      color: "orange",
      description: "All shipment requests",
    },
    {
      label: "New Requests",
      value: apiStats?.new_request ?? 0,
      icon: Clock,
      color: "blue",
      description: "Awaiting carrier selection",
    },
    {
      label: "Assigned",
      value: apiStats?.assigned ?? 0,
      icon: Truck,
      color: "purple",
      description: "Carrier selected",
    },
    {
      label: "Express Requests",
      value: apiStats?.express ?? 0,
      icon: Globe2,
      color: "green",
      description: "Priority delivery service",
    },
  ];

  const openAssignment = (shipment) => {
    setSelectedShipment(shipment);
    setSelectedCarrier("");
    setAssignmentError("");
    setShowAssignment(true);
    setMenuId(null);
  };

  const assignCarrier = async () => {
    if (!selectedCarrier || !selectedShipment) {
      setAssignmentError("Please select a carrier before continuing.");
      return;
    }

    setAssigning(true);
    setAssignmentError("");

    try {
      const updatedShipment = await assignCarrierToRequest(
        selectedShipment.id,
        selectedCarrier
      );

      setShipments((prev) =>
        prev.map((shipment) =>
          shipment.id === updatedShipment.id ? updatedShipment : shipment
        )
      );

      // Refresh the counters shown in the cards.
      getShipmentRequestStats().then(setApiStats).catch(() => {});

      setShowAssignment(false);
      setSelectedShipment(null);
    } catch (error) {
      const data = error.response?.data;

      setAssignmentError(
        data?.errors
          ? Object.values(data.errors).flat()[0]
          : data?.message || "Unable to assign the carrier. Please try again."
      );
    } finally {
      setAssigning(false);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All Statuses");
    setCountryFilter("All Countries");
    setServiceFilter("All Services");
    setCurrentPage(1);
  };

  const closeDetails = () => setSelectedShipment(null);

  return (
    <div className="shipment-page">
      {/* PAGE HEADER */}
      <div className="shipment-page-heading">
        <div>
          <div className="shipment-breadcrumb">
            Operations <ArrowRight size={12} /> Shipments
            <ArrowRight size={12} /> <strong>Requests</strong>
          </div>
          <h1>Shipment Requests</h1>
          <p>
            Manage incoming shipments, review customer requests and assign
            the right delivery partner.
          </p>
        </div>

        <div className="shipment-heading-actions">
          <button
            className="shipment-btn-secondary"
            onClick={() => {
              loadData();
              resetFilters();
            }}
            disabled={loading}
          >
            <RefreshCw size={15} /> {loading ? "Loading..." : "Refresh"}
          </button>
          <button
            className="shipment-btn-primary"
            onClick={() => alert("Connect this action to your shipment creation form.")}
          >
            <Plus size={16} /> New Shipment
          </button>
        </div>
      </div>

      {loadError && (
        <div className="shipment-assignment-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={15} />
          {loadError}
          <button
            className="shipment-btn-secondary"
            style={{ marginLeft: "auto" }}
            onClick={loadData}
          >
            Try again
          </button>
        </div>
      )}

      {/* STATS */}
      <div className="shipment-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="shipment-stat-card" key={stat.label}>
              <div className="shipment-stat-top">
                <div className={`shipment-stat-icon ${stat.color}`}>
                  <Icon size={20} />
                </div>
                <span className="shipment-stat-period">Live overview</span>
              </div>
              <span className="shipment-stat-label">{stat.label}</span>
              <strong className="shipment-stat-number">{stat.value}</strong>
              <span className="shipment-stat-caption">{stat.description}</span>
            </div>
          );
        })}
      </div>

      {/* MAIN TABLE */}
      <div className="shipment-table-card">
        <div className="shipment-table-header">
          <div>
            <h3>All Shipment Requests</h3>
            <p>Review and manage customer shipping requests.</p>
          </div>
          <span className="shipment-total-pill">
            {filteredShipments.length} Requests
          </span>
        </div>

        {/* FILTERS */}
        <div className="shipment-toolbar">
          <div className="shipment-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search reference, customer, destination..."
            />
            {search && (
              <button onClick={() => setSearch("")}>
                <X size={14} />
              </button>
            )}
          </div>

          <div className="shipment-filter-group">
            <div className="shipment-filter-select">
              <Filter size={14} />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option>All Statuses</option>
                {statusOptions.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="shipment-filter-select">
              <Globe2 size={14} />
              <select
                value={countryFilter}
                onChange={(e) => {
                  setCountryFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option>All Countries</option>
                {[
                  "Saudi Arabia",
                  "Qatar",
                  "Kuwait",
                  "Bahrain",
                  "Oman",
                  "UAE",
                ].map((country) => (
                  <option key={country}>{country}</option>
                ))}
              </select>
            </div>

            <div className="shipment-filter-select">
              <Truck size={14} />
              <select
                value={serviceFilter}
                onChange={(e) => {
                  setServiceFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option>All Services</option>
                <option>Express</option>
                <option>Standard</option>
              </select>
            </div>

            <button
              className="shipment-reset-btn"
              onClick={resetFilters}
              title="Reset filters"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>

        {/* TABLE */}
        <div className="shipment-table-responsive">
          <table className="shipment-table">
            <thead>
              <tr>
                <th>SHIPMENT / CUSTOMER</th>
                <th>ROUTE</th>
                <th>PACKAGE</th>
                <th>SERVICE</th>
                <th>REQUEST DATE</th>
                <th>CARRIER</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {paginatedShipments.map((shipment) => (
                <tr key={shipment.id}>
                  <td>
                    <div className="shipment-identity">
                      <div className="shipment-avatar">
                        <Package size={17} />
                      </div>
                      <div className="shipment-identity-info">
                        <strong>{shipment.id}</strong>
                        <span>{shipment.customer}</span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="shipment-route">
                      <strong>{shipment.origin}</strong>
                      <ArrowRight size={13} />
                      <strong>{shipment.destination}</strong>
                      <small>{shipment.destinationCountry}</small>
                    </div>
                  </td>

                  <td>
                    <div className="shipment-package">
                      <strong>{shipment.type}</strong>
                      <span>{shipment.weight} · {shipment.paymentResponsibility} pays</span>
                    </div>
                  </td>

                  <td>
                    <span className={`shipment-service ${shipment.service.toLowerCase()}`}>
                      {shipment.service}
                    </span>
                  </td>

                  <td>
                    <span className="shipment-date">
                      <Calendar size={13} />
                      {shipment.date}
                    </span>
                  </td>

                  <td>
                    {shipment.carrier ? (
                      <span className="shipment-carrier">
                        <Truck size={14} /> {shipment.carrier}
                      </span>
                    ) : (
                      <span className="shipment-no-carrier">Not assigned</span>
                    )}
                  </td>

                  <td>
                    <StatusBadge status={shipment.status} />
                  </td>

                  <td>
                    <div className="shipment-actions">
                      <button
                        className="shipment-action-icon"
                        title="View details"
                        onClick={() => setSelectedShipment(shipment)}
                      >
                        <Eye size={15} />
                      </button>

                      <div className="shipment-menu-wrapper">
                        <button
                          className="shipment-action-icon"
                          title="More actions"
                          onClick={(event) => {
                            event.stopPropagation();
                            toggleMenu(event, shipment.id);
                          }}
                        >
                          <MoreHorizontal size={17} />
                        </button>

                        {menuId === shipment.id && (
                          <div
                            className="shipment-action-menu"
                            style={{
                              position: "fixed",
                              top: menuPosition.top,
                              left: menuPosition.left,
                              right: "auto",
                              zIndex: 1000,
                            }}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <button
                              onClick={() => {
                                setSelectedShipment(shipment);
                                setMenuId(null);
                              }}
                            >
                              <Eye size={14} /> View details
                            </button>

                            {shipment.status === "New Request" && (
                              <button onClick={() => openAssignment(shipment)}>
                                <Truck size={14} /> Assign carrier
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {loading && (
            <div className="shipment-empty">
              <RefreshCw size={30} />
              <strong>Loading shipment requests...</strong>
            </div>
          )}

          {!loading && paginatedShipments.length === 0 && (
            <div className="shipment-empty">
              <Package size={34} />
              <strong>No shipment requests found</strong>
              <p>Try changing your search or filters.</p>
              <button onClick={resetFilters}>Clear filters</button>
            </div>
          )}
        </div>

        {/* PAGINATION */}
        <div className="shipment-pagination">
          <span>
            Showing <strong>{filteredShipments.length ? startIndex + 1 : 0}</strong> to{" "}
            <strong>{Math.min(startIndex + pageSize, filteredShipments.length)}</strong> of{" "}
            <strong>{filteredShipments.length}</strong> requests
          </span>

          <div className="shipment-pagination-controls">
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

      {/* SHIPMENT DETAILS MODAL */}
      {selectedShipment && (
        <div className="shipment-overlay" onClick={closeDetails}>
          <div
            className="shipment-modal shipment-details-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shipment-modal-header">
              <div>
                <span className="shipment-modal-eyebrow">SHIPMENT OVERVIEW</span>
                <h2>{selectedShipment.id}</h2>
                <p>Complete shipment request information.</p>
              </div>
              <button
                className="shipment-modal-close"
                onClick={closeDetails}
              >
                <X size={18} />
              </button>
            </div>

            <div className="shipment-details-body">
              <div className="shipment-detail-status-row">
                <StatusBadge status={selectedShipment.status} />
                <span className="shipment-detail-reference">
                  Created on {selectedShipment.date}
                </span>
              </div>

              <div className="shipment-detail-grid">
                <div className="shipment-detail-box">
                  <h3><User size={16} /> Customer Information</h3>
                  <div className="shipment-detail-line">
                    <span>Full name</span>
                    <strong>{selectedShipment.customer}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Email</span>
                    <strong>{selectedShipment.email}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Phone</span>
                    <strong>{selectedShipment.phone}</strong>
                  </div>
                </div>

                <div className="shipment-detail-box">
                  <h3><MapPin size={16} /> Delivery Route</h3>
                  <div className="shipment-detail-line">
                    <span>Origin</span>
                    <strong>{selectedShipment.origin}, {selectedShipment.originCountry}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Destination</span>
                    <strong>{selectedShipment.destination}, {selectedShipment.destinationCountry}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Pickup address</span>
                    <strong>{selectedShipment.pickupAddress}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Delivery address</span>
                    <strong>{selectedShipment.deliveryAddress}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Service</span>
                    <strong>{selectedShipment.service}</strong>
                  </div>
                </div>

                <div className="shipment-detail-box">
                  <h3><Box size={16} /> Package Information</h3>
                  <div className="shipment-detail-line">
                    <span>Package type</span>
                    <strong>{selectedShipment.type}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Weight</span>
                    <strong>{selectedShipment.weight}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Dimensions</span>
                    <strong>{selectedShipment.dimensions}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Preferred pickup</span>
                    <strong>{selectedShipment.pickupDate || "—"}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Payment by</span>
                    <strong>{selectedShipment.paymentResponsibility}</strong>
                  </div>
                </div>

                <div className="shipment-detail-box">
                  <h3><User size={16} /> Recipient Information</h3>
                  <div className="shipment-detail-line">
                    <span>Recipient</span>
                    <strong>{selectedShipment.recipient}</strong>
                  </div>
                  <div className="shipment-detail-line">
                    <span>Phone</span>
                    <strong>{selectedShipment.recipientPhone}</strong>
                  </div>
                </div>
              </div>

              <div className="shipment-detail-box shipment-carrier-detail">
                <h3><Truck size={16} /> Carrier Assignment</h3>
                <div className="shipment-detail-line">
                  <span>Selected carrier</span>
                  <strong>{selectedShipment.carrier || "Not assigned yet"}</strong>
                </div>
                <div className="shipment-detail-line">
                  <span>Tracking number</span>
                  <strong>{selectedShipment.trackingNumber || "Not available"}</strong>
                </div>
                <div className="shipment-detail-line">
                  <span>Assigned on</span>
                  <strong>{selectedShipment.assignedAt || "Not available"}</strong>
                </div>
              </div>

              <div className="shipment-detail-box shipment-description">
                <h3><FileText size={16} /> Package Description</h3>
                <p>{selectedShipment.description}</p>
              </div>
            </div>

            <div className="shipment-modal-footer">
              <button className="shipment-btn-secondary" onClick={closeDetails}>
                Close
              </button>

              {!selectedShipment.carrier &&
                selectedShipment.status === "New Request" && (
                  <button
                    className="shipment-btn-primary"
                    onClick={() => openAssignment(selectedShipment)}
                  >
                    <Truck size={15} /> Assign Carrier
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* CARRIER ASSIGNMENT MODAL */}
      {showAssignment && selectedShipment && (
        <div
          className="shipment-overlay"
          onClick={() => setShowAssignment(false)}
        >
          <div
            className="shipment-modal shipment-assignment-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shipment-modal-header">
              <div>
                <span className="shipment-modal-eyebrow">CARRIER MANAGEMENT</span>
                <h2>Assign Delivery Partner</h2>
                <p>Select the most suitable carrier for this shipment.</p>
              </div>
              <button
                className="shipment-modal-close"
                onClick={() => setShowAssignment(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="shipment-assignment-content">
              <div className="shipment-assignment-summary">
                <div className="shipment-assignment-package">
                  <Package size={20} />
                </div>
                <div>
                  <strong>{selectedShipment.id}</strong>
                  <span>
                    {selectedShipment.origin} → {selectedShipment.destination},{" "}
                    {selectedShipment.destinationCountry}
                  </span>
                </div>
                <strong>{selectedShipment.weight}</strong>
              </div>

              <div className="shipment-assignment-section">
                <h3>Available Delivery Partners</h3>
                <p>
                  Select the carrier that will handle this shipment request.
                </p>
              </div>

              <div className="shipment-carrier-list">
                {carriers.map((carrier) => (
                    <button
                      key={carrier.id}
                      className={`shipment-carrier-option ${
                        selectedCarrier === carrier.id ? "selected" : ""
                      }`}
                      onClick={() => {
                        setSelectedCarrier(carrier.id);
                        setAssignmentError("");
                      }}
                    >
                      <div className={`shipment-carrier-logo ${carrier.id}`}>
                        {carrier.logo}
                      </div>

                      <div className="shipment-carrier-info">
                        <strong>{carrier.name}</strong>
                        <span>{carrier.description}</span>
                        <small>{carrier.coverage.join(", ")}</small>
                      </div>

                      <div className="shipment-carrier-price">
                        <strong>{carrier.type || "Carrier"}</strong>
                        <span>{carrier.services.join(" / ")}</span>
                      </div>

                      <div className="shipment-carrier-check">
                        {selectedCarrier === carrier.id && <Check size={15} />}
                      </div>
                    </button>
                ))}

                {carriers.length === 0 && (
                  <div className="shipment-no-carriers">
                    <AlertCircle size={22} />
                    <strong>No active carrier available</strong>
                    <span>
                      Add or activate a carrier in Carrier Management first.
                    </span>
                  </div>
                )}
              </div>

              {assignmentError && (
                <div className="shipment-assignment-error">
                  <AlertCircle size={15} />
                  {assignmentError}
                </div>
              )}

              <div className="shipment-assignment-warning">
                <AlertCircle size={16} />
                <span>
                  In production, confirmation will send the shipment data to
                  the selected carrier API. The carrier must confirm the
                  booking before the shipment is considered successfully
                  assigned.
                </span>
              </div>
            </div>

            <div className="shipment-modal-footer">
              <button
                className="shipment-btn-secondary"
                onClick={() => setShowAssignment(false)}
              >
                Cancel
              </button>
              <button
                className="shipment-btn-primary"
                onClick={assignCarrier}
                disabled={!selectedCarrier || assigning}
              >
                <Send size={15} />{" "}
                {assigning ? "Assigning..." : "Confirm Assignment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ShipmentRequests;