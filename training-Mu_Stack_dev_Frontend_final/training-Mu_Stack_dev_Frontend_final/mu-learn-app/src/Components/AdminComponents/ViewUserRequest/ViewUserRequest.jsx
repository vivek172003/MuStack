import React, { useEffect, useState, useCallback, useMemo } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useSelector, useDispatch } from "react-redux";
import RequestsTable from "./RequestsTable";
import DeclineModal from "./DeclineModal";
import SearchBar from "./SearchBar";
import Loader from "../../Loader/Loader";
import Pagination from "../../Paging/Pagination/Pagination";
import {
  loadInitialData,
  approveRequest,
  declineRequest,
  refreshData,
  changePage,
  searchRequestsAction,
} from "./employeeActions";
import {
  selectPendingRequests,
  selectDeclinedRequests,
  selectRoles,
  selectIsLoading,
  selectError,
  selectPendingPagination,
  selectDeclinedPagination,
  setError,
  selectPreSearchState,
  restorePreSearchState,
} from "../../../redux/requestEmpSlice";

import { validateForumText1 } from "../../../inputvalidation";

const ViewUserRequest = () => {
  const dispatch = useDispatch();

  // Use selectors instead of direct state access
  const pendingRequests = useSelector(selectPendingRequests);
  const declinedRequests = useSelector(selectDeclinedRequests);
  const roles = useSelector(selectRoles);
  const isLoading = useSelector(selectIsLoading);
  const error = useSelector(selectError);
  const pendingPagination = useSelector(selectPendingPagination);
  const declinedPagination = useSelector(selectDeclinedPagination);
  const sessionID = useSelector((state) => state.auth.user?.sessionID);
  const preSearchState = useSelector(selectPreSearchState) || {
    type: "pending",
    page: 1,
    items: [],
  };
  // Component state
  const [selectedRoles, setSelectedRoles] = useState({});
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [activeView, setActiveView] = useState("pending"); // "pending" or "declined"
  const [processingRequestIds, setProcessingRequestIds] = useState([]);
  const [dataRefreshNeeded, setDataRefreshNeeded] = useState(false);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchField, setSearchField] = useState("employeeName");

  // Define currentPagination based on active view (not a hook)
  const currentPagination =
    activeView === "pending" ? pendingPagination : declinedPagination;

  const title =
    activeView === "pending"
      ? "User Requests Pending"
      : "User Requests Rejected";

  // Initial data loading effect
  useEffect(() => {
    const loadData = () => {
      try {
        dispatch(
          loadInitialData(
            sessionID,
            activeView,
            currentPagination.currentPage,
            currentPagination.itemsPerPage
          )
        );
        setDataRefreshNeeded(false);
      } catch (error) {
        toast.error(`Error: ${error.message}`);
      }
    };

    loadData();
  }, [dispatch, sessionID, activeView, dataRefreshNeeded]);

  // Debug logging for pagination state changes
  useEffect(() => {
    console.log(`Current pagination state for ${activeView}:`, {
      currentPage: currentPagination.currentPage,
      totalPages: currentPagination.totalPages,
    });
  }, [currentPagination, activeView]);

  // Updated useEffect that won't cause an infinite loop
  useEffect(() => {
    const requests =
      activeView === "pending" ? pendingRequests : declinedRequests;

    if (Array.isArray(requests) && requests.length > 0) {
      // Use functional update to avoid dependency on selectedRoles
      setSelectedRoles((prevSelectedRoles) => {
        const newRoles = { ...prevSelectedRoles };
        let hasChanges = false;

        requests.forEach((request) => {
          if (request?.userRequestID && !newRoles[request.userRequestID]) {
            newRoles[request.userRequestID] = "";
            hasChanges = true;
          }
        });

        // Only return a new object if there were changes
        return hasChanges ? newRoles : prevSelectedRoles;
      });
    }
  }, [pendingRequests, declinedRequests, activeView]); // Removed selectedRoles dependency

  // Update the clear search function to use cached data from selectors
  const clearSearchAndReturnToFirstPage = useCallback(() => {
    // Turn off search mode and clear search term
    setIsSearchMode(false);
    setSearchTerm("");

    // Clear any error state
    dispatch(setError(null));

    // Restore the state from before search was performed
    dispatch(restorePreSearchState());

    // No need to make an API call - we're restoring the exact state from before
    console.log(
      `Restored pre-search state for ${preSearchState.type} page ${preSearchState.page}`
    );
  }, [dispatch, preSearchState.page, preSearchState.type]);

  //search
  const handleSearch = useCallback(
    async (term, field) => {
      try {
        if (!term || term.trim() === "") {
          // If search term is empty and we're in search mode, reset to normal mode
          if (isSearchMode) {
            clearSearchAndReturnToFirstPage();
          }
          return;
        }

        // Set search mode and save search term
        setIsSearchMode(true);
        setSearchTerm(term);

        console.log(`Starting search for "${term}" in field "${field}"`);

        // Perform search using current page
        const searchFields = [field];
        const result = dispatch(
          searchRequestsAction(
            term,
            searchFields,
            activeView,
            null, // Pass null to maintain current page
            currentPagination.itemsPerPage
          )
        );

        if (!result.success) {
          toast.error(
            `Search failed: ${result.error?.message || "Unknown error"}`
          );
        } else {
          console.log(
            `Search completed successfully, found ${
              result.data?.items?.length || 0
            } items`
          );
        }
      } catch (error) {
        console.error("Error in handleSearch:", error);
        toast.error(`Search error: ${error.message || "Unknown error"}`);
        setIsSearchMode(false);
      }
    },
    [
      activeView,
      clearSearchAndReturnToFirstPage,
      currentPagination.itemsPerPage,
      dispatch,
      isSearchMode,
    ]
  );

  // Filtered requests based on search term
  const filteredRequests = useMemo(() => {
    const requests =
      activeView === "pending" ? pendingRequests : declinedRequests;

    if (!Array.isArray(requests) || !searchTerm.trim()) {
      return requests || [];
    }

    return requests.filter((request) => {
      const fieldValue = String(request[searchField] || "").toLowerCase();
      return fieldValue.includes(searchTerm.toLowerCase());
    });
  }, [activeView, pendingRequests, declinedRequests, searchTerm, searchField]);

  // Update handlePageChange to work with search mode
  const handlePageChange = useCallback(
    (page) => {
      console.log(
        `Attempting to change to page ${page} from ${currentPagination.currentPage}`
      );

      if (currentPagination.currentPage === page) {
        console.log("Already on this page, returning early");
        return;
      }

      const type = activeView === "pending" ? "pending" : "declined";

      // Check if we're in search mode
      if (isSearchMode && searchTerm) {
        // Search again but for the requested page
        const searchFields = [searchField]; // Use the current search field
        dispatch(
          searchRequestsAction(
            searchTerm,
            searchFields,
            activeView,
            page,
            currentPagination.itemsPerPage
          )
        ).catch((error) => {
          toast.error(
            `Failed to load search results page ${page}: ${error.message}`
          );
        });
      } else {
        // Normal pagination
        dispatch(changePage(type, page)).catch((error) => {
          toast.error(`Failed to load page ${page}: ${error.message}`);
        });
      }
    },
    [
      activeView,
      currentPagination.currentPage,
      currentPagination.itemsPerPage,
      dispatch,
      isSearchMode,
      searchField,
      searchTerm,
    ]
  );

  // Update the view toggle to reset search mode
  const handleViewToggle = useCallback(
    (view) => {
      if (view === activeView) return;

      // Reset search state when changing views
      setIsSearchMode(false);
      setSearchTerm("");
      setActiveView(view);
    },
    [activeView]
  );

  const handleRoleChange = useCallback((id, roleName) => {
    if (!id) {
      console.error("Invalid request ID provided to handleRoleChange");
      return;
    }

    setSelectedRoles((prev) => ({
      ...prev,
      [id]: roleName,
    }));
  }, []);

  const handleApprove = useCallback(
    async (id) => {
      if (!id) {
        toast.error("Error: Invalid request ID");
        return;
      }

      if (!selectedRoles[id]) {
        toast.error("Please select a role before approving");
        return;
      }

      setProcessingRequestIds((prev) => [...prev, id]);

      try {
        const currentAdminId = sessionStorage.getItem("adminId") || 1;

        const approvalData = {
          userRequestID: id,
          roleName: selectedRoles[id],
          actionTakerID: currentAdminId,
        };

        dispatch(approveRequest(approvalData));

        if (activeView === "pending") {
          toast.success("User request approved successfully!");
        } else {
          toast.success("User request re-approved successfully!");
        }
      } catch (error) {
        toast.error(`Failed to approve user request: ${error.message}`);
      } finally {
        setProcessingRequestIds((prev) =>
          prev.filter((requestId) => requestId !== id)
        );
      }
    },
    [selectedRoles, dispatch, activeView]
  );

  const openDeclineModal = useCallback((id) => {
    if (!id) {
      console.error("Invalid request ID provided to openDeclineModal");
      return;
    }

    setSelectedRequestId(id);
    setDeclineReason("");
    setShowDeclineModal(true);
  }, []);

  const closeDeclineModal = useCallback(() => {
    setShowDeclineModal(false);
    setSelectedRequestId(null);
    setDeclineReason("");
  }, []);

  const handleDeclineSubmit = useCallback(async () => {
    const { valid, message } = validateForumText1(declineReason, 5, 25);
    if (!valid) {
      toast.error(message);
      return;
    }

    if (!selectedRequestId) {
      toast.error("No request selected for declining");
      return;
    }

    const id = selectedRequestId;
    setProcessingRequestIds((prev) => [...prev, id]);

    const declineData = {
      userRequestID: id,
      requestStatusText: "rejected",
      requestStatusComment: declineReason,
    };

    try {
      dispatch(declineRequest(declineData));
      toast.success("User request declined successfully!");
      closeDeclineModal();
    } catch (error) {
      toast.error(error.message || "Failed to decline user request");
    } finally {
      setProcessingRequestIds((prev) =>
        prev.filter((requestId) => requestId !== id)
      );
    }
  }, [declineReason, selectedRequestId, dispatch, closeDeclineModal]);

  // Updated clear search function with null checks
  const clearSearchAndReturnToOriginalState = useCallback(() => {
    // Turn off search mode and clear search term
    setIsSearchMode(false);
    setSearchTerm("");

    // Clear any error state
    dispatch(setError(null));

    // Safely restore pre-search state
    dispatch(restorePreSearchState());

    toast.info(`Returned to previous data`);
  }, [dispatch]);

  const handleRefreshData = useCallback(() => {
    setDataRefreshNeeded(true);
    toast.info("Refreshing data...");

    dispatch(
      refreshData(
        activeView === "pending" ? "pendingRequests" : "declinedRequests"
      )
    )
      .then(() => {
        toast.success("Data refreshed successfully!");
      })
      .catch((error) => {
        toast.error(`Failed to refresh data: ${error.message}`);
      });
  }, [dispatch, activeView]);

  // Table column definitions
  const pendingColumns = [
    { key: "userRequestID", header: "Request ID" },
    { key: "employeeID", header: "Employee ID" },
    { key: "employeeName", header: "Employee Name" },
    { key: "email", header: "Email" },
    { key: "createdDate", header: "Requested Time" },
    { key: "roleSelector", header: "Role" },
    { key: "actions", header: "Approval" },
  ];

  const declinedColumns = [
    { key: "userRequestID", header: "Request ID" },
    { key: "employeeID", header: "Employee ID" },
    { key: "employeeName", header: "Employee Name" },
    { key: "email", header: "Email" },
    { key: "createdDate", header: "Requested Time" },
    { key: "requestStatusComment", header: "Decline Reason" },
  ];

  if (isLoading && !processingRequestIds.length) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center">
        <Loader />
      </div>
    );
  }

  if (
    error &&
    !processingRequestIds.length &&
    (!Array.isArray(pendingRequests) || !pendingRequests.length) &&
    (!Array.isArray(declinedRequests) || !declinedRequests.length)
  ) {
    return (
      <div className="container mx-auto p-4">
        <p className="text-lg text-red-600 text-center">{error}</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-3">
      <ToastContainer />
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-3xl font-bold mb-6 text-gray-400">{title}</h2>

        {/* Toggle buttons */}
        <div className="flex items-center space-x-4">
          <button
            onClick={handleRefreshData}
            className="p-2 rounded-lg font-medium bg-blue-500 text-white hover:bg-blue-600 transition"
          >
            Refresh Data
          </button>

          <div className="flex justify-center items-center space-x-4">
            <button
              onClick={() => handleViewToggle("pending")}
              className={`p-3 rounded-lg font-medium transition-all ${
                activeView === "pending"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-300 text-gray-700 hover:bg-gray-400"
              }`}
            >
              Pending Requests
            </button>
            <button
              onClick={() => handleViewToggle("declined")}
              className={`p-3 rounded-lg font-medium transition-all ${
                activeView === "declined"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-300 text-gray-700 hover:bg-gray-400"
              }`}
            >
              Rejected Requests
            </button>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <SearchBar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        searchField={searchField}
        setSearchField={setSearchField}
        onSearch={handleSearch}
        isLoading={isLoading}
      />

      {/* Add indicator for search mode */}
      {isSearchMode && searchTerm && (
        <div className="bg-purple-900/30 text-gray-200 p-2 mb-4 rounded flex justify-between items-center">
          <span>
            Showing search results for:{" "}
            <strong>&quot;{searchTerm}&quot;</strong> in field{" "}
            <strong>{searchField}</strong>
          </span>
          <button
            onClick={clearSearchAndReturnToOriginalState}
            className="text-sm bg-purple-700 px-2 py-1 rounded hover:bg-purple-600"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Table Display - Only show the appropriate table */}
      {activeView === "pending" ? (
        <>
          <RequestsTable
            requests={filteredRequests}
            roles={roles}
            selectedRoles={selectedRoles}
            handleRoleChange={handleRoleChange}
            handleApprove={handleApprove}
            openDeclineModal={openDeclineModal}
            loading={isLoading}
            processingRequestIds={processingRequestIds}
            title="User Requests Pending"
            columns={pendingColumns}
            isDeclinedView={false}
          />
          <Pagination
            currentPage={pendingPagination.currentPage}
            totalPages={pendingPagination.totalPages}
            onPageChange={handlePageChange}
          />

          {/* Pagination info */}
          <div className="flex justify-between text-sm text-gray-300 mt-3">
            <span>
              Showing {pendingRequests.length} of {pendingPagination.totalItems}{" "}
              entries
            </span>
            <span>
              Page {pendingPagination.currentPage} of{" "}
              {pendingPagination.totalPages}
            </span>
          </div>
        </>
      ) : (
        <>
          <RequestsTable
            requests={filteredRequests}
            roles={roles}
            showActions={false} // Set this to false for declined view
            loading={isLoading}
            processingRequestIds={processingRequestIds}
            title="User Requests Rejected"
            columns={declinedColumns}
            isDeclinedView={true} // Make sure this is true
          />
          <Pagination
            currentPage={declinedPagination.currentPage}
            totalPages={declinedPagination.totalPages}
            onPageChange={handlePageChange}
          />

          {/* Pagination info */}
          <div className="flex justify-between text-sm text-gray-300 mt-3">
            <span>
              Showing {declinedRequests.length} of{" "}
              {declinedPagination.totalItems} entries
            </span>
            <span>
              Page {declinedPagination.currentPage} of{" "}
              {declinedPagination.totalPages}
            </span>
          </div>
        </>
      )}

      {/* Decline Confirmation Modal */}
      <DeclineModal
        show={showDeclineModal}
        onClose={closeDeclineModal}
        onSubmit={handleDeclineSubmit}
        declineReason={declineReason}
        setDeclineReason={setDeclineReason}
        loading={
          isLoading ||
          (selectedRequestId &&
            processingRequestIds.includes(selectedRequestId))
        }
      />
    </div>
  );
};

export default ViewUserRequest;
