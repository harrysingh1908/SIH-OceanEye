import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart3, MapPin, TrendingUp, MessageSquare, Download, Calendar, Filter, Bell } from 'lucide-react-native';

export default function AnalystDashboard() {
  const insets = useSafeAreaInsets();
  const [selectedTimeframe, setSelectedTimeframe] = useState('Week');
  const [selectedDataSource, setSelectedDataSource] = useState('All');

  const timeframes = ['Day', 'Week', 'Month', 'Quarter'];
  const dataSources = ['All', 'Social Media', 'Reports', 'Sensors'];

  const analyticsData = [
    { metric: 'Total Incidents', value: '247', change: '+12%', trend: 'up' },
    { metric: 'Response Time', value: '8.3 min', change: '-15%', trend: 'down' },
    { metric: 'Resolution Rate', value: '94.2%', change: '+3%', trend: 'up' },
    { metric: 'Social Mentions', value: '1,429', change: '+28%', trend: 'up' }
  ];

  const socialInsights = [
    {
      platform: 'Twitter',
      mentions: 856,
      sentiment: 'Positive',
      topTopic: 'Emergency Response',
      change: '+15%'
    },
    {
      platform: 'Facebook',
      mentions: 342,
      sentiment: 'Neutral',
      topTopic: 'Infrastructure',
      change: '+8%'
    },
    {
      platform: 'Instagram',
      mentions: 231,
      sentiment: 'Positive',
      topTopic: 'Community Support',
      change: '+22%'
    }
  ];

  const trendingTopics = [
    { topic: 'Power Outages', count: 45, severity: 'High' },
    { topic: 'Flooding Reports', count: 32, severity: 'Critical' },
    { topic: 'Traffic Incidents', count: 28, severity: 'Medium' },
    { topic: 'Weather Alerts', count: 19, severity: 'Low' },
    { topic: 'Emergency Services', count: 15, severity: 'Medium' }
  ];

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'Positive': return '#2DBE5D';
      case 'Neutral': return '#FF8800';
      case 'Negative': return '#FF4444';
      default: return '#6B6B6B';
    }
  };

  const getTrendColor = (trend) => {
    return trend === 'up' ? '#2DBE5D' : '#FF4444';
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'Critical': return '#FF0000';
      case 'High': return '#FF4444';
      case 'Medium': return '#FF8800';
      case 'Low': return '#2DBE5D';
      default: return '#6B6B6B';
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F8F9FA', paddingTop: insets.top }}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Analyst Dashboard</Text>
          <Text style={styles.headerSubtitle}>Data insights & analytics</Text>
        </View>
        <TouchableOpacity style={styles.notificationButton}>
          <Bell color="#0066FF" size={24} />
          <View style={styles.notificationBadge}>
            <Text style={styles.notificationText}>3</Text>
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {/* Controls */}
        <View style={styles.controlsContainer}>
          <View style={styles.controlSection}>
            <Text style={styles.controlLabel}>Timeframe:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {timeframes.map((timeframe) => (
                <TouchableOpacity
                  key={timeframe}
                  onPress={() => setSelectedTimeframe(timeframe)}
                  style={[
                    styles.controlButton,
                    selectedTimeframe === timeframe && styles.controlButtonActive
                  ]}
                >
                  <Text style={[
                    styles.controlButtonText,
                    selectedTimeframe === timeframe && styles.controlButtonTextActive
                  ]}>
                    {timeframe}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.controlSection}>
            <Text style={styles.controlLabel}>Data Source:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {dataSources.map((source) => (
                <TouchableOpacity
                  key={source}
                  onPress={() => setSelectedDataSource(source)}
                  style={[
                    styles.controlButton,
                    selectedDataSource === source && styles.controlButtonActive
                  ]}
                >
                  <Text style={[
                    styles.controlButtonText,
                    selectedDataSource === source && styles.controlButtonTextActive
                  ]}>
                    {source}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>

        {/* Map with Data Overlays */}
        <View style={styles.mapContainer}>
          <View style={styles.mapPlaceholder}>
            <MapPin color="#0066FF" size={48} />
            <Text style={styles.mapText}>Analytics Map View</Text>
            <Text style={styles.mapSubtext}>Incident patterns & hotspots</Text>
          </View>
          
          {/* Map Data Controls */}
          <View style={styles.mapControls}>
            <TouchableOpacity style={styles.mapControlButton}>
              <Text style={styles.mapControlText}>Heatmap</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mapControlButton}>
              <Text style={styles.mapControlText}>Clusters</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mapControlButton}>
              <Text style={styles.mapControlText}>Trends</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Key Metrics */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <BarChart3 color="#0066FF" size={20} />
            <Text style={styles.sectionTitle}>Key Metrics</Text>
            <TouchableOpacity style={styles.exportButton}>
              <Download color="#0066FF" size={16} />
              <Text style={styles.exportText}>Export</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.metricsGrid}>
            {analyticsData.map((metric, index) => (
              <View key={index} style={styles.metricCard}>
                <Text style={styles.metricLabel}>{metric.metric}</Text>
                <Text style={styles.metricValue}>{metric.value}</Text>
                <View style={styles.metricChange}>
                  <TrendingUp 
                    color={getTrendColor(metric.trend)} 
                    size={14}
                    style={{ transform: [{ rotate: metric.trend === 'down' ? '180deg' : '0deg' }] }}
                  />
                  <Text style={[styles.metricChangeText, { color: getTrendColor(metric.trend) }]}>
                    {metric.change}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Social Media Insights */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MessageSquare color="#0066FF" size={20} />
            <Text style={styles.sectionTitle}>Social Media Insights</Text>
          </View>
          
          {socialInsights.map((insight, index) => (
            <View key={index} style={styles.socialCard}>
              <View style={styles.socialHeader}>
                <Text style={styles.socialPlatform}>{insight.platform}</Text>
                <View style={[styles.sentimentBadge, { backgroundColor: getSentimentColor(insight.sentiment) }]}>
                  <Text style={styles.sentimentText}>{insight.sentiment}</Text>
                </View>
              </View>
              
              <View style={styles.socialMetrics}>
                <View style={styles.socialMetric}>
                  <Text style={styles.socialMetricValue}>{insight.mentions}</Text>
                  <Text style={styles.socialMetricLabel}>Mentions</Text>
                </View>
                <View style={styles.socialMetric}>
                  <Text style={styles.socialMetricValue}>{insight.change}</Text>
                  <Text style={styles.socialMetricLabel}>Change</Text>
                </View>
              </View>
              
              <Text style={styles.socialTopic}>Top Topic: {insight.topTopic}</Text>
            </View>
          ))}
        </View>

        {/* Trending Topics */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <TrendingUp color="#0066FF" size={20} />
            <Text style={styles.sectionTitle}>Trending Topics</Text>
          </View>
          
          {trendingTopics.map((topic, index) => (
            <View key={index} style={styles.topicCard}>
              <View style={styles.topicHeader}>
                <View style={[styles.severityIndicator, { backgroundColor: getSeverityColor(topic.severity) }]} />
                <Text style={styles.topicName}>{topic.topic}</Text>
                <View style={styles.topicCount}>
                  <Text style={styles.topicCountText}>{topic.count}</Text>
                </View>
              </View>
              
              <View style={styles.topicBar}>
                <View 
                  style={[
                    styles.topicProgress, 
                    { 
                      width: `${(topic.count / 50) * 100}%`,
                      backgroundColor: getSeverityColor(topic.severity)
                    }
                  ]} 
                />
              </View>
            </View>
          ))}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsContainer}>
            <TouchableOpacity style={styles.actionCard}>
              <Download color="#0066FF" size={24} />
              <Text style={styles.actionText}>Generate Report</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard}>
              <Calendar color="#0066FF" size={24} />
              <Text style={styles.actionText}>Schedule Analysis</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard}>
              <Filter color="#0066FF" size={24} />
              <Text style={styles.actionText}>Advanced Filters</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2B2B2B',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B6B6B',
    marginTop: 2,
  },
  notificationButton: {
    position: 'relative',
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#FF4444',
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  controlsContainer: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginTop: 20,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  controlSection: {
    marginBottom: 12,
  },
  controlLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B6B6B',
    marginBottom: 8,
  },
  controlButton: {
    backgroundColor: '#F7F8FB',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E6EC',
    marginRight: 8,
  },
  controlButtonActive: {
    backgroundColor: '#0066FF',
    borderColor: '#0066FF',
  },
  controlButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B6B6B',
  },
  controlButtonTextActive: {
    color: 'white',
  },
  mapContainer: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  mapPlaceholder: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  mapText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2B2B2B',
    marginTop: 12,
  },
  mapSubtext: {
    fontSize: 14,
    color: '#6B6B6B',
    marginTop: 4,
  },
  mapControls: {
    flexDirection: 'row',
    padding: 16,
    justifyContent: 'space-around',
  },
  mapControlButton: {
    backgroundColor: '#F7F8FB',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E6EC',
  },
  mapControlText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#0066FF',
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2B2B2B',
    marginLeft: 8,
    flex: 1,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F8FB',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E6EC',
  },
  exportText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#0066FF',
    marginLeft: 4,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  metricCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    width: '48%',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  metricLabel: {
    fontSize: 12,
    color: '#6B6B6B',
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2B2B2B',
    marginBottom: 4,
  },
  metricChange: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricChangeText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  socialCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  socialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  socialPlatform: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2B2B2B',
  },
  sentimentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  sentimentText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  socialMetrics: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  socialMetric: {
    marginRight: 24,
  },
  socialMetricValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2B2B2B',
  },
  socialMetricLabel: {
    fontSize: 12,
    color: '#6B6B6B',
  },
  socialTopic: {
    fontSize: 12,
    color: '#6B6B6B',
    fontStyle: 'italic',
  },
  topicCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  topicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  severityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  topicName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2B2B2B',
    flex: 1,
  },
  topicCount: {
    backgroundColor: '#F7F8FB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  topicCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0066FF',
  },
  topicBar: {
    height: 4,
    backgroundColor: '#F0F0F0',
    borderRadius: 2,
  },
  topicProgress: {
    height: '100%',
    borderRadius: 2,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  actionCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#2B2B2B',
    marginTop: 8,
    textAlign: 'center',
  },
});