// src/screens/RegisterTagScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Alert, TextInput, ActivityIndicator, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BarCodeScanner } from 'expo-barcode-scanner';
import { firestoreService } from '../config/firebase';

export default function RegisterTagScreen() {
  // State management
  const [tags, setTags] = useState([]);
  const [rfidTags, setRfidTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [scannedData, setScannedData] = useState('');
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [selectedTag, setSelectedTag] = useState(null);
  const [formData, setFormData] = useState({
    assetName: '',
    assetType: 'Truck',
    zoneTag: '',
    berthTag: '',
    rfidNumber: '',
    status: 'active'
  });

  // Fetch data saat component mount
  useEffect(() => {
    fetchAllData();
    requestCameraPermission();
    
    // Setup real-time listeners
    const unsubscribeTags = firestoreService.subscribe('rfid_tags', (data) => {
      setRfidTags(data);
    });

    const unsubscribeAssets = firestoreService.subscribe('assets', (data) => {
      setTags(data.slice(0, 10)); // Limit to 10 for display
    });

    return () => {
      unsubscribeTags();
      unsubscribeAssets();
    };
  }, []);

  const requestCameraPermission = async () => {
    try {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setHasPermission(status === 'granted');
    } catch (error) {
      console.error('Camera permission error:', error);
      setHasPermission(false);
    }
  };

  const fetchAllData = async () => {
    try {
      setLoading(true);
      
      // Get RFID tags
      const rfidData = await firestoreService.getAll('rfid_tags');
      setRfidTags(rfidData);

      // Get assets (for display in tag list)
      const assetsData = await firestoreService.getAll('assets');
      setTags(assetsData.slice(0, 10));

    } catch (error) {
      console.error('Error fetching data:', error);
      // Use dummy data if error
      setDummyData();
    } finally {
      setLoading(false);
    }
  };

  const setDummyData = () => {
    setTags([
      { id: '1', assetName: 'Truck LA-01', assetType: 'Truck', status: 'active' },
      { id: '2', assetName: 'Truck LA-02', assetType: 'Truck', status: 'active' },
      { id: '3', assetName: 'Container-01', assetType: 'Container', status: 'active' },
      { id: '4', assetName: 'Truck LA-03', assetType: 'Truck', status: 'warning' },
    ]);
  };

  const handleBarCodeScanned = ({ type, data }) => {
    setScanning(false);
    setScannedData(data);
    
    // Auto-fill form dengan scanned data
    setFormData(prev => ({
      ...prev,
      rfidNumber: data,
      assetName: `Asset-${data.slice(-4)}` // Generate name from last 4 digits
    }));
    
    setShowForm(true);
    
    Alert.alert(
      'QR Code Scanned',
      `Scanned: ${data}\n\nPlease fill in the asset details.`,
      [{ text: 'OK' }]
    );
  };

  const scanQR = () => {
    if (hasPermission === null) {
      Alert.alert('Permission Required', 'Requesting camera permission...');
      requestCameraPermission();
      return;
    }
    
    if (hasPermission === false) {
      Alert.alert(
        'Camera Permission Denied',
        'Please enable camera permission in your device settings to scan QR codes.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => {
            // Open app settings (platform specific)
            Alert.alert('Info', 'Please go to Settings > Apps > TagLinkPetronas > Permissions');
          }}
        ]
      );
      return;
    }

    setScanning(true);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleRegisterTag = async () => {
    // Validation
    if (!formData.assetName.trim()) {
      Alert.alert('Error', 'Please enter asset name');
      return;
    }

    if (!formData.rfidNumber.trim()) {
      Alert.alert('Error', 'Please scan QR code or enter RFID number');
      return;
    }

    try {
      setLoading(true);

      // Check if RFID already exists
      const existingTags = await firestoreService.query('rfid_tags', 'tagNumber', '==', formData.rfidNumber);
      
      if (existingTags.length > 0) {
        Alert.alert('Error', 'This RFID tag is already registered');
        setLoading(false);
        return;
      }

      // Create asset
      const assetId = await firestoreService.add('assets', {
        assetName: formData.assetName,
        assetType: formData.assetType,
        zoneName: formData.zoneTag,
        bodyNo: formData.berthTag,
        status: formData.status,
        createdAt: new Date(),
      });

      // Create RFID tag
      await firestoreService.add('rfid_tags', {
        tagNumber: formData.rfidNumber,
        tagType: formData.assetType.toLowerCase(),
        assignedTo: formData.assetName,
        assignedToId: assetId,
        status: 'active',
        registeredBy: 'Rafli', // Should get from auth context
        registeredAt: new Date(),
        lastScanned: new Date(),
      });

      Alert.alert(
        'Success',
        'Tag registered successfully!',
        [
          {
            text: 'OK',
            onPress: () => {
              setShowForm(false);
              setFormData({
                assetName: '',
                assetType: 'Truck',
                zoneTag: '',
                berthTag: '',
                rfidNumber: '',
                status: 'active'
              });
              setScannedData('');
              fetchAllData();
            }
          }
        ]
      );

    } catch (error) {
      console.error('Error registering tag:', error);
      Alert.alert('Error', 'Failed to register tag: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTagPress = (tag) => {
    setSelectedTag(tag);
    Alert.alert(
      'Tag Details',
      `Asset: ${tag.assetName}\nType: ${tag.assetType}\nStatus: ${tag.status}`,
      [
        { text: 'Close', style: 'cancel' },
        {
          text: 'Edit',
          onPress: () => {
            setFormData({
              assetName: tag.assetName || '',
              assetType: tag.assetType || 'Truck',
              zoneTag: tag.zoneName || '',
              berthTag: tag.bodyNo || '',
              rfidNumber: tag.rfidNumber || '',
              status: tag.status || 'active'
            });
            setShowForm(true);
          }
        }
      ]
    );
  };

  const assetTypes = ['Truck', 'Container', 'Equipment', 'Vehicle'];

  if (loading && tags.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading tags...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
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

        {/* RFID Register Section */}
        <View style={styles.registerSection}>
          <View style={styles.registerHeader}>
            <Ionicons name="radio" size={24} color="#6366f1" />
            <Text style={styles.registerTitle}>RFID Register</Text>
          </View>

          <Text style={styles.registerSubtitle}>Scan QR code to register new RFID tag</Text>

          {/* Scan Button */}
          <TouchableOpacity style={styles.scanButton} onPress={scanQR}>
            <Ionicons name="qr-code" size={48} color="#6366f1" />
            <Text style={styles.scanText}>Tap Here to Scan QR</Text>
            {scannedData && (
              <Text style={styles.scannedText}>Last scanned: {scannedData}</Text>
            )}
          </TouchableOpacity>

          {/* Manual Entry Button */}
          <TouchableOpacity 
            style={styles.manualButton}
            onPress={() => setShowForm(true)}
          >
            <Ionicons name="create-outline" size={20} color="#6366f1" />
            <Text style={styles.manualText}>Manual Entry</Text>
          </TouchableOpacity>
        </View>

        {/* Tag Register Section */}
        <View style={styles.tagSection}>
          <View style={styles.tagHeader}>
            <Ionicons name="pricetag" size={24} color="#6366f1" />
            <Text style={styles.tagTitle}>Registered Tags</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{tags.length}</Text>
            </View>
          </View>

          <Text style={styles.tagSubtitle}>Recently registered RFID tags</Text>

          {/* Tag List */}
          {tags.length > 0 ? (
            tags.map((tag) => (
              <TouchableOpacity 
                key={tag.id} 
                style={styles.tagItem}
                onPress={() => handleTagPress(tag)}
              >
                <View style={styles.tagIcon}>
                  <Ionicons name="cube-outline" size={24} color="#6366f1" />
                </View>
                <View style={styles.tagInfo}>
                  <Text style={styles.tagName}>{tag.assetName}</Text>
                  <Text style={styles.tagType}>{tag.assetType}</Text>
                </View>
                <View style={[
                  styles.tagStatus,
                  tag.status === 'active' ? styles.statusActive : styles.statusWarning
                ]}>
                  <Text style={styles.statusText}>
                    {tag.status === 'active' ? 'Active' : 'Warning'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#666" />
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="pricetags-outline" size={48} color="#d1d5db" />
              <Text style={styles.emptyText}>No tags registered yet</Text>
              <Text style={styles.emptySubtext}>Scan QR code to register your first tag</Text>
            </View>
          )}
        </View>

        {/* Statistics */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="pricetag" size={24} color="#6366f1" />
            <Text style={styles.statValue}>{rfidTags.length}</Text>
            <Text style={styles.statLabel}>Total RFID Tags</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-circle" size={24} color="#10b981" />
            <Text style={styles.statValue}>
              {rfidTags.filter(t => t.status === 'active').length}
            </Text>
            <Text style={styles.statLabel}>Active Tags</Text>
          </View>
        </View>
      </ScrollView>

      {/* QR Scanner Modal */}
      <Modal
        visible={scanning}
        animationType="slide"
        onRequestClose={() => setScanning(false)}
      >
        <View style={styles.scannerContainer}>
          <View style={styles.scannerHeader}>
            <Text style={styles.scannerTitle}>Scan QR Code</Text>
            <TouchableOpacity onPress={() => setScanning(false)}>
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
          </View>
          
          {hasPermission ? (
            <BarCodeScanner
              onBarCodeScanned={scanning ? handleBarCodeScanned : undefined}
              style={StyleSheet.absoluteFillObject}
            />
          ) : (
            <View style={styles.permissionDenied}>
              <Ionicons name="camera-off" size={64} color="#ef4444" />
              <Text style={styles.permissionText}>Camera permission denied</Text>
            </View>
          )}
          
          <View style={styles.scannerOverlay}>
            <View style={styles.scannerFrame} />
            <Text style={styles.scannerHint}>Position QR code within frame</Text>
          </View>
        </View>
      </Modal>

      {/* Registration Form Modal */}
      <Modal
        visible={showForm}
        animationType="slide"
        onRequestClose={() => setShowForm(false)}
      >
        <SafeAreaView style={styles.formModal}>
          <View style={styles.formHeader}>
            <Text style={styles.formHeaderTitle}>Register New Tag</Text>
            <TouchableOpacity onPress={() => setShowForm(false)}>
              <Ionicons name="close" size={28} color="#000" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formScroll}>
            <View style={styles.formSection}>
              {/* RFID Number */}
              <Text style={styles.formLabel}>RFID Number *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter or scan RFID number"
                value={formData.rfidNumber}
                onChangeText={(value) => handleInputChange('rfidNumber', value)}
              />

              {/* Asset Name */}
              <Text style={styles.formLabel}>Asset Name *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g., Truck XYZ-789"
                value={formData.assetName}
                onChangeText={(value) => handleInputChange('assetName', value)}
              />

              {/* Asset Type */}
              <Text style={styles.formLabel}>Asset Type *</Text>
              <View style={styles.typeButtons}>
                {assetTypes.map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      formData.assetType === type && styles.typeButtonActive
                    ]}
                    onPress={() => handleInputChange('assetType', type)}
                  >
                    <Text style={[
                      styles.typeButtonText,
                      formData.assetType === type && styles.typeButtonTextActive
                    ]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Zone Tag */}
              <Text style={styles.formLabel}>Zone Tag</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g., Zone A"
                value={formData.zoneTag}
                onChangeText={(value) => handleInputChange('zoneTag', value)}
              />

              {/* Berth Tag */}
              <Text style={styles.formLabel}>Berth Tag</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g., Berth 1"
                value={formData.berthTag}
                onChangeText={(value) => handleInputChange('berthTag', value)}
              />

              {/* Register Button */}
              <TouchableOpacity 
                style={styles.registerButton}
                onPress={handleRegisterTag}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="#fff" />
                    <Text style={styles.registerButtonText}>Register Tag</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  registerSection: {
    backgroundColor: '#e5e7eb',
    margin: 15,
    padding: 15,
    borderRadius: 10,
  },
  registerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  registerTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
  },
  registerSubtitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 15,
  },
  scanButton: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#6366f1',
    borderStyle: 'dashed',
  },
  scanText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  scannedText: {
    marginTop: 5,
    fontSize: 11,
    color: '#10b981',
  },
  manualButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#6366f1',
  },
  manualText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '600',
  },
  tagSection: {
    backgroundColor: '#fff',
    margin: 15,
    marginTop: 0,
    padding: 15,
    borderRadius: 10,
  },
  tagHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  tagTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
    flex: 1,
  },
  countBadge: {
    backgroundColor: '#6366f1',
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  countText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  tagSubtitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 15,
  },
  tagItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  tagIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tagInfo: {
    flex: 1,
  },
  tagName: {
    fontSize: 14,
    fontWeight: '600',
  },
  tagType: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  tagStatus: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
  },
  statusActive: {
    backgroundColor: '#d1fae5',
  },
  statusWarning: {
    backgroundColor: '#fef3c7',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    padding: 30,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 10,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 5,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    gap: 15,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#6366f1',
    marginVertical: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  scannerContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  scannerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.8)',
    zIndex: 1,
  },
  scannerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  scannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 3,
    borderColor: '#6366f1',
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  scannerHint: {
    marginTop: 20,
    color: '#fff',
    fontSize: 14,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 10,
    borderRadius: 8,
  },
  permissionDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1f2937',
  },
  permissionText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 15,
  },
  formModal: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  formHeaderTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  formScroll: {
    flex: 1,
  },
  formSection: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 15,
    borderRadius: 10,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
    color: '#374151',
  },
  formInput: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  typeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    borderWidth: 2,
    borderColor: '#f3f4f6',
  },
  typeButtonActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  typeButtonTextActive: {
    color: '#fff',
  },
  registerButton: {
    flexDirection: 'row',
    backgroundColor: '#6366f1',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 8,
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});