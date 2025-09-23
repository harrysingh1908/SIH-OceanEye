import { Tabs } from 'expo-router';
import { MapPin, AlertTriangle, BarChart3, User } from 'lucide-react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderColor: '#E5E7EB',
          paddingTop: 4,
        },
        tabBarActiveTintColor: '#0066FF',
        tabBarInactiveTintColor: '#6B6B6B',
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      }}
    >
      <Tabs.Screen
        name="citizen"
        options={{
          title: 'Citizen',
          tabBarIcon: ({ color }) => (
            <MapPin color={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="official"
        options={{
          title: 'Official',
          tabBarIcon: ({ color }) => (
            <AlertTriangle color={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="analyst"
        options={{
          title: 'Analyst',
          tabBarIcon: ({ color }) => (
            <BarChart3 color={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => (
            <User color={color} size={24} />
          ),
        }}
      />
      
      {/* Hidden routes - not shown in tab bar */}
      <Tabs.Screen
        name="index"
        options={{
          href: null, // This hides it from the tab bar
        }}
      />
      <Tabs.Screen
        name="+not-found"
        options={{
          href: null, // This hides it from the tab bar
        }}
      />
    </Tabs>
  );
}