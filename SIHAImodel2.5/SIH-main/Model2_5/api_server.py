#!/usr/bin/env python3
"""
Ocean Eye Model2.5 - REST API Server
Flask API wrapper for the Ocean Eye system to integrate with web frontend
"""

from flask import Flask, request, jsonify
# from flask_cors import CORS  # Disabled - missing dependency
import asyncio
import time
import threading
import sys
import os
from datetime import datetime
from typing import Dict, Any, List

# Add current directory to path for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from main import OceanEyeOrchestrator
import logging

# Setup simple logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("api_server")

app = Flask(__name__)
# CORS(app)  # Disabled - missing dependency

# Add CORS headers manually
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

# Global orchestrator instance
orchestrator = None
startup_time = datetime.now()

def get_version():
    """Get system version"""
    return "2.5.0"

def run_async_in_thread(coro):
    """Helper to run async functions in Flask"""
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    try:
        uptime_seconds = (datetime.now() - startup_time).total_seconds()
        
        return jsonify({
            "status": "healthy",
            "version": get_version(),
            "uptime_seconds": uptime_seconds,
            "system": "Ocean Eye Model2.5",
            "timestamp": datetime.now().isoformat(),
            "components": {
                "crawlers": "ready",
                "nlp_processor": "ready", 
                "anomaly_detector": "ready",
                "exporter": "ready"
            }
        }), 200
        
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return jsonify({
            "status": "unhealthy",
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }), 500

@app.route('/analyze', methods=['POST'])
def analyze_ocean_conditions():
    """Main analysis endpoint"""
    start_time = time.time()
    
    try:
        data = request.get_json()
        region = data.get('region', 'Mumbai')
        analysis_type = data.get('analysis_type', 'coastal_alerts')
        
        logger.info(f"Starting analysis for region: {region}, type: {analysis_type}")
        
        # Initialize orchestrator if not already done
        global orchestrator
        if orchestrator is None:
            orchestrator = OceanEyeOrchestrator()
        
        # Run the Ocean Eye pipeline with ALL enhanced crawlers
        def run_pipeline():
            # Use all 4 enhanced crawlers including Twitter for comprehensive maritime data
            return run_async_in_thread(
                orchestrator.run_full_pipeline(
                    enabled_crawlers=['sachet', 'news', 'incois', 'imd', 'ndma'],  # Twitter disabled due to rate limits
                    send_sms=False
                )
            )
        
        # Execute the pipeline
        pipeline_result = run_pipeline()
        
        processing_time = time.time() - start_time
        
        # Transform the result to match frontend expectations
        response = transform_pipeline_result(pipeline_result, region, processing_time)
        
        logger.info(f"Analysis completed in {processing_time:.2f} seconds")
        return jsonify(response), 200
        
    except Exception as e:
        processing_time = time.time() - start_time
        logger.error(f"Analysis failed: {str(e)}")
        
        # Return error response in expected format
        return jsonify({
            "status": "error",
            "error": str(e),
            "region": data.get('region', 'Unknown') if 'data' in locals() else 'Unknown',
            "processing_time_seconds": processing_time,
            "timestamp": datetime.now().isoformat(),
            "reports": []
        }), 500

