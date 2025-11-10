// src/screens/AnalysisScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { firestoreService } from '../config/firebase';

export default function AnalysisScreen() {
  // State management
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch data saat component mount
  useEffect(() => {
    fetchWarehouseData();
    
    // Setup real-time listener untuk warehouses
    const unsubscribe = firestoreService.subscribe('warehouses', (data) => {
      setWarehouses(data);
    });

    // Cleanup listener saat component unmount
    return () => unsubscribe();
  }, []);

  const fetchWarehouseData = async () => {
    try {
      setLoading(true);
      
      // Get all warehouses from Firestore
      const warehousesData = await firestoreService.getAll('warehouses');
      
      if (warehousesData.length > 0) {
        setWarehouses(warehousesData);
      } else {
        // Jika tidak ada data di Firestore, gunakan dummy data
        setDummyData();
      }

    } catch (error) {
      console.error('Error fetching warehouse data:', error);
      // Fallback ke dummy data jika error
      setDummyData();
    } finally {
      setLoading(false);
    }
  };

  // Set dummy data untuk development
  const setDummyData = () => {
    setWarehouses([
      { 
        id: '1', 
        warehouseName: 'Warehouse 1', 
        warehouseCode: 'WH 1', 
        totalContainers: 92, 
        activeContainers: 22, 
        activeShipments: 5,
        status: 'operational'
      },
      { 
        id: '2', 
        warehouseName: 'Warehouse 2', 
        warehouseCode: 'WH 2', 
        totalContainers: 92, 
        activeContainers: 46, 
        activeShipments: 5,
        status: 'operational'
      },
      { 
        id: '3', 
        warehouseName: 'Warehouse 3', 
        warehouseCode: 'WH 3', 
        totalContainers: 92, 
        activeContainers: 5, 
        activeShipments: 1,
        status: 'operational'
      },
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchWarehouseData();
    setRefreshing(false);
  };

  // Calculate percentage for each warehouse
  const calculatePercentage = (warehouse) => {
    const total = warehouse.totalContainers || 0;
    const active = warehouse.activeContainers || 0;
    return total > 0 ? Math.round((active / total) * 100) : 0;
  };

  // Get random color for warehouse chart
  const getWarehouseColor = (index) => {
    const colors = ['#10b981', '#6366f1', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
    return colors[index % colors.length];
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading warehouse data...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={20} color="#666" />
            </View>
            <View>
              <Text style={styles.welcomeText}>Welcome Back, Rafli</Text>
              <Text style={styles.roleText}>Supervisor</Text>
            </View>
          </View>
        </View>

        {/* Analysis Section */}
        <View style={styles.analysisHeader}>
          <Ionicons name="stats-chart" size={24} color="#6366f1" />
          <Text style={styles.analysisTitle}>Analysis</Text>
          <View style={styles.warehouseCount}>
            <Text style={styles.warehouseCountText}>{warehouses.length} Warehouses</Text>
          </View>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={20} color="#6366f1" />
          <Text style={styles.infoText}>
            Real-time data from Firebase • Pull down to refresh
          </Text>
        </View>

        {/* Warehouse Cards - Dynamic dari Firebase */}
        {warehouses.length > 0 ? (
          warehouses.map((warehouse, index) => (
            <View key={warehouse.id} style={styles.warehouseCard}>
              <View style={styles.warehouseLiveHeader}>
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
                <Text style={styles.warehouseName}>
                  {warehouse.warehouseName || `Warehouse ${index + 1}`}
                </Text>
                {warehouse.status && (
                  <View style={[
                    styles.statusBadge,
                    warehouse.status === 'operational' && styles.statusOperational,
                    warehouse.status === 'maintenance' && styles.statusMaintenance,
                  ]}>
                    <Text style={styles.statusText}>
                      {warehouse.status?.toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <View style={[
                    styles.chartCircle,
                    { backgroundColor: getWarehouseColor(index) }
                  ]}>
                    <Text style={styles.chartLabel}>
                      {warehouse.warehouseCode || `WH ${index + 1}`}
                    </Text>
                    <Text style={styles.chartPercentage}>
                      {calculatePercentage(warehouse)}%
                    </Text>
                  </View>
                </View>

                <View style={styles.statDetails}>
                  <View style={styles.statItem}>
                    <View style={[styles.statDot, { backgroundColor: '#10b981' }]} />
                    <Text style={styles.statText}>
                      {warehouse.totalContainers || 0} Total Containers
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <View style={[styles.statDot, { backgroundColor: '#f59e0b' }]} />
                    <Text style={styles.statText}>
                      {warehouse.activeContainers || 0} Active Containers
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <View style={[styles.statDot, { backgroundColor: '#ef4444' }]} />
                    <Text style={styles.statText}>
                      {warehouse.activeShipments || 0} Shipments
                    </Text>
                  </View>
                </View>
              </View>

              {/* Additional Info */}
              {warehouse.capacity && (
                <View style={styles.capacityInfo}>
                  <Ionicons name="cube-outline" size={16} color="#666" />
                  <Text style={styles.capacityText}>
                    Capacity: {warehouse.currentOccupancy || 0}/{warehouse.capacity} units
                  </Text>
                </View>
              )}

              {warehouse.location && (
                <View style={styles.locationInfo}>
                  <Ionicons name="location-outline" size={16} color="#666" />
                  <Text style={styles.locationText}>
                    {warehouse.location.address || 'Location not specified'}
                  </Text>
                </View>
              )}
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="cube-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyText}>No warehouses found</Text>
            <Text style={styles.emptySubtext}>
              Add warehouses in Firestore to see them here
            </Text>
          </View>
        )}

        {/* Summary Card */}
        {warehouses.length > 0 && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>📊 Summary</Text>
            <View style={styles.summaryGrid}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>
                  {warehouses.reduce((sum, w) => sum + (w.totalContainers || 0), 0)}
                </Text>
                <Text style={styles.summaryLabel}>Total Containers</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>
                  {warehouses.reduce((sum, w) => sum + (w.activeContainers || 0), 0)}
                </Text>
                <Text style={styles.summaryLabel}>Active Containers</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>
                  {warehouses.reduce((sum, w) => sum + (w.activeShipments || 0), 0)}
                </Text>
                <Text style={styles.summaryLabel}>Total Shipments</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>
                  {warehouses.filter(w => w.status === 'operational').length}
                </Text>
                <Text style={styles.summaryLabel}>Operational</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666',
  },
  header: {
    backgroundColor: '#d1d5db',
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 15,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  welcomeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  roleText: {
    fontSize: 11,
    color: '#666',
  },
  analysisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 15,
    marginBottom: 10,
  },
  analysisTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 10,
    flex: 1,
  },
  warehouseCount: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  warehouseCountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dbeafe',
    marginHorizontal: 15,
    marginBottom: 15,
    padding: 12,
    borderRadius: 8,
  },
  infoText: {
    marginLeft: 10,
    fontSize: 12,
    color: '#1e40af',
    flex: 1,
  },
  warehouseCard: {
    backgroundColor: '#d1d5db',
    margin: 15,
    marginTop: 0,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  warehouseLiveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 10,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
    marginRight: 5,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#000',
  },
  warehouseName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusOperational: {
    backgroundColor: '#d1fae5',
  },
  statusMaintenance: {
    backgroundColor: '#fee2e2',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    marginRight: 20,
  },
  chartCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  chartLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  chartPercentage: {
    fontSize: 14,
    color: '#fff',
    marginTop: 2,
  },
  statDetails: {
    flex: 1,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  statText: {
    fontSize: 13,
    color: '#374151',
  },
  capacityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#9ca3af',
  },
  capacityText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  locationText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    margin: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 15,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 5,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#fff',
    margin: 15,
    marginTop: 0,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  summaryItem: {
    width: '48%',
    backgroundColor: '#f9fafb',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    marginRight: '2%',
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#6366f1',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
    textAlign: 'center',
  },
});