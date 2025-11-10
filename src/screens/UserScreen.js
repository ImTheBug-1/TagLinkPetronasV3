// src/screens/UserScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert, ScrollView, ActivityIndicator, Switch, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signOut, updateProfile, updatePassword } from 'firebase/auth';
import { auth, firestoreService } from '../config/firebase';

export default function UserScreen({ navigation }) {
  // State management
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  
  // Modal states
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  
  // Form states
  const [editName, setEditName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Fetch user data
  useEffect(() => {
    fetchUserData();
    
    // Listen to auth state changes
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        fetchUserDataFromFirestore(currentUser.uid);
      } else {
        setUser(null);
        setUserData(null);
      }
    });

    return () => unsubscribe();
  }, []);

  const fetchUserData = () => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      setUser(currentUser);
      fetchUserDataFromFirestore(currentUser.uid);
    } else {
      // If no user, show dummy data
      setDummyData();
    }
  };

  const fetchUserDataFromFirestore = async (uid) => {
    try {
      setLoading(true);
      
      // Get user data from Firestore
      const users = await firestoreService.query('users', 'uid', '==', uid);
      
      if (users.length > 0) {
        setUserData(users[0]);
        setEditName(users[0].fullName || '');
      } else {
        // Create user data if not exists
        const defaultUserData = {
          uid: uid,
          fullName: user?.displayName || 'User',
          email: user?.email || '',
          role: 'operator',
          isActive: true,
          createdAt: new Date(),
        };
        
        const newUserId = await firestoreService.add('users', defaultUserData);
        setUserData({ id: newUserId, ...defaultUserData });
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      setDummyData();
    } finally {
      setLoading(false);
    }
  };

  const setDummyData = () => {
    setUserData({
      fullName: 'Rafli',
      email: 'rafli@petronas.com',
      role: 'supervisor',
      isActive: true,
    });
    setEditName('Rafli');
    setLoading(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
              navigation.replace('Login');
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          }
        },
      ]
    );
  };

  const handleEditProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Error', 'Name cannot be empty');
      return;
    }

    try {
      setLoading(true);

      // Update Firebase Auth profile
      if (user) {
        await updateProfile(user, {
          displayName: editName
        });
      }

      // Update Firestore
      if (userData?.id) {
        await firestoreService.update('users', userData.id, {
          fullName: editName,
          updatedAt: new Date()
        });
      }

      setUserData(prev => ({ ...prev, fullName: editName }));
      setShowEditProfile(false);
      Alert.alert('Success', 'Profile updated successfully!');
      
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Error', 'New password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    try {
      setLoading(true);

      // Update password in Firebase Auth
      if (user) {
        await updatePassword(user, newPassword);
        
        setShowChangePassword(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        
        Alert.alert('Success', 'Password changed successfully!');
      } else {
        Alert.alert('Error', 'No user logged in');
      }
      
    } catch (error) {
      console.error('Error changing password:', error);
      
      let errorMessage = 'Failed to change password';
      if (error.code === 'auth/requires-recent-login') {
        errorMessage = 'Please logout and login again before changing password';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToHome = () => {
    navigation.navigate('Home');
  };

  const handleSettings = () => {
    Alert.alert('Settings', 'Settings page coming soon!');
  };

  const handleNotifications = () => {
    Alert.alert('Notifications', 'Notification settings coming soon!');
  };

  const handleTheme = () => {
    Alert.alert('Theme', 'Theme customization coming soon!');
  };

  if (loading && !userData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={handleBackToHome}
          >
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          
          <View style={styles.userInfo}>
            <TouchableOpacity 
              style={styles.avatar}
              onPress={() => setShowEditProfile(true)}
            >
              <Ionicons name="person" size={40} color="#666" />
              <View style={styles.editBadge}>
                <Ionicons name="create" size={12} color="#fff" />
              </View>
            </TouchableOpacity>
            
            <View style={styles.userTextContainer}>
              <Text style={styles.welcomeText}>Welcome Back,</Text>
              <Text style={styles.userName}>
                {userData?.fullName || user?.displayName || 'User'}
              </Text>
              <Text style={styles.roleText}>
                {userData?.role?.charAt(0).toUpperCase() + userData?.role?.slice(1) || 'User'}
              </Text>
            </View>

            {/* Status Badge */}
            <View style={[
              styles.statusBadge,
              userData?.isActive ? styles.statusActive : styles.statusInactive
            ]}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>
                {userData?.isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>

          {/* User Email */}
          <View style={styles.emailContainer}>
            <Ionicons name="mail-outline" size={16} color="#666" />
            <Text style={styles.emailText}>
              {userData?.email || user?.email || 'No email'}
            </Text>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.menuContainer}>
          {/* Profile Section */}
          <Text style={styles.sectionTitle}>Account</Text>
          
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => setShowEditProfile(true)}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="person-outline" size={24} color="#6366f1" />
            </View>
            <Text style={styles.menuText}>Edit Profile</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => setShowChangePassword(true)}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="lock-closed-outline" size={24} color="#6366f1" />
            </View>
            <Text style={styles.menuText}>Change Password</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          {/* Settings Section */}
          <Text style={styles.sectionTitle}>Preferences</Text>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleSettings}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="settings-outline" size={24} color="#000" />
            </View>
            <Text style={styles.menuText}>Settings</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleNotifications}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="notifications-outline" size={24} color="#000" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuText}>Notifications</Text>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: '#d1d5db', true: '#6366f1' }}
                thumbColor="#fff"
              />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleTheme}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="color-palette-outline" size={24} color="#000" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuText}>Dark Mode</Text>
              <Switch
                value={darkMode}
                onValueChange={setDarkMode}
                trackColor={{ false: '#d1d5db', true: '#6366f1' }}
                thumbColor="#fff"
              />
            </View>
          </TouchableOpacity>

          {/* Info Section */}
          <Text style={styles.sectionTitle}>About</Text>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => setShowAbout(true)}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="information-circle-outline" size={24} color="#000" />
            </View>
            <Text style={styles.menuText}>About TagLink</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleBackToHome}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="home-outline" size={24} color="#000" />
            </View>
            <Text style={styles.menuText}>Back To Home</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          {/* Logout Button */}
          <TouchableOpacity 
            style={[styles.menuItem, styles.logoutItem]}
            onPress={handleLogout}
          >
            <View style={[styles.menuIcon, styles.logoutIcon]}>
              <Ionicons name="log-out-outline" size={24} color="#ef4444" />
            </View>
            <Text style={[styles.menuText, styles.logoutText]}>Log Out</Text>
            <Ionicons name="chevron-forward" size={20} color="#ef4444" />
          </TouchableOpacity>

          {/* App Version */}
          <Text style={styles.versionText}>Version 1.0.0</Text>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditProfile}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditProfile(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setShowEditProfile(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter your name"
              />

              <Text style={styles.inputLabel}>Email (Read-only)</Text>
              <TextInput
                style={[styles.input, styles.inputDisabled]}
                value={userData?.email || user?.email || ''}
                editable={false}
              />

              <Text style={styles.inputLabel}>Role (Read-only)</Text>
              <TextInput
                style={[styles.input, styles.inputDisabled]}
                value={userData?.role || 'operator'}
                editable={false}
              />

              <TouchableOpacity 
                style={styles.modalButton}
                onPress={handleEditProfile}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalButtonText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={showChangePassword}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowChangePassword(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setShowChangePassword(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Current Password</Text>
              <TextInput
                style={styles.input}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Enter current password"
                secureTextEntry
              />

              <Text style={styles.inputLabel}>New Password</Text>
              <TextInput
                style={styles.input}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Enter new password (min. 6 characters)"
                secureTextEntry
              />

              <Text style={styles.inputLabel}>Confirm New Password</Text>
              <TextInput
                style={styles.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm new password"
                secureTextEntry
              />

              <TouchableOpacity 
                style={styles.modalButton}
                onPress={handleChangePassword}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalButtonText}>Change Password</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* About Modal */}
      <Modal
        visible={showAbout}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAbout(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>About TagLink</Text>
              <TouchableOpacity onPress={() => setShowAbout(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.aboutLogo}>
                <Ionicons name="pricetags" size={64} color="#6366f1" />
              </View>
              
              <Text style={styles.aboutTitle}>TagLinkPetronas</Text>
              <Text style={styles.aboutSubtitle}>
                Digital Link Between Assets and Intelligence
              </Text>
              
              <View style={styles.aboutInfo}>
                <Text style={styles.aboutText}>Version: 1.0.0</Text>
                <Text style={styles.aboutText}>by Petronas</Text>
                <Text style={styles.aboutText}>© 2025 All Rights Reserved</Text>
              </View>

              <Text style={styles.aboutDescription}>
                TagLink is a comprehensive RFID and asset management system designed 
                to streamline operations, track assets in real-time, and provide 
                intelligent analytics for better decision making.
              </Text>

              <TouchableOpacity 
                style={styles.modalButton}
                onPress={() => setShowAbout(false)}
              >
                <Text style={styles.modalButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
    paddingBottom: 25,
  },
  backButton: {
    padding: 5,
    marginBottom: 15,
  },
  userInfo: {
    alignItems: 'center',
    marginTop: 10,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#d1d5db',
  },
  userTextContainer: {
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 14,
    color: '#666',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 2,
  },
  roleText: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 10,
  },
  statusActive: {
    backgroundColor: '#d1fae5',
  },
  statusInactive: {
    backgroundColor: '#fee2e2',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  emailText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 6,
  },
  menuContainer: {
    margin: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginTop: 15,
    marginBottom: 10,
    marginLeft: 5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  menuTextContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoutItem: {
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#fee2e2',
    backgroundColor: '#fef2f2',
  },
  logoutIcon: {
    backgroundColor: '#fee2e2',
  },
  logoutText: {
    color: '#ef4444',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 20,
    marginBottom: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 15,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
    color: '#374151',
  },
  input: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  inputDisabled: {
    backgroundColor: '#e5e7eb',
    color: '#9ca3af',
  },
  modalButton: {
    backgroundColor: '#6366f1',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  aboutLogo: {
    alignItems: 'center',
    marginVertical: 20,
  },
  aboutTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  aboutSubtitle: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  aboutInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  aboutText: {
    fontSize: 13,
    color: '#666',
    marginVertical: 2,
  },
  aboutDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 10,
  },
});