import React, { useContext, useState, useEffect, useCallback, Component } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity, Platform, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AuthProvider, AuthContext } from './src/context/AuthContext';
import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { ScheduleScreen } from './src/screens/ScheduleScreen';
import { FriendsScreen } from './src/screens/FriendsScreen';
import { FriendScheduleScreen } from './src/screens/FriendScheduleScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { MessagesInboxScreen } from './src/screens/MessagesInboxScreen';
import { api } from './src/services/api';
import { colors } from './src/styles/theme';

// Set to true to close public student access during maintenance / pre-launch
const MAINTENANCE_MODE = false;

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function LogoutHeaderButton() {
  const { logout } = useContext(AuthContext);

  const handleLogout = () => {
    if (typeof window !== 'undefined' && window.confirm) {
      if (window.confirm('Are you sure you want to log out of EUE Schedule Sync?')) {
        logout();
      }
    } else {
      Alert.alert(
        'Log Out',
        'Are you sure you want to log out of EUE Schedule Sync?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Log Out', style: 'destructive', onPress: logout },
        ]
      );
    }
  };

  return (
    <TouchableOpacity
      onPress={handleLogout}
      style={{
        marginRight: 14,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 8,
        backgroundColor: '#DC2626',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 36,
      }}
      accessibilityLabel="Log Out"
    >
      <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>Log Out</Text>
    </TouchableOpacity>
  );
}

function MainTabs() {
  const { initialTab, user } = useContext(AuthContext);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.messages.getUnreadCount();
      const count = res?.total_unread || 0;
      setUnreadCount(count);

      // Dynamically update document title on web
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.title = count > 0 ? `(${count}) EUE` : 'EUE';
      }
    } catch {
      // Background poll silently catches errors
    }
  }, [user]);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 15000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  return (
    <Tab.Navigator
      initialRouteName={initialTab || 'Dashboard'}
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 6 },
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
        headerRight: () => <LogoutHeaderButton />,
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'EUE' }} />
      <Tab.Screen name="Schedule" component={ScheduleScreen} options={{ title: 'My Schedule' }} />
      <Tab.Screen name="Friends" component={FriendsScreen} options={{ title: 'Friends & Social' }} />
      <Tab.Screen
        name="Messages"
        component={MessagesInboxScreen}
        options={{
          title: 'Messages',
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: { backgroundColor: '#DC2626', color: '#fff', fontSize: 11, fontWeight: '700' },
        }}
      />
    </Tab.Navigator>
  );
}

function NavigationRoot() {
  const { user, loading, isNewUser } = useContext(AuthContext);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          isNewUser ? (
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
          ) : (
            <>
              <Stack.Screen name="MainTabs" component={MainTabs} />
              <Stack.Screen
                name="FriendSchedule"
                component={FriendScheduleScreen}
                options={({ navigation }) => ({
                  headerShown: true,
                  title: "Friend's Schedule",
                  headerStyle: { backgroundColor: colors.primary },
                  headerTintColor: '#fff',
                  headerTitleStyle: { fontWeight: '700' },
                  headerLeft: () => (
                    <TouchableOpacity
                      onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs'))}
                      style={{ paddingRight: 12, paddingVertical: 6 }}
                      accessibilityLabel="Go Back"
                    >
                      <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>← Back</Text>
                    </TouchableOpacity>
                  ),
                })}
              />
              <Stack.Screen
                name="Chat"
                component={ChatScreen}
                options={{ headerShown: false }}
              />
            </>
          )
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function MaintenanceScreen() {
  return (
    <View style={maintenanceStyles.container}>
      <View style={maintenanceStyles.card}>
        <View style={maintenanceStyles.badge}>
          <Text style={maintenanceStyles.badgeText}>🚧 UNDER MAINTENANCE</Text>
        </View>
        <Text style={maintenanceStyles.logo}>EUE</Text>
        <Text style={maintenanceStyles.title}>Schedule Sync</Text>
        <Text style={maintenanceStyles.subtitle}>
          European Universities in Egypt • Official Campus Launch Prep
        </Text>

        <View style={maintenanceStyles.divider} />

        <Text style={maintenanceStyles.body}>
          The site is temporarily closed while we make updates and finalize features before the official launch.
        </Text>

        <Text style={maintenanceStyles.note}>
          Student registration and schedule sync are temporarily paused. Thank you for your patience — we will be live soon! 🚀
        </Text>

        <View style={maintenanceStyles.footer}>
          <Text style={maintenanceStyles.footerText}>
            European Universities in Egypt (UoL • UCLan • UEL)
          </Text>
        </View>
      </View>
    </View>
  );
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (typeof console !== 'undefined' && console.error) {
      console.error('Unhandled UI Exception caught by ErrorBoundary:', error, errorInfo);
    }
  }

  handleReload = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.localStorage.removeItem('@eue_auth_token');
      window.location.reload();
    } else {
      this.setState({ hasError: false, error: null });
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={errorStyles.container}>
          <View style={errorStyles.card}>
            <Text style={errorStyles.icon}>⚠️</Text>
            <Text style={errorStyles.title}>Something went wrong</Text>
            <Text style={errorStyles.subtitle}>
              An unexpected display error occurred. You can safely reload the page to return to the sign in screen.
            </Text>
            {this.state.error?.message ? (
              <View style={errorStyles.detailsBox}>
                <Text style={errorStyles.detailsText}>{this.state.error.message}</Text>
              </View>
            ) : null}
            <TouchableOpacity
              style={errorStyles.button}
              onPress={this.handleReload}
              accessibilityLabel="Reload Application"
            >
              <Text style={errorStyles.buttonText}>🔄 Reload App</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  if (MAINTENANCE_MODE) {
    return <MaintenanceScreen />;
  }

  return (
    <ErrorBoundary>
      <AuthProvider>
        <NavigationRoot />
      </AuthProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
});

const maintenanceStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a', // Deep navy
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 32,
    maxWidth: 480,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  badge: {
    backgroundColor: '#78350f',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#f59e0b',
    marginBottom: 20,
  },
  badgeText: {
    color: '#fbbf24',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  logo: {
    fontSize: 36,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 4,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#38bdf8', // Light sky blue
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    width: '100%',
    marginVertical: 24,
  },
  body: {
    fontSize: 15,
    color: '#e2e8f0',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
    marginBottom: 12,
  },
  note: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 16,
    width: '100%',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
    textAlign: 'center',
  },
});

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 28,
    maxWidth: 440,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  icon: {
    fontSize: 36,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#f8fafc',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  detailsBox: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 10,
    width: '100%',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  detailsText: {
    fontSize: 12,
    color: '#f87171',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#1d4ed8',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
