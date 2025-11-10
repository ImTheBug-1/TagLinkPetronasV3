// src/screens/HomeScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, TextInput, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { firestoreService } from '../config/firebase';

export default function HomeScreen() {
  const navigation = useNavigation();
  // State management
  const [trucks, setTrucks] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch data saat component mount
  useEffect(() => {
    fetchAllData();
    
    // Setup real-time listener untuk trucks
    const unsubscribeTrucks = firestoreService.subscribe('trucks', (data) => {
      setTrucks(data);
      calculateAnalytics(data);
    });

    // Setup real-time listener untuk shipments
    const unsubscribeShipments = firestoreService.subscribe('shipments', (data) => {
      setShipments(data);
    });

    // Cleanup listeners saat component unmount
    return () => {
      unsubscribeTrucks();
      unsubscribeShipments();
    };
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      
      // Get all trucks
      const trucksData = await firestoreService.getAll('trucks');
      setTrucks(trucksData);

      // Get all shipments
      const shipmentsData = await firestoreService.getAll('shipments');
      setShipments(shipmentsData);

      // Calculate analytics
      calculateAnalytics(trucksData);

    } catch (error) {
      console.error('Error fetching data:', error);
      // Jika error, gunakan data dummy untuk development
      setDummyData();
    } finally {
      setLoading(false);
    }
  };

  const calculateAnalytics = (trucksData) => {
    const total = trucksData.length;
    const active = trucksData.filter(t => t.status === 'active').length;
    const idle = trucksData.filter(t => t.status === 'idle').length;
    const offline = trucksData.filter(t => t.status === 'offline').length;
    
    setAnalytics({
      totalTrucks: total,
      activeTrucks: active,
      idleTrucks: idle,
      offlineTrucks: offline,
      percentage: total > 0 ? Math.round((active / total) * 100) : 0
    });
  };

  // Set dummy data untuk development (jika Firebase belum ready)
  const setDummyData = () => {
    setAnalytics({
      totalTrucks: 101,
      activeTrucks: 75,
      idleTrucks: 3,
      offlineTrucks: 23,
      percentage: 79
    });
    setShipments([
      { id: '1', type: 'inbound', status: 'delay', cycle: 6 },
      { id: '2', type: 'outbound', status: 'on-time', cycle: 6 },
      { id: '3', type: 'loading', status: 'on-progress', cycle: 3 },
      { id: '4', type: 'registered', status: 'on-progress', value: '300 Unit/Hour' }
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllData();
    setRefreshing(false);
  };

  // Filter trucks based on search
  const filteredTrucks = trucks.filter(truck => 
    truck.truckNumber?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading data from Firebase...</Text>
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
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={24} color="#666" />
            </View>
            <View>
              <Text style={styles.welcomeText}>Welcome Back, Rafli</Text>
              <Text style={styles.roleText}>Supervisor</Text>
            </View>
          </View>
        </View>

        {/* Live Status - Data from Firebase */}
        <View style={styles.liveContainer}>
          <View style={styles.liveHeader}>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
            <Text style={styles.liveTitle}>Overall Transportation</Text>
          </View>
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>

          {/* Chart - Dynamic dari Firebase */}
          {analytics && (
            <>
              <View style={styles.chartContainer}>
                <View style={styles.chart}>
                  <View style={[styles.chartSegment, { 
                    flex: analytics.activeTrucks, 
                    backgroundColor: '#10b981' 
                  }]} />
                  <View style={[styles.chartSegment, { 
                    flex: analytics.idleTrucks, 
                    backgroundColor: '#fbbf24' 
                  }]} />
                  <View style={[styles.chartSegment, { 
                    flex: analytics.offlineTrucks, 
                    backgroundColor: '#ef4444' 
                  }]} />
                </View>
                <Text style={styles.percentageText}>{analytics.percentage}%</Text>
              </View>

              {/* Legend - Dynamic */}
              <View style={styles.legend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
                  <Text style={styles.legendText}>Active</Text>
                  <Text style={styles.legendValue}>{analytics.activeTrucks} Trucks</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#fbbf24' }]} />
                  <Text style={styles.legendText}>Idle</Text>
                  <Text style={styles.legendValue}>{analytics.idleTrucks} Trucks</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
                  <Text style={styles.legendText}>Offline</Text>
                  <Text style={styles.legendValue}>{analytics.offlineTrucks} Trucks</Text>
                </View>
              </View>
            </>
          )}
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search truck number..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Filters */}
        <TouchableOpacity style={styles.filterButton}>
          <Text style={styles.filterText}>All Types</Text>
          <Ionicons name="chevron-down" size={20} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.filterButton}>
          <Text style={styles.filterText}>All Status</Text>
          <Ionicons name="chevron-down" size={20} color="#666" />
        </TouchableOpacity>

        {/* Live Report */}
        <View style={styles.reportContainer}>
          <Text style={styles.reportTitle}>📊 Live Report</Text>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>

        {/* Stats Grid - Data from Firebase */}
        <View style={styles.statsGrid}>
          {/* Inbound Shipment */}
          <View style={styles.statCard}>
            <Ionicons name="arrow-down" size={24} color="#000" />
            <Text style={styles.statLabel}>Inbound Shipment</Text>
            <View style={styles.statBadge}>
              <Text style={styles.statBadgeText}>
                Today Cycle {shipments.find(s => s.type === 'inbound')?.cycle || 6}%
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: '#fef3c7' }]}>
              <Ionicons name="time" size={16} color="#f59e0b" />
              <Text style={styles.statusText}>Delay</Text>
            </View>
          </View>

          {/* Outbound Delivery */}
          <View style={styles.statCard}>
            <Ionicons name="arrow-up" size={24} color="#000" />
            <Text style={styles.statLabel}>Outbound Delivery</Text>
            <View style={styles.statBadge}>
              <Text style={styles.statBadgeText}>
                Today Cycle {shipments.find(s => s.type === 'outbound')?.cycle || 6}%
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: '#d1fae5' }]}>
              <Ionicons name="checkmark-circle" size={16} color="#10b981" />
              <Text style={styles.statusText}>On Time</Text>
            </View>
          </View>

          {/* Loading Process */}
          <View style={styles.statCard}>
            <Ionicons name="cube" size={24} color="#000" />
            <Text style={styles.statLabel}>Loading Process</Text>
            <View style={styles.statBadge}>
              <Text style={styles.statBadgeText}>
                Today Cycle {shipments.find(s => s.type === 'loading')?.cycle || 3}%
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: '#fef3c7' }]}>
              <Ionicons name="trending-up" size={16} color="#f59e0b" />
              <Text style={styles.statusText}>On Progress</Text>
            </View>
          </View>

          {/* Registered To Shelves */}
          <View style={styles.statCard}>
            <Ionicons name="archive" size={24} color="#000" />
            <Text style={styles.statLabel}>Registered To Shelves</Text>
            <Text style={styles.statValue}>
              {shipments.find(s => s.type === 'registered')?.value || '300 Unit/Hour'}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: '#cffafe' }]}>
              <Ionicons name="trending-up" size={16} color="#06b6d4" />
              <Text style={styles.statusText}>On Progress</Text>
            </View>
          </View>
        </View>

        {/* Trucks List dari Firebase (Optional) */}
        {filteredTrucks.length > 0 && (
          <View style={styles.trucksListContainer}>
            <Text style={styles.trucksListTitle}>
              Available Trucks ({filteredTrucks.length})
            </Text>
            {filteredTrucks.slice(0, 5).map((truck) => (
              <View key={truck.id} style={styles.truckItem}>
                <Ionicons name="car" size={24} color="#6366f1" />
                <View style={styles.truckInfo}>
                  <Text style={styles.truckNumber}>{truck.truckNumber}</Text>
                  <Text style={styles.truckType}>{truck.type}</Text>
                </View>
                <View style={[
                  styles.truckStatus,
                  truck.status === 'active' && styles.truckStatusActive,
                  truck.status === 'idle' && styles.truckStatusIdle,
                  truck.status === 'offline' && styles.truckStatusOffline,
                ]}>
                  <Text style={styles.truckStatusText}>
                    {truck.status?.toUpperCase()}
                  </Text>
                </View>
              </View>
            ))}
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
    paddingTop: 10,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  welcomeText: {
    fontSize: 16,
    fontWeight: '600',
  },
  roleText: {
    fontSize: 12,
    color: '#666',
  },
  liveContainer: {
    backgroundColor: '#d1d5db',
    padding: 15,
    margin: 15,
    marginTop: 0,
    borderRadius: 10,
  },
  liveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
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
  liveTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 15,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  chart: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    flexDirection: 'row',
    transform: [{ rotate: '-90deg' }],
  },
  chartSegment: {
    height: '100%',
  },
  percentageText: {
    position: 'absolute',
    fontSize: 32,
    fontWeight: 'bold',
  },
  legend: {
    marginTop: 15,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  legendText: {
    flex: 1,
    fontSize: 14,
  },
  legendValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4a2525',
    margin: 15,
    marginBottom: 10,
    padding: 12,
    borderRadius: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: '#fff',
  },
  filterButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#4a2525',
    marginHorizontal: 15,
    marginBottom: 10,
    padding: 12,
    borderRadius: 8,
  },
  filterText: {
    fontSize: 14,
    color: '#fff',
  },
  reportContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 15,
    marginTop: 10,
    marginBottom: 15,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#e5e7eb',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    marginRight: '2%',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 8,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    marginVertical: 8,
  },
  statBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  statBadgeText: {
    fontSize: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 11,
    marginLeft: 4,
    fontWeight: '500',
  },
  trucksListContainer: {
    margin: 15,
    marginTop: 0,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
  },
  trucksListTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 15,
  },
  truckItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  truckInfo: {
    flex: 1,
    marginLeft: 12,
  },
  truckNumber: {
    fontSize: 14,
    fontWeight: '600',
  },
  truckType: {
    fontSize: 12,
    color: '#666',
  },
  truckStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  truckStatusActive: {
    backgroundColor: '#d1fae5',
  },
  truckStatusIdle: {
    backgroundColor: '#fef3c7',
  },
  truckStatusOffline: {
    backgroundColor: '#fee2e2',
  },
  truckStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
});