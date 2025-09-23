import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  MapPin,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Filter,
  User,
  Bell,
} from "lucide-react-native";

export default function OfficialDashboard() {
  const insets = useSafeAreaInsets();
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    verified: 0,
    critical: 0,
  });

  // Fetch reports from API
  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/disaster-reports?limit=50");
      if (!response.ok) {
        throw new Error(`Error fetching reports: ${response.status}`);
      }
      const data = await response.json();
      if (data.success) {
        setAlerts(data.data);

        // Calculate stats
        const total = data.data.length;
        const pending = data.data.filter((r) => r.status === "Pending").length;
        const verified = data.data.filter(
          (r) => r.status === "Verified",
        ).length;
        const critical = data.data.filter(
          (r) => r.severity === "Critical",
        ).length;

        setStats({ total, pending, verified, critical });
      }
    } catch (error) {
      console.error("Error fetching reports:", error);
      Alert.alert("Error", "Failed to load reports");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchReports();
  }, [fetchReports]);

  // Handle verify alert action
  const handleVerifyAlert = useCallback(
    async (alertId, action) => {
      try {
        let newStatus;
        switch (action) {
          case "verify":
            newStatus = "Verified";
            break;
          case "review":
            newStatus = "In Review";
            break;
          case "reject":
            newStatus = "Rejected";
            break;
          default:
            return;
        }

        const response = await fetch(`/api/disaster-reports/${alertId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        });

        if (!response.ok) {
          throw new Error(`Error updating report: ${response.status}`);
        }

        const result = await response.json();
        if (result.success) {
          Alert.alert("Success", `Report ${action}d successfully!`);
          fetchReports(); // Refresh the list
        } else {
          throw new Error(result.error || "Failed to update report");
        }
      } catch (error) {
        console.error("Error updating report:", error);
        Alert.alert("Error", "Failed to update report. Please try again.");
      }
    },
    [fetchReports],
  );

  const filters = ["All", "Pending", "In Review", "Verified"];

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "Critical":
        return "#FF0000";
      case "High":
        return "#FF4444";
      case "Medium":
        return "#FF8800";
      case "Low":
        return "#2DBE5D";
      default:
        return "#6B6B6B";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Verified":
        return "#2DBE5D";
      case "In Review":
        return "#FF8800";
      case "Pending":
        return "#FF4444";
      default:
        return "#6B6B6B";
    }
  };

  const filteredAlerts =
    selectedFilter === "All"
      ? alerts
      : alerts.filter((alert) => alert.status === selectedFilter);

  return (
    <View
      style={{ flex: 1, backgroundColor: "#F8F9FA", paddingTop: insets.top }}
    >
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Official Dashboard</Text>
          <Text style={styles.headerSubtitle}>Verify & manage incidents</Text>
        </View>
        <TouchableOpacity style={styles.notificationButton}>
          <Bell color="#FF4444" size={24} />
          <View style={styles.notificationBadge}>
            <Text style={styles.notificationText}>5</Text>
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {/* Map Section */}
        <View style={styles.mapContainer}>
          <View style={styles.mapPlaceholder}>
            <MapPin color="#0066FF" size={48} />
            <Text style={styles.mapText}>Incident Map View</Text>
            <Text style={styles.mapSubtext}>
              Real-time incident locations & status
            </Text>
          </View>

          {/* Map Controls */}
          <View style={styles.mapControls}>
            <TouchableOpacity style={styles.mapControlButton}>
              <Text style={styles.mapControlText}>Show All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mapControlButton}>
              <Text style={styles.mapControlText}>Critical Only</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mapControlButton}>
              <Text style={styles.mapControlText}>Layers</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Alerts Queue */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AlertTriangle color="#FF4444" size={20} />
            <Text style={styles.sectionTitle}>Alerts Queue</Text>
            <View style={styles.alertCount}>
              <Text style={styles.alertCountText}>{filteredAlerts.length}</Text>
            </View>
          </View>

          {/* Filter Buttons */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterContainer}
          >
            {filters.map((filter) => (
              <TouchableOpacity
                key={filter}
                onPress={() => setSelectedFilter(filter)}
                style={[
                  styles.filterButton,
                  selectedFilter === filter && styles.filterButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterButtonText,
                    selectedFilter === filter && styles.filterButtonTextActive,
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {filteredAlerts.map((alert) => (
            <View key={alert.id} style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <View style={styles.alertInfo}>
                  <View
                    style={[
                      styles.severityIndicator,
                      { backgroundColor: getSeverityColor(alert.severity) },
                    ]}
                  />
                  <View style={styles.alertTitleContainer}>
                    <Text style={styles.alertType}>{alert.type}</Text>
                    <Text style={styles.alertSeverity}>{alert.severity}</Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(alert.status) },
                  ]}
                >
                  <Text style={styles.statusText}>{alert.status}</Text>
                </View>
              </View>

              <Text style={styles.alertLocation}>{alert.location}</Text>
              <Text style={styles.alertDescription}>{alert.description}</Text>

              <View style={styles.alertFooter}>
                <View style={styles.reporterInfo}>
                  <User color="#6B6B6B" size={14} />
                  <Text style={styles.reporterText}>
                    {alert.reporter_name || "Anonymous"}
                  </Text>
                  <Clock color="#6B6B6B" size={14} />
                  <Text style={styles.timestampText}>
                    {new Date(alert.created_at).toLocaleDateString()} at{" "}
                    {new Date(alert.created_at).toLocaleTimeString()}
                  </Text>
                </View>
              </View>

              {/* Verification Actions */}
              {alert.status === "Pending" && (
                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.rejectButton]}
                    onPress={() => handleVerifyAlert(alert.id, "reject")}
                  >
                    <XCircle color="white" size={16} />
                    <Text style={styles.actionButtonText}>Reject</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.reviewButton]}
                    onPress={() => handleVerifyAlert(alert.id, "review")}
                  >
                    <Clock color="white" size={16} />
                    <Text style={styles.actionButtonText}>Review</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.verifyButton]}
                    onPress={() => handleVerifyAlert(alert.id, "verify")}
                  >
                    <CheckCircle color="white" size={16} />
                    <Text style={styles.actionButtonText}>Verify</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Quick Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Summary</Text>
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.total}</Text>
              <Text style={styles.statLabel}>Total Reports</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statNumber, { color: "#FF4444" }]}>
                {stats.pending}
              </Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statNumber, { color: "#2DBE5D" }]}>
                {stats.verified}
              </Text>
              <Text style={styles.statLabel}>Verified</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statNumber, { color: "#FF8800" }]}>
                {stats.critical}
              </Text>
              <Text style={styles.statLabel}>Critical</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2B2B2B",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#6B6B6B",
    marginTop: 2,
  },
  notificationButton: {
    position: "relative",
    padding: 8,
  },
  notificationBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "#FF4444",
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  notificationText: {
    color: "white",
    fontSize: 10,
    fontWeight: "600",
  },
  mapContainer: {
    margin: 20,
    backgroundColor: "white",
    borderRadius: 12,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  mapPlaceholder: {
    height: 200,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
  },
  mapText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2B2B2B",
    marginTop: 12,
  },
  mapSubtext: {
    fontSize: 14,
    color: "#6B6B6B",
    marginTop: 4,
  },
  mapControls: {
    flexDirection: "row",
    padding: 16,
    justifyContent: "space-around",
  },
  mapControlButton: {
    backgroundColor: "#F7F8FB",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E5E6EC",
  },
  mapControlText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#0066FF",
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2B2B2B",
    marginLeft: 8,
  },
  alertCount: {
    backgroundColor: "#FF4444",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
  },
  alertCountText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterButton: {
    backgroundColor: "#F7F8FB",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E5E6EC",
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: "#0066FF",
    borderColor: "#0066FF",
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#6B6B6B",
  },
  filterButtonTextActive: {
    color: "white",
  },
  alertCard: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  alertHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  alertInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  severityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  alertTitleContainer: {
    flex: 1,
  },
  alertType: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2B2B2B",
  },
  alertSeverity: {
    fontSize: 12,
    color: "#6B6B6B",
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: "white",
    fontSize: 10,
    fontWeight: "600",
  },
  alertLocation: {
    fontSize: 14,
    color: "#6B6B6B",
    marginBottom: 8,
  },
  alertDescription: {
    fontSize: 13,
    color: "#2B2B2B",
    marginBottom: 12,
    lineHeight: 18,
  },
  alertFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  reporterInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  reporterText: {
    fontSize: 12,
    color: "#6B6B6B",
    marginLeft: 4,
    marginRight: 12,
  },
  timestampText: {
    fontSize: 12,
    color: "#9EA3AD",
    marginLeft: 4,
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 6,
    marginHorizontal: 2,
  },
  rejectButton: {
    backgroundColor: "#FF4444",
  },
  reviewButton: {
    backgroundColor: "#FF8800",
  },
  verifyButton: {
    backgroundColor: "#2DBE5D",
  },
  actionButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  statCard: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0066FF",
  },
  statLabel: {
    fontSize: 12,
    color: "#6B6B6B",
    marginTop: 4,
  },
});