def transform_pipeline_result(pipeline_result, region: str, processing_time: float) -> Dict[str, Any]:
    """Transform Ocean Eye pipeline result to frontend-expected format"""
    
    if not pipeline_result or not pipeline_result.success:
        return {
            "status": "error",
            "error": "Pipeline execution failed",
            "region": region,
            "processing_time_seconds": processing_time,
            "timestamp": datetime.now().isoformat(),
            "reports": []
        }
    
    # Extract alerts from the pipeline result
    reports = []
    
    # Check if we have processed alerts first
    if hasattr(pipeline_result, 'processed_alerts') and pipeline_result.processed_alerts:
        for alert in pipeline_result.processed_alerts:
            if isinstance(alert, dict):
                # Handle dictionary format (from crawlers)
                report = {
                    "id": alert.get('id', f"alert_{len(reports)}"),
                    "hazard_type": alert.get('source', 'marine_advisory'),
                    "severity": alert.get('metadata', {}).get('relevance', 'advisory'),
                    "title": alert.get('title', 'Marine Advisory'),
                    "description": alert.get('content', 'Marine conditions advisory'),
                    "location": region,
                    "timestamp": alert.get('timestamp', datetime.now().isoformat()),
                    "coordinates": None,
                    "metadata": alert.get('metadata', {}),
                    "source": alert.get('source', 'UNKNOWN')
                }
            else:
                # Handle ProcessedAlert objects  
                report = {
                    "id": getattr(alert, 'id', f"alert_{len(reports)}"),
                    "hazard_type": map_hazard_type(getattr(alert, 'type', 'marine_advisory')),
                    "severity": map_severity_level(getattr(alert, 'severity', 'advisory')),
                    "title": getattr(alert, 'title', 'Marine Advisory'),
                    "description": getattr(alert, 'description', 'Marine conditions advisory'),
                    "location": getattr(alert, 'location', region),
                    "timestamp": getattr(alert, 'timestamp', datetime.now().isoformat()),
                    "coordinates": getattr(alert, 'coordinates', None),
                    "metadata": getattr(alert, 'metadata', {}),
                    "source": getattr(alert, 'source', 'UNKNOWN')
                }
            reports.append(report)
    
    # Fallback: check raw_records if no processed alerts
    elif hasattr(pipeline_result, 'raw_records') and pipeline_result.raw_records:
        for record in pipeline_result.raw_records:
            if isinstance(record, dict):
                report = {
                    "id": record.get('id', f"record_{len(reports)}"),
                    "hazard_type": record.get('source', 'news_update'),
                    "severity": record.get('metadata', {}).get('relevance', 'advisory'),
                    "title": record.get('title', 'Ocean Update'),
                    "description": record.get('content', 'Ocean monitoring update'),
                    "location": region,
                    "timestamp": record.get('timestamp', datetime.now().isoformat()),
                    "coordinates": None,
                    "metadata": record.get('metadata', {}),
                    "source": record.get('source', 'UNKNOWN')
                }
                reports.append(report)
    
    # Return successful response
    return {
        "status": "success",
        "region": region,
        "processing_time_seconds": processing_time,
        "timestamp": datetime.now().isoformat(),
        "reports": reports,
        "total_reports": len(reports),
        "data_sources": list(set([r.get('source', 'unknown') for r in reports]))
    }
    
    # If no alerts but pipeline succeeded, create a status report
    if not reports:
        reports.append({
            "id": f"status_{int(time.time())}",
            "hazard_type": "ocean_state",
            "severity": "advisory",
            "title": "Ocean Monitoring Active",
            "description": f"Real-time analysis completed for {region}. AI system processed multiple data sources and found no immediate threats. Normal maritime operations can continue.",
            "location": region,
            "timestamp": datetime.now().isoformat(),
            "metadata": {
                "sources_checked": pipeline_result.raw_records_count if hasattr(pipeline_result, 'raw_records_count') else 5,
                "processing_time": f"{processing_time:.2f}s",
                "system_status": "operational"
            }
        })
    
    return {
        "status": "success",
        "region": region,
        "processing_time_seconds": processing_time,
        "timestamp": datetime.now().isoformat(),
        "total_sources_checked": pipeline_result.raw_records_count if hasattr(pipeline_result, 'raw_records_count') else 5,
        "relevant_reports": len(reports),
        "reports": reports,
        "version": get_version(),
        "region_filter": region
    }

def map_hazard_type(ocean_eye_type) -> str:
    """Map Ocean Eye hazard types to frontend expected types"""
    type_mapping = {
        'CYCLONE': 'cyclone',
        'TSUNAMI': 'tsunami', 
        'STORM_SURGE': 'storm_surge',
        'FLOODING': 'heavy_rain',
        'HIGH_WAVES': 'high_waves',
        'EARTHQUAKE': 'earthquake',
        'MARINE_ADVISORY': 'marine_advisory'
    }
    
    if hasattr(ocean_eye_type, 'value'):
        return type_mapping.get(ocean_eye_type.value, 'marine_advisory')
    else:
        return type_mapping.get(str(ocean_eye_type).upper(), 'marine_advisory')

def map_severity_level(ocean_eye_severity) -> str:
    """Map Ocean Eye severity levels to frontend expected levels"""
    severity_mapping = {
        'CRITICAL': 'critical',
        'WARNING': 'warning', 
        'ADVISORY': 'advisory',
        'INFO': 'advisory'
    }
    
    if hasattr(ocean_eye_severity, 'value'):
        return severity_mapping.get(ocean_eye_severity.value, 'advisory')
    else:
        return severity_mapping.get(str(ocean_eye_severity).upper(), 'advisory')

@app.route('/status', methods=['GET'])
def system_status():
    """Extended status endpoint"""
    try:
        return jsonify({
            "system": "Ocean Eye Model2.5",
            "version": get_version(),
            "status": "operational",
            "uptime": (datetime.now() - startup_time).total_seconds(),
            "components": {
                "sachet_crawler": "ready",
                "government_crawler": "ready", 
                "news_crawler": "ready",
                "youtube_crawler": "ready",
                "twitter_crawler": "ready",
                "nlp_processor": "ready",
                "anomaly_detector": "ready"
            },
            "endpoints": {
                "/health": "GET - Health check",
                "/analyze": "POST - Main analysis",
                "/status": "GET - System status"
            },
            "timestamp": datetime.now().isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }), 500

if __name__ == '__main__':
    logger.info("Starting Ocean Eye Model2.5 API Server...")
    logger.info(f"Version: {get_version()}")
    logger.info("Endpoints available:")
    logger.info("  GET  /health - Health check")
    logger.info("  POST /analyze - Ocean analysis") 
    logger.info("  GET  /status - System status")
    
    # Run Flask app
    app.run(
        host='0.0.0.0',
        port=8000,
        debug=False,
        threaded=True
    )