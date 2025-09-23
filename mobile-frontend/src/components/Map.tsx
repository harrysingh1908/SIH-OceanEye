import React, { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import * as Location from 'expo-location'
import { useReports } from '../hooks/useReports'
import type { ReportStatus } from '../types/supabase'

interface MapProps {
  onLocationSelect?: (location: { latitude: number; longitude: number }) => void;
  initialLocation?: { latitude: number; longitude: number };
}

const statusColors: Record<ReportStatus, string> = {
  pending: '#FFA500',
  validated: '#00FF00',
  false: '#FF0000',
  resolved: '#0000FF'
}

export function Map({ onLocationSelect, initialLocation }: MapProps) {
  const [location, setLocation] = useState(initialLocation || {
    latitude: 20.5937,
    longitude: 78.9629,
  })
  const mapRef = useRef<MapView>(null)
  const { reports, loading } = useReports()

  useEffect(() => {
    const getLocation = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        return
      }

      const currentLocation = await Location.getCurrentPositionAsync({})
      const newLocation = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      }
      setLocation(newLocation)
      
      mapRef.current?.animateToRegion({
        ...newLocation,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      })
    }

    if (!initialLocation) {
      getLocation()
    }
  }, [initialLocation])

  const parseLocation = (locationStr: string) => {
    try {
      // Handle POINT(lng lat) format
      if (locationStr.includes('POINT')) {
        const coords = locationStr.replace('POINT(', '').replace(')', '').split(' ')
        return {
          latitude: parseFloat(coords[1]),
          longitude: parseFloat(coords[0])
        }
      }
      // Handle "lat,lng" format
      const [lat, lng] = locationStr.split(',')
      return {
        latitude: parseFloat(lat),
        longitude: parseFloat(lng)
      }
    } catch (e) {
      console.error('Error parsing location:', e)
      return location // fallback to current location
    }
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          ...location,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
        onPress={(e) => onLocationSelect?.(e.nativeEvent.coordinate)}
        showsUserLocation
        showsMyLocationButton
      >
        {reports?.map((report) => (
          <Marker
            key={report.id}
            coordinate={parseLocation(report.location)}
            pinColor={statusColors[report.status]}
            title={report.description}
            description={`Status: ${report.status}`}
          />
        ))}
      </MapView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 12,
  },
  map: {
    width: '100%',
    height: '100%',
  },
})