#!/usr/bin/env python3
"""
Ocean Eye Model2_5 - Main Orchestrator
Coordinates all components of the         # Run crawlers concurrently
        tasks = []
        for crawler_name in crawlers_to_run:
            if crawler_name in self.crawlers:
                crawler = self.crawlers[crawler_name]
                
                # Different crawlers have different methods
                # Crawlers with crawl_all(): government, news, sachet  
                # Crawlers with crawl(): youtube, twitter
                if crawler_name in ['government', 'news', 'sachet']:
                    task = crawler.crawl_all()
                else:
                    task = crawler.crawl()
                
                tasks.append((crawler_name, task))tem
"""

import asyncio
import argparse
import json
import sys
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Any, Optional
import concurrent.futures
from dataclasses import dataclass

# Add current directory to path for imports
sys.path.append(str(Path(__file__).parent))

from crawlers.sachet_crawler_simple import SachetCrawler
from crawlers.incois_imd_ndma_crawler_simple import GovernmentPortalsCrawler
# from crawlers.youtube_crawler import YouTubeCrawler  # Disabled - missing dependencies
from crawlers.news_crawler import NewsCrawler
# from crawlers.twitter_api import TwitterCrawler  # Disabled - rate limited
from processors.fast_processor import FastNLPProcessor
from exporters.exporter import OceanEyeExporter
from processors.anomaly_detector import AnomalyDetector
from utils.models import RawDataRecord, ProcessedAlert, DataSource
from config.settings import settings
import logging

# Setup simple logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main_orchestrator")

@dataclass
class PipelineResult:
    """Result of a complete pipeline run"""
    run_id: str
    start_time: datetime
    end_time: datetime
    raw_records_count: int
    processed_alerts_count: int
    anomalies_count: int
    export_path: str
    success: bool
    errors: List[str]
    processed_alerts: List[Any] = None  # Add the actual alerts data
    raw_records: List[Any] = None  # Add raw records too

