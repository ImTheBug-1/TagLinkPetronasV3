// src/screens/AssetDetailScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { firestoreService } from '../config/firebase';

export default function AssetDetailScreen({ route, navigation }) {
  // Get asset ID from navigation params (if passed)
  const assetId = route?.params?.assetId || null;
  
  // State management
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});

  // Fetch asset data saat component mount
  useEffect(() => {
    if (assetId) {
      fetchAssetData(assetId);
    } else {
      // Jika tidak ada assetId, tampilkan asset pertama atau dummy data
      fetchFirstAsset();
    }
  }, [assetId]);

  const fetchAssetData = async (id) => {
    try {
      setLoading(true);
      
      // Get asset by ID dari Firestore
      const assetData = await firestoreService.getById('assets', id);
      setAsset(assetData);
      setFormData(assetData);

    } catch (error) {
      console.error('Error fetching asset:', error);
      // Fallback ke dummy data
      setDummyData();
    } finally {
      setLoading(false);
    }
  };

  const fetchFirstAsset = async () => {
    try {
      setLoading(true);
      
      // Get all assets dan ambil yang pertama
      const assets = await firestoreService.getAll('assets');
      
      if (assets.length > 0) {
        setAsset(assets[0]);
        setFormData(assets[0]);
      } else {
        // Jika tidak ada data, gunakan dummy
        setDummyData();
      }

    } catch (error) {
      console.error('Error fetching assets:', error);
      setDummyData();
    } finally {
      setLoading(false);
    }
  };

  // Set dummy data untuk development
  const setDummyData = () => {
    const dummyAsset = {
      id: 'dummy1',
      assetType: 'Petronas',
      petronasContact: '+62 123 456 789',
      tag: 'ELECTRONICS',
      zoneName: 'Zone A',
      operation: 'Loading',
      mission: 'Mission Alpha',
      factoryNo: 'FAC-001',
      bodyNo: 'Berth 06',
      dockingTag: 'W337',
      callSign: 'ALPHA-01',
      status: 'active',
      lastUpdated: new Date(),
      registeredBy: 'Rafli',
    };
    setAsset(dummyAsset);
    setFormData(dummyAsset);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    try {
      if (!asset?.id || asset.id === 'dummy1') {
        // Create new asset
        const newId = await firestoreService.add('assets', formData);
        Alert.alert('Success', 'Asset created successfully!');
        setAsset({ ...formData, id: newId });
      } else {
        // Update existing asset
        await firestoreService.update('assets', asset.id, formData);
        Alert.alert('Success', 'Asset updated successfully!');
        setAsset(formData);
      }
      setEditing(false);
    } catch (error) {
      console.error('Error saving asset:', error);
      Alert.alert('Error', 'Failed to save asset: ' + error.message);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Asset',
      'Are you sure you want to delete this asset?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (asset?.id && asset.id !== 'dummy1') {
                await firestoreService.delete('assets', asset.id);
                Alert.alert('Success', 'Asset deleted successfully!');
                navigation?.goBack();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete asset');
            }
          }
        }
      ]
    );
  };

  const handleToggleStatus = async () => {
    try {
      const newStatus = asset.status === 'active' ? 'inactive' : 'active';
      
      if (asset?.id && asset.id !== 'dummy1') {
        await firestoreService.update('assets', asset.id, { status: newStatus });
        setAsset({...asset, status: newStatus});
        setFormData({...formData, status: newStatus});
        Alert.alert('Success', `Asset status changed to ${newStatus}`);
      } else {
        // Update local state only for dummy data
        setAsset({...asset, status: newStatus});
        setFormData({...formData, status: newStatus});
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update status');
    }
  };

  // Asset detail fields configuration
  const getAssetFields = () => [
    { label: 'General Information', value: '', type: 'header' },
    { label: 'Asset Type', field: 'assetType', value: asset?.assetType || '' },
    { label: 'Petronas Contact', field: 'petronasContact', value: asset?.petronasContact || '' },
    { label: 'Tag', field: 'tag', value: asset?.tag || '' },
    { label: 'Zone Name', field: 'zoneName', value: asset?.zoneName || '' },
    { label: 'Operation', field: 'operation', value: asset?.operation || '' },
    { label: 'Mission', field: 'mission', value: asset?.mission || '' },
    { label: 'Factory No.', field: 'factoryNo', value: asset?.factoryNo || '' },
    { label: 'Body No.', field: 'bodyNo', value: asset?.bodyNo || '' },
    { label: 'Tag (Docking+) W337', field: 'dockingTag', value: asset?.dockingTag || '' },
    { label: 'Call Sign (Radio Call Sign etc.)', field: 'callSign', value: asset?.callSign || '' },
  ];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading asset details...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation?.goBack()}>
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
          {/* Edit Toggle Button */}
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => setEditing(!editing)}
          >
            <Ionicons 
              name={editing ? "close" : "create-outline"} 
              size={24} 
              color="#6366f1" 
            />
          </TouchableOpacity>
        </View>

        {/* Asset ID Badge */}
        {asset?.id && (
          <View style={styles.assetIdBadge}>
            <Ionicons name="pricetag" size={16} color="#6366f1" />
            <Text style={styles.assetIdText}>
              Asset ID: {asset.id === 'dummy1' ? 'Not Saved' : asset.id}
            </Text>
          </View>
        )}

        {/* Asset Details Form */}
        <View style={styles.detailsContainer}>
          {getAssetFields().map((item, index) => (
            <View key={index}>
              {item.type === 'header' ? (
                <View style={styles.headerSection}>
                  <Ionicons name="information-circle" size={20} color="#6366f1" />
                  <Text style={styles.headerText}>{item.label}</Text>
                  <View style={[
                    styles.statusBadge,
                    asset?.status === 'active' && styles.statusActive,
                    asset?.status === 'inactive' && styles.statusInactive,
                  ]}>
                    <Ionicons 
                      name="checkmark-circle" 
                      size={16} 
                      color={asset?.status === 'active' ? '#10b981' : '#f59e0b'} 
                    />
                    <Text style={styles.statusText}>
                      {asset?.status === 'active' ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>{item.label}</Text>
                  {editing ? (
                    <TextInput
                      style={styles.detailInputEditable}
                      value={formData[item.field] || ''}
                      onChangeText={(value) => handleInputChange(item.field, value)}
                      placeholder={`Enter ${item.label}`}
                      placeholderTextColor="#999"
                    />
                  ) : (
                    <View style={styles.detailInput}>
                      <Text style={styles.detailValue}>
                        {item.value || '-'}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          ))}

          {/* Additional Info Section */}
          {asset?.lastUpdated && (
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={16} color="#666" />
                <Text style={styles.infoText}>
                  Last Updated: {new Date(asset.lastUpdated.seconds * 1000).toLocaleString()}
                </Text>
              </View>
              {asset?.registeredBy && (
                <View style={styles.infoRow}>
                  <Ionicons name="person-outline" size={16} color="#666" />
                  <Text style={styles.infoText}>
                    Registered By: {asset.registeredBy}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            {editing ? (
              <>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.saveButton]}
                  onPress={handleSave}
                >
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={styles.actionButtonText}>Save Changes</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={() => {
                    setEditing(false);
                    setFormData(asset);
                  }}
                >
                  <Ionicons name="close-circle" size={20} color="#fff" />
                  <Text style={styles.actionButtonText}>Cancel</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.closeButton]}
                  onPress={() => navigation?.goBack()}
                >
                  <Ionicons name="arrow-back-circle" size={20} color="#fff" />
                  <Text style={styles.actionButtonText}>Close</Text>
                </TouchableOpacity>
                {asset?.id && asset.id !== 'dummy1' && (
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={handleDelete}
                  >
                    <Ionicons name="trash" size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Delete</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </View>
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
    flex: 1,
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
  editButton: {
    padding: 8,
  },
  assetIdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dbeafe',
    marginHorizontal: 15,
    marginTop: 15,
    padding: 10,
    borderRadius: 8,
  },
  assetIdText: {
    marginLeft: 8,
    fontSize: 12,
    color: '#1e40af',
    fontWeight: '500',
  },
  detailsContainer: {
    backgroundColor: '#e5e7eb',
    margin: 15,
    padding: 15,
    borderRadius: 10,
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  headerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#d1fae5',
  },
  statusInactive: {
    backgroundColor: '#fef3c7',
  },
  statusText: {
    fontSize: 11,
    marginLeft: 4,
    fontWeight: '500',
  },
  detailItem: {
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
  },
  detailInput: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  detailInputEditable: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#6366f1',
    fontSize: 14,
    color: '#000',
  },
  detailValue: {
    fontSize: 14,
    color: '#000',
  },
  infoSection: {
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#9ca3af',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  buttonContainer: {
    marginTop: 20,
    gap: 10,
  },
  actionButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
    borderRadius: 8,
    gap: 8,
  },
  saveButton: {
    backgroundColor: '#10b981',
  },
  cancelButton: {
    backgroundColor: '#6b7280',
  },
  closeButton: {
    backgroundColor: '#6366f1',
  },
  deleteButton: {
    backgroundColor: '#ef4444',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});