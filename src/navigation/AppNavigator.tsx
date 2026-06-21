import React, { useEffect } from 'react';
import { Text as RNText } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuthStore } from '../store/authStore';
import { loadTokens } from '../services/authService';
import { startSyncWatcher, stopSyncWatcher } from '../services/syncService';
import { setupNotifications } from '../services/notificationService';
import { useTheme } from '../context/ThemeContext';

import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import TodaysRouteScreen from '../screens/TodaysRouteScreen';
import AssignedOrdersScreen from '../screens/AssignedOrdersScreen';
import OrderDetailsScreen from '../screens/OrderDetailsScreen';
import OTPDeliveryScreen from '../screens/OTPDeliveryScreen';
import PODCaptureScreen from '../screens/PODCaptureScreen';
import PhotoCaptureScreen from '../screens/PhotoCaptureScreen';
import CashCollectionScreen from '../screens/CashCollectionScreen';
import ExceptionManagementScreen from '../screens/ExceptionManagementScreen';
import EODReconciliationScreen from '../screens/EODReconciliationScreen';
import CustomerPreferencesScreen from '../screens/CustomerPreferencesScreen';
import DeliveryValidationScreen from '../screens/DeliveryValidationScreen';
import SupervisorOverrideScreen from '../screens/SupervisorOverrideScreen';
import SOSScreen from '../screens/SOSScreen';
import IncidentReportScreen from '../screens/IncidentReportScreen';
import EmergencyContactsScreen from '../screens/EmergencyContactsScreen';
import SupervisorIncidentDashboard from '../screens/SupervisorIncidentDashboard';
import ShiftClockScreen from '../screens/ShiftClockScreen';
import AttendanceHistoryScreen from '../screens/AttendanceHistoryScreen';
import ShiftSummaryScreen from '../screens/ShiftSummaryScreen';
import ReturnsListScreen from '../screens/ReturnsListScreen';
import ReturnDetailScreen from '../screens/ReturnDetailScreen';
import ReturnPickupScreen from '../screens/ReturnPickupScreen';
import ReturnVerificationScreen from '../screens/ReturnVerificationScreen';
import CreateReturnScreen from '../screens/CreateReturnScreen';
import RiderDashboardScreen from '../screens/RiderDashboardScreen';
import EarningsScreen from '../screens/EarningsScreen';
import IncentivesScreen from '../screens/IncentivesScreen';
import RatingsScreen from '../screens/RatingsScreen';
import TrainingDocumentsScreen from '../screens/TrainingDocumentsScreen';

import type { RootStackParamList, AuthStackParamList, MainStackParamList, MainTabParamList } from '../types';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_ICONS: Record<string, string> = { HomeTab: '⊞', RouteTab: '⇢', OrdersTab: '☰' };

function TabIcon({ label, color }: { label: string; color: string }): React.JSX.Element {
  return <RNText style={{ fontSize: 20, color }}>{label}</RNText>;
}

function AuthNavigator(): React.JSX.Element {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
    </AuthStack.Navigator>
  );
}

function TabNavigator(): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const },
        tabBarIcon: ({ color }: { color: string }) => (
          <TabIcon label={TAB_ICONS[route.name] ?? '•'} color={color} />
        ),
      })}
    >
      <Tab.Screen name="HomeTab" component={DashboardScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="RouteTab" component={TodaysRouteScreen} options={{ title: 'Route' }} />
      <Tab.Screen name="OrdersTab" component={AssignedOrdersScreen} options={{ title: 'Orders' }} />
    </Tab.Navigator>
  );
}

function MainNavigator(): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <MainStack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <MainStack.Screen name="Dashboard" component={TabNavigator as React.ComponentType} />
      <MainStack.Screen name="TodaysRoute" component={TodaysRouteScreen} />
      <MainStack.Screen name="AssignedOrders" component={AssignedOrdersScreen} />
      <MainStack.Screen name="OrderDetails" component={OrderDetailsScreen} />
      <MainStack.Screen name="CustomerPreferences" component={CustomerPreferencesScreen} />
      <MainStack.Screen name="DeliveryValidation" component={DeliveryValidationScreen} />
      <MainStack.Screen
        name="SupervisorOverride"
        component={SupervisorOverrideScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <MainStack.Screen
        name="OTPDelivery"
        component={OTPDeliveryScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <MainStack.Screen
        name="PODCapture"
        component={PODCaptureScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <MainStack.Screen
        name="PhotoCapture"
        component={PhotoCaptureScreen}
        options={{ presentation: 'fullScreenModal' }}
      />
      <MainStack.Screen
        name="CashCollection"
        component={CashCollectionScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <MainStack.Screen
        name="ExceptionManagement"
        component={ExceptionManagementScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <MainStack.Screen name="EODReconciliation" component={EODReconciliationScreen} />
      <MainStack.Screen
        name="SOSScreen"
        component={SOSScreen}
        options={{ presentation: 'fullScreenModal', animation: 'fade' }}
      />
      <MainStack.Screen
        name="IncidentReport"
        component={IncidentReportScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <MainStack.Screen name="EmergencyContacts" component={EmergencyContactsScreen} />
      <MainStack.Screen name="SupervisorIncidentDashboard" component={SupervisorIncidentDashboard} />
      <MainStack.Screen name="ShiftClock" component={ShiftClockScreen} />
      <MainStack.Screen name="AttendanceHistory" component={AttendanceHistoryScreen} />
      <MainStack.Screen
        name="ShiftSummary"
        component={ShiftSummaryScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <MainStack.Screen name="ReturnsList" component={ReturnsListScreen} />
      <MainStack.Screen name="ReturnDetail" component={ReturnDetailScreen} />
      <MainStack.Screen name="ReturnPickup" component={ReturnPickupScreen} />
      <MainStack.Screen name="ReturnVerification" component={ReturnVerificationScreen} />
      <MainStack.Screen
        name="CreateReturn"
        component={CreateReturnScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <MainStack.Screen name="RiderDashboard" component={RiderDashboardScreen} />
      <MainStack.Screen name="Earnings" component={EarningsScreen} />
      <MainStack.Screen name="Incentives" component={IncentivesScreen} />
      <MainStack.Screen name="Ratings" component={RatingsScreen} />
      <MainStack.Screen name="TrainingDocuments" component={TrainingDocumentsScreen} />
    </MainStack.Navigator>
  );
}

export default function AppNavigator(): React.JSX.Element {
  const { isAuthenticated, isLoading, hydrate, setTokens, setLoading } = useAuthStore();

  useEffect(() => {
    const init = async () => {
      try { hydrate(); } catch (_) { setLoading(false); }
      try {
        const tokens = await loadTokens();
        if (tokens) { setTokens(tokens.access_token, tokens.refresh_token); }
      } catch (_) {}
      try { await setupNotifications(); } catch (_) {}
      try { startSyncWatcher(); } catch (_) {}
    };

    init();

    return () => { try { stopSyncWatcher(); } catch (_) {} };
  }, []);

  if (isLoading) return <></>;

  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <RootStack.Screen name="Main" component={MainNavigator} />
        ) : (
          <RootStack.Screen name="Auth" component={AuthNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