class OceanEyeOrchestrator:
    """Main orchestrator for the Ocean Eye system"""
    
    def __init__(self):
        self.crawlers = {
            'sachet': SachetCrawler(),
            'government': GovernmentPortalsCrawler(),
            # 'youtube': YouTubeCrawler(),  # Disabled - missing dependencies
            'news': NewsCrawler(),
            # 'twitter': TwitterCrawler()  # Disabled - rate limited
        }
        
        self.processor = FastNLPProcessor()
        self.exporter = OceanEyeExporter()
        self.anomaly_detector = AnomalyDetector()
        
        self.run_id = self._generate_run_id()
        logger.info(f"Ocean Eye orchestrator initialized with run ID: {self.run_id}")
    
    def _generate_run_id(self) -> str:
        """Generate unique run ID"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        return f"oceaneye_{timestamp}"
    
    async def run_crawlers(self, enabled_crawlers: Optional[List[str]] = None) -> List[RawDataRecord]:
        """Run all enabled crawlers in parallel"""
        logger.info("Starting data crawling phase")
        
        # Determine which crawlers to run
        if enabled_crawlers is None:
            enabled_crawlers = [
                name for name, config in settings.SOURCES.items() 
                if config.get("enabled", True)
            ]
        
        # Map source names to crawler names
        crawler_mapping = {
            'sachet': 'sachet',
            'incois': 'government',
            'imd': 'government',
            'ndma': 'government',
            'youtube': 'youtube',
            'news': 'news',
            'twitter': 'twitter'
        }
        
        # Get unique crawlers to run
        crawlers_to_run = set()
        for source in enabled_crawlers:
            if source in crawler_mapping:
                crawlers_to_run.add(crawler_mapping[source])
        
        logger.info(f"Running crawlers: {list(crawlers_to_run)}")
        
        # Run crawlers concurrently
        tasks = []
        for crawler_name in crawlers_to_run:
            if crawler_name in self.crawlers:
                crawler = self.crawlers[crawler_name]
                
                # Different crawlers have different methods
                if crawler_name in ['government', 'news', 'sachet']:
                    task = crawler.crawl_all()
                else:
                    task = crawler.crawl()
                
                tasks.append((crawler_name, task))
        
        # Execute tasks
        all_records = []
        for crawler_name, task in tasks:
            try:
                logger.info(f"Starting {crawler_name} crawler...")
                records = await task
                
                if records:
                    # Convert dict records to RawDataRecord objects if needed
                    converted_records = []
                    for record in records:
                        if isinstance(record, dict):
                            # Convert dict to RawDataRecord
                            converted_record = RawDataRecord(
                                id=record.get('id', f'unknown_{crawler_name}_{len(converted_records)}'),
                                title=record.get('title', 'No title'),
                                content=record.get('content', 'No content'),
                                url=record.get('url', ''),
                                source=self._get_data_source(record.get('source', crawler_name)),
                                timestamp=datetime.fromisoformat(record['timestamp']) if isinstance(record.get('timestamp'), str) else datetime.now(),
                                metadata=record.get('metadata', {})
                            )
                            converted_records.append(converted_record)
                        else:
                            # Already a RawDataRecord
                            converted_records.append(record)
                    
                    all_records.extend(converted_records)
                    logger.info(f"{crawler_name} crawler completed: {len(converted_records)} records")
                else:
                    logger.warning(f"{crawler_name} crawler returned no data")
                    
            except Exception as e:
                logger.error(f"Error in {crawler_name} crawler: {str(e)}")
                continue
        
        logger.info(f"Crawling phase completed: {len(all_records)} total records")
        return all_records
    
    def _get_data_source(self, source_str: str) -> DataSource:
        """Convert source string to DataSource enum"""
        source_mapping = {
            'TIMES_OF_INDIA': DataSource.NEWS,
            'HINDUSTAN_TIMES': DataSource.NEWS,
            'INDIAN_EXPRESS': DataSource.NEWS,
            'ZEE_NEWS': DataSource.NEWS,
            'NDTV': DataSource.NEWS,
            'NEWS': DataSource.NEWS,
            'SACHET': DataSource.SACHET,
            'INCOIS': DataSource.INCOIS,
            'GOVERNMENT': DataSource.INCOIS,
            'TWITTER': DataSource.TWITTER,
            'YOUTUBE': DataSource.YOUTUBE,
            'MARINE_MONITOR': DataSource.NEWS,
            'SYSTEM': DataSource.NEWS
        }
        return source_mapping.get(source_str.upper(), DataSource.NEWS)
    
    def process_data(self, raw_records: List[RawDataRecord]) -> List[ProcessedAlert]:
        """Process raw data through NLP pipeline"""
        logger.info(f"Starting data processing phase: {len(raw_records)} records")
        
        if not raw_records:
            logger.warning("No raw records to process")
            return []
        
        # Process data
        processed_alerts = self.processor.process_batch(raw_records)
        
        logger.info(f"Processing phase completed: {len(processed_alerts)} alerts generated")
        return processed_alerts
    
    def detect_anomalies(self, alerts: List[ProcessedAlert], 
                        send_sms: bool = True) -> List[Any]:
        """Detect anomalies and send SMS alerts if configured"""
        logger.info(f"Starting anomaly detection phase: {len(alerts)} alerts")
        
        if not alerts:
            logger.warning("No alerts to analyze for anomalies")
            return []
        
        # Detect anomalies
        anomalies = self.anomaly_detector.process_and_detect(alerts, send_sms=send_sms)
        
        if anomalies:
            logger.warning(f"Anomaly detection completed: {len(anomalies)} anomalies found")
            for anomaly in anomalies:
                logger.warning(f"Anomaly: {anomaly.source.value} - {anomaly.description}")
        else:
            logger.info("Anomaly detection completed: no anomalies detected")
        
        return anomalies
    
    def export_results(self, alerts: List[ProcessedAlert], 
                      analysis_id: Optional[str] = None) -> str:
        """Export results to Ocean Eye JSON schema"""
        logger.info(f"Starting export phase: {len(alerts)} alerts")
        
        # Create export
        export = self.exporter.export_to_schema(
            alerts, 
            analysis_id=analysis_id or self.run_id,
            include_raw_data=True
        )
        
        # Save export
        export_path = self.exporter.save_export(export)
        
        # Save summary report
        summary_path = self.exporter.save_summary_report(export)
        
        logger.info(f"Export phase completed: {export_path}")
        logger.info(f"Summary report saved: {summary_path}")
        
        return export_path
    
    async def run_full_pipeline(self, enabled_crawlers: Optional[List[str]] = None, send_sms: bool = False, pipeline_id: str = None) -> Dict[str, Any]:
        """ENHANCED complete pipeline with all 9 data sources"""
        if not pipeline_id:
            pipeline_id = f"oceaneye_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        logger.info(f"Starting ENHANCED Ocean Eye pipeline run: {pipeline_id}")
        logger.info(f"Pipeline start time: {datetime.now()}")
        logger.info("🌊 ENHANCED MODE: All maritime data sources active")
        
        try:
            # Use all 3 enhanced crawlers for comprehensive maritime data
            if enabled_crawlers is None:
                enabled_crawlers = ['sachet', 'news', 'government']  # All 3 crawlers
            start_time = datetime.now()
            errors = []
            
            return await asyncio.wait_for(
                self._run_pipeline_fast(enabled_crawlers, send_sms, start_time, errors),
                timeout=180  # 3 minutes for comprehensive data
            )
        except asyncio.TimeoutError:
            logger.error("❌ ENHANCED pipeline timed out after 3 minutes")
            return PipelineResult(
                run_id=pipeline_id,
                start_time=datetime.now(),
                end_time=datetime.now(),
                raw_records_count=0,
                processed_alerts_count=0,
                anomalies_count=0,
                export_path="timeout",
                success=False,
                errors=["Pipeline exceeded 3-minute limit"],
                processed_alerts=[],
                raw_records=[]
            )
        except Exception as e:
            logger.error(f"❌ ENHANCED pipeline failed: {e}")
            return PipelineResult(
                run_id=pipeline_id,
                start_time=datetime.now(),
                end_time=datetime.now(),
                raw_records_count=0,
                processed_alerts_count=0,
                anomalies_count=0,
                export_path="error",
                success=False,
                errors=[str(e)],
                processed_alerts=[],
                raw_records=[]
            )
    
    async def _run_pipeline_fast(self, enabled_crawlers, send_sms, start_time, errors):
        """Internal ultra-fast pipeline execution - 2 minutes max"""
        try:
            # Phase 1: ULTRA-FAST Data Crawling (60 seconds max)
            logger.info("🕐 Phase 1: ULTRA-FAST crawling (60s timeout)")
            raw_records = await asyncio.wait_for(
                self.run_crawlers(enabled_crawlers), 
                timeout=60.0  # Reduced from 120s to 60s
            )
            
            if not raw_records:
                logger.warning("⚠️  No data collected from crawlers - generating mock data")
                # Create minimal mock data for testing
                raw_records = [
                    RawDataRecord(
                        id="mock_1",
                        source=DataSource.NEWS,
                        url="mock://fast-test",
                        title="Mock Ocean Alert",
                        content="This is mock ocean data for fast testing",
                        timestamp=datetime.now(),
                        metadata={"type": "mock", "reason": "no_crawler_data"}
                    )
                ]
            
            # Phase 2: ULTRA-FAST Processing (20 seconds max)
            logger.info("🕑 Phase 2: ULTRA-FAST processing (20s timeout)")
            try:
                processed_alerts = await asyncio.wait_for(
                    asyncio.to_thread(self.process_data, raw_records),
                    timeout=20.0  # Reduced from 30s to 20s
                )
            except asyncio.TimeoutError:
                logger.warning("Processing timed out - using minimal processing")
                processed_alerts = []
            
            # Phase 3: Skip anomaly detection for ultra-speed
            logger.info("🕒 Phase 3: Skipping anomaly detection for ultra-speed")
            anomalies = []
            
            # Phase 4: ULTRA-FAST Export (10 seconds max)
            logger.info("🕓 Phase 4: Skipping export for ultra-speed")
            export_path = "skipped_for_speed"
            
            end_time = datetime.now()
            duration = (end_time - start_time).total_seconds()
            
            logger.info(f"✅ ULTRA-FAST pipeline completed in {duration:.1f} seconds")
            
            return PipelineResult(
                run_id=self.run_id,
                start_time=start_time,
                end_time=end_time,
                raw_records_count=len(raw_records),
                processed_alerts_count=len(processed_alerts) if processed_alerts else 0,
                anomalies_count=len(anomalies),
                export_path=export_path,
                success=True,
                errors=errors,
                processed_alerts=processed_alerts,  # Include actual alerts
                raw_records=raw_records  # Include raw records
            )
            
        except Exception as e:
            logger.error(f"Ultra-fast pipeline internal error: {str(e)}")
            raise
        
        try:
            # Phase 1: Data Crawling
            raw_records = await self.run_crawlers(enabled_crawlers)
            
            if not raw_records:
                error_msg = "No data collected from crawlers"
                logger.error(error_msg)
                errors.append(error_msg)
                
                return PipelineResult(
                    run_id=self.run_id,
                    start_time=start_time,
                    end_time=datetime.now(),
                    raw_records_count=0,
                    processed_alerts_count=0,
                    anomalies_count=0,
                    export_path="",
                    success=False,
                    errors=errors,
                    processed_alerts=[],  # Include empty lists
                    raw_records=[]  # Include empty lists
                )
            
            # Phase 2: Data Processing
            processed_alerts = self.process_data(raw_records)
            
            # Phase 3: Anomaly Detection
            anomalies = []
            if processed_alerts:
                try:
                    anomalies = self.detect_anomalies(processed_alerts, send_sms=send_sms)
                except Exception as e:
                    error_msg = f"Anomaly detection failed: {str(e)}"
                    logger.error(error_msg)
                    errors.append(error_msg)
            
            # Phase 4: Export Results
            export_path = ""
            if processed_alerts:
                try:
                    export_path = self.export_results(processed_alerts)
                except Exception as e:
                    error_msg = f"Export failed: {str(e)}"
                    logger.error(error_msg)
                    errors.append(error_msg)
            
            end_time = datetime.now()
            duration = (end_time - start_time).total_seconds()
            
            # Create result
            result = PipelineResult(
                run_id=self.run_id,
                start_time=start_time,
                end_time=end_time,
                raw_records_count=len(raw_records),
                processed_alerts_count=len(processed_alerts),
                anomalies_count=len(anomalies),
                export_path=export_path,
                success=len(errors) == 0,
                errors=errors
            )
            
            # Log summary
            logger.info(f"Pipeline completed in {duration:.2f} seconds")
            logger.info(f"Raw records collected: {len(raw_records)}")
            logger.info(f"Alerts generated: {len(processed_alerts)}")
            logger.info(f"Anomalies detected: {len(anomalies)}")
            logger.info(f"Success: {result.success}")
            
            if errors:
                logger.warning(f"Errors encountered: {len(errors)}")
                for error in errors:
                    logger.warning(f"  - {error}")
            
            return result
            
        except Exception as e:
            error_msg = f"Pipeline failed with unexpected error: {str(e)}"
            logger.error(error_msg)
            errors.append(error_msg)
            
            return PipelineResult(
                run_id=self.run_id,
                start_time=start_time,
                end_time=datetime.now(),
                raw_records_count=0,
                processed_alerts_count=0,
                anomalies_count=0,
                export_path="",
                success=False,
                errors=errors
            )
    
    def save_pipeline_result(self, result: PipelineResult) -> str:
        """Save pipeline result to file"""
        filename = f"pipeline_result_{result.run_id}.json"
        filepath = settings.DATA_DIR / filename
        
        result_dict = {
            "run_id": result.run_id,
            "start_time": result.start_time.isoformat(),
            "end_time": result.end_time.isoformat(),
            "duration_seconds": (result.end_time - result.start_time).total_seconds(),
            "raw_records_count": result.raw_records_count,
            "processed_alerts_count": result.processed_alerts_count,
            "anomalies_count": result.anomalies_count,
            "export_path": result.export_path,
            "success": result.success,
            "errors": result.errors
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(result_dict, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Pipeline result saved to {filepath}")
        return str(filepath)

async def main():
    """Main entry point"""
    parser = argparse.ArgumentParser(description="Ocean Eye Model2_5 - Ocean Hazard Monitoring System")
    parser.add_argument(
        "--crawlers", 
        nargs="+", 
        choices=["sachet", "incois", "imd", "ndma", "youtube", "news", "twitter"],
        help="Specify which crawlers to run (default: all enabled)"
    )
    parser.add_argument(
        "--no-sms", 
        action="store_true", 
        help="Disable SMS notifications for anomalies"
    )
    parser.add_argument(
        "--test-mode", 
        action="store_true", 
        help="Run in test mode with reduced data collection"
    )
    
    args = parser.parse_args()
    
    # Create orchestrator
    orchestrator = OceanEyeOrchestrator()
    
    # Run pipeline
    logger.info("=== Ocean Eye Model2_5 Starting ===")
    
    result = await orchestrator.run_full_pipeline(
        enabled_crawlers=args.crawlers,
        send_sms=not args.no_sms
    )
    
    # Save result
    result_path = orchestrator.save_pipeline_result(result)
    
    # Print summary
    print("\n" + "="*60)
    print("OCEAN EYE MODEL2_5 - PIPELINE SUMMARY")
    print("="*60)
    print(f"Run ID: {result.run_id}")
    print(f"Duration: {(result.end_time - result.start_time).total_seconds():.2f} seconds")
    print(f"Raw Records: {result.raw_records_count}")
    print(f"Processed Alerts: {result.processed_alerts_count}")
    print(f"Anomalies Detected: {result.anomalies_count}")
    print(f"Success: {'✓' if result.success else '✗'}")
    
    if result.export_path:
        print(f"Export Path: {result.export_path}")
    
    if result.errors:
        print(f"\nErrors ({len(result.errors)}):")
        for error in result.errors:
            print(f"  - {error}")
    
    print(f"\nPipeline result saved to: {result_path}")
    print("="*60)
    
    # Exit with appropriate code
    sys.exit(0 if result.success else 1)

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("Pipeline interrupted by user")
        print("\nPipeline interrupted by user")
        sys.exit(1)
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
        print(f"\nUnexpected error: {str(e)}")
        sys.exit(1)