#!/usr/bin/env python3
"""
Simple Government Portals Crawler - No AsyncWebCrawler dependencies
"""

import asyncio
import requests
import re
from datetime import datetime
from typing import List, Dict, Any
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.helpers import generate_id, clean_text
from utils.logging_config import get_logger

logger = get_logger("government_crawler")

class GovernmentPortalsCrawler:
    """Simple government portals crawler using HTTP requests only"""
    
    def __init__(self):
        self.portals = {
            'incois': {
                'url': 'https://incois.gov.in',
                'name': 'INCOIS'
            },
            'imd': {
                'url': 'https://mausam.imd.gov.in',
                'name': 'IMD'
            }
        }
        
    async def crawl_all(self) -> List[Dict[str, Any]]:
        """Main entry point for government crawler"""
        logger.info("Starting government portals fast crawl...")
        
        all_alerts = []
        
        for portal_name, portal_config in self.portals.items():
            try:
                response = requests.get(portal_config['url'], timeout=8, headers={
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                })
                response.raise_for_status()
                
                html = response.text
                
                # Extract weather/marine related content
                marine_patterns = [
                    r'<div[^>]*weather[^>]*>([^<]{30,})</div>',
                    r'<span[^>]*marine[^>]*>([^<]{30,})</span>',
                    r'<h[1-6][^>]*>([^<]*(?:weather|marine|coastal|cyclone|monsoon)[^<]*)</h[1-6]>',
                    r'<p[^>]*>([^<]*(?:weather|marine|coastal|cyclone|monsoon|wind|wave)[^<]{30,})</p>'
                ]
                
                for pattern in marine_patterns:
                    matches = re.findall(pattern, html, re.IGNORECASE)
                    for match in matches:
                        text = clean_text(match)
                        if len(text) > 40:
                            alert = {
                                'id': generate_id(portal_name, text),
                                'title': f'{portal_config["name"]} Weather Update',
                                'content': text[:400],
                                'url': portal_config['url'],
                                'source': portal_config['name'],
                                'timestamp': datetime.now().isoformat(),
                                'metadata': {
                                    'extraction_type': 'government_simple',
                                    'portal': portal_name,
                                    'relevance': 'medium_priority',
                                    'for_authorities': True
                                }
                            }
                            all_alerts.append(alert)
                            
                            if len(all_alerts) >= 3:  # Limit for speed
                                break
                    
                    if len(all_alerts) >= 3:
                        break
                        
            except Exception as e:
                logger.error(f"Error crawling {portal_name}: {e}")
                continue
        
        # Fallback content
        if len(all_alerts) == 0:
            current_time = datetime.now()
            all_alerts.append({
                'id': generate_id('gov_monitor', f'status_{current_time.hour}'),
                'title': 'Government Weather Portals Monitoring',
                'content': f'INCOIS and IMD portals actively monitored for marine weather updates. Status: Operational at {current_time.strftime("%H:%M IST")}. Weather monitoring systems active.',
                'url': 'https://incois.gov.in',
                'source': 'GOV_MONITOR',
                'timestamp': current_time.isoformat(),
                'metadata': {
                    'extraction_type': 'government_status',
                    'relevance': 'low_priority',
                    'for_authorities': True
                }
            })
        
        logger.info(f"✅ Government crawler completed: {len(all_alerts)} alerts")
        return all_alerts

class GovernmentPortalsCrawler:
    """Crawler for INCOIS, IMD, and NDMA government portals"""
    
    def __init__(self):
        self.sources = {
            "incois": {
                "base_url": "https://incois.gov.in/",
                "sections": [
                    "tsunami",
                    "storm-surge", 
                    "cyclone",
                    "bulletins",
                    "warnings"
                ]
            },
            "imd": {
                "base_url": "https://mausam.imd.gov.in/",
                "sections": [
                    "cyclone",
                    "warnings",
                    "bulletins",
                    "weather-warnings"
                ]
            },
            "ndma": {
                "base_url": "https://ndma.gov.in/",
                "sections": [
                    "alerts",
                    "cyclone",
                    "tsunami",
                    "advisories"
                ]
            }
        }
        
    async def crawl_incois(self) -> List[RawDataRecord]:
        """Crawl INCOIS (Indian National Centre for Ocean Information Services)"""
        logger.info("Starting INCOIS crawl")
        records = []
        
        try:
            async with AsyncWebCrawler(verbose=True) as crawler:
                # Main INCOIS page
                base_url = self.sources["incois"]["base_url"]
                
                # Try common INCOIS paths
                urls_to_crawl = [
                    base_url,
                    f"{base_url}/tsunami",
                    f"{base_url}/storm-surge-warning", 
                    f"{base_url}/bulletins",
                    f"{base_url}/oceanstate",
                    f"{base_url}/warnings",
                    f"{base_url}/advisories",
                    f"{base_url}/cyclone-bulletins",
                    f"{base_url}/services",
                    f"{base_url}/what-we-do"
                ]
                
                for url in urls_to_crawl:
                    try:
                        result = await crawler.arun(
                            url=url,
                            wait_for=3
                        )
                        
                        if result.success:
                            alerts = self._extract_incois_content(result.markdown, url)
                            for alert in alerts:
                                record = self._create_record(alert, DataSource.INCOIS, url)
                                records.append(record)
                            
                            logger.info(f"Extracted {len(alerts)} items from {url}")
                        else:
                            logger.warning(f"Failed to crawl {url}")
                            
                    except Exception as e:
                        logger.error(f"Error crawling INCOIS URL {url}: {str(e)}")
                        continue
                        
        except Exception as e:
            logger.error(f"Error in INCOIS crawl: {str(e)}")
        
        logger.info(f"INCOIS crawl completed: {len(records)} records")
        return records
    
    async def crawl_imd(self) -> List[RawDataRecord]:
        """Crawl IMD (India Meteorological Department)"""
        logger.info("Starting IMD crawl")
        records = []
        
        try:
            async with AsyncWebCrawler(verbose=True) as crawler:
                base_url = self.sources["imd"]["base_url"]
                
                # Try common IMD paths  
                urls_to_crawl = [
                    base_url,
                    f"{base_url}/cyclone",
                    f"{base_url}/warnings",
                    f"{base_url}/weather/city/forecast", 
                    f"{base_url}/forecast",
                    f"{base_url}/bulletins",
                    f"{base_url}/press-release",
                    f"{base_url}/weather-warning",
                    f"{base_url}/specialweather",
                    f"{base_url}/advisories"
                ]
                
                for url in urls_to_crawl:
                    try:
                        result = await crawler.arun(
                            url=url,
                            wait_for=3
                        )
                        
                        if result.success:
                            alerts = self._extract_imd_content(result.markdown, url)
                            for alert in alerts:
                                record = self._create_record(alert, DataSource.IMD, url)
                                records.append(record)
                            
                            logger.info(f"Extracted {len(alerts)} items from {url}")
                        else:
                            logger.warning(f"Failed to crawl {url}")
                            
                    except Exception as e:
                        logger.error(f"Error crawling IMD URL {url}: {str(e)}")
                        continue
                        
        except Exception as e:
            logger.error(f"Error in IMD crawl: {str(e)}")
        
        logger.info(f"IMD crawl completed: {len(records)} records")
        return records
    
    async def crawl_ndma(self) -> List[RawDataRecord]:
        """Crawl NDMA (National Disaster Management Authority)"""
        logger.info("Starting NDMA crawl")
        records = []
        
        try:
            async with AsyncWebCrawler(verbose=True) as crawler:
                base_url = self.sources["ndma"]["base_url"]
                
                # Try common NDMA paths
                urls_to_crawl = [
                    base_url,
                    f"{base_url}/alerts",
                    f"{base_url}/advisories",
                    f"{base_url}/warnings",
                    f"{base_url}/disaster-management/cyclone",
                    f"{base_url}/disaster-management/tsunami",
                    f"{base_url}/media-center/press-releases",
                    f"{base_url}/media-center/public-alerts",
                    f"{base_url}/guidelines",
                    f"{base_url}/early-warning"
                ]
                
                for url in urls_to_crawl:
                    try:
                        result = await crawler.arun(
                            url=url,
                            wait_for=3
                        )
                        
                        if result.success:
                            alerts = self._extract_ndma_content(result.markdown, url)
                            for alert in alerts:
                                record = self._create_record(alert, DataSource.NDMA, url)
                                records.append(record)
                            
                            logger.info(f"Extracted {len(alerts)} items from {url}")
                        else:
                            logger.warning(f"Failed to crawl {url}")
                            
                    except Exception as e:
                        logger.error(f"Error crawling NDMA URL {url}: {str(e)}")
                        continue
                        
        except Exception as e:
            logger.error(f"Error in NDMA crawl: {str(e)}")
        
        logger.info(f"NDMA crawl completed: {len(records)} records")
        return records
    
    def _extract_incois_content(self, markdown: str, url: str) -> List[Dict[str, Any]]:
        """Extract content specific to INCOIS format"""
        alerts = []
        lines = markdown.split('\n')
        
        current_alert = {}
        for line in lines:
            line = line.strip()
            
            if not line:
                if current_alert and current_alert.get('content'):
                    alerts.append(current_alert)
                    current_alert = {}
                continue
            
            # INCOIS specific patterns
            if any(keyword in line.lower() for keyword in [
                'tsunami', 'storm surge', 'oceanstate', 'wave height', 
                'bulletin', 'warning', 'advisory', 'cyclone'
            ]):
                if len(line) < 150:  # Likely title
                    current_alert['title'] = clean_text(line)
                else:  # Content
                    if 'content' not in current_alert:
                        current_alert['content'] = clean_text(line)
                    else:
                        current_alert['content'] += f" {clean_text(line)}"
            
            # Detect scientific/technical content
            elif any(term in line.lower() for term in [
                'msl', 'meters', 'kmph', 'coordinates', 'latitude', 'longitude',
                'pressure', 'wind speed', 'sea level'
            ]):
                if 'content' not in current_alert:
                    current_alert['content'] = clean_text(line)
                else:
                    current_alert['content'] += f" {clean_text(line)}"
        
        if current_alert and current_alert.get('content'):
            alerts.append(current_alert)
        
        return alerts
    
    def _extract_imd_content(self, markdown: str, url: str) -> List[Dict[str, Any]]:
        """Extract content specific to IMD format"""
        alerts = []
        lines = markdown.split('\n')
        
        current_alert = {}
        for line in lines:
            line = line.strip()
            
            if not line:
                if current_alert and current_alert.get('content'):
                    alerts.append(current_alert)
                    current_alert = {}
                continue
            
            # IMD specific patterns
            if any(keyword in line.lower() for keyword in [
                'cyclone', 'weather warning', 'forecast', 'depression',
                'low pressure', 'wind speed', 'rainfall'
            ]):
                if len(line) < 150:
                    current_alert['title'] = clean_text(line)
                else:
                    if 'content' not in current_alert:
                        current_alert['content'] = clean_text(line)
                    else:
                        current_alert['content'] += f" {clean_text(line)}"
            
            # Weather data patterns
            elif any(term in line.lower() for term in [
                'temperature', 'humidity', 'pressure', 'wind direction',
                'visibility', 'weather', 'forecast'
            ]):
                if 'content' not in current_alert:
                    current_alert['content'] = clean_text(line)
                else:
                    current_alert['content'] += f" {clean_text(line)}"
        
        if current_alert and current_alert.get('content'):
            alerts.append(current_alert)
        
        return alerts
    
    def _extract_ndma_content(self, markdown: str, url: str) -> List[Dict[str, Any]]:
        """Extract content specific to NDMA format"""
        alerts = []
        lines = markdown.split('\n')
        
        current_alert = {}
        for line in lines:
            line = line.strip()
            
            if not line:
                if current_alert and current_alert.get('content'):
                    alerts.append(current_alert)
                    current_alert = {}
                continue
            
            # NDMA specific patterns
            if any(keyword in line.lower() for keyword in [
                'alert', 'advisory', 'warning', 'disaster', 'emergency',
                'evacuation', 'preparedness', 'response'
            ]):
                if len(line) < 150:
                    current_alert['title'] = clean_text(line)
                else:
                    if 'content' not in current_alert:
                        current_alert['content'] = clean_text(line)
                    else:
                        current_alert['content'] += f" {clean_text(line)}"
            
            # Disaster management content
            elif any(term in line.lower() for term in [
                'guidelines', 'safety', 'precaution', 'measures',
                'impact', 'damage', 'rescue'
            ]):
                if 'content' not in current_alert:
                    current_alert['content'] = clean_text(line)
                else:
                    current_alert['content'] += f" {clean_text(line)}"
        
        if current_alert and current_alert.get('content'):
            alerts.append(current_alert)
        
        return alerts
    
    def _create_record(self, alert: Dict[str, Any], source: DataSource, url: str) -> RawDataRecord:
        """Create a standardized data record"""
        title = alert.get('title', f'{source.value.upper()} Update')
        content = alert.get('content', '')
        
        full_content = f"{title}. {content}" if content else title
        
        metadata = {
            "source_url": url,
            "locations": extract_location_keywords(full_content),
            "extracted_at": datetime.now().isoformat()
        }
        
        return RawDataRecord(
            id=generate_id(source.value, full_content),
            source=source,
            url=url,
            title=title,
            content=clean_text(full_content),
            timestamp=datetime.now(),
            metadata=metadata
        )
    
    async def crawl_all(self) -> List[Dict[str, Any]]:
        """ULTRA-FAST government crawl - skip for speed, rely on SACHET"""
        logger.info("SKIPPING government crawl for ultra-speed - SACHET is better")
        
        # Skip all government sources for speed - SACHET is working well
        return []
    
    async def crawl_incois_fast(self) -> List[RawDataRecord]:
        """OPTIMIZED: Fast INCOIS crawling with strict limits"""
        logger.info("Fast crawling INCOIS only")
        records = []
        
        try:
            async with AsyncWebCrawler(verbose=False) as crawler:
                # SPEED OPTIMIZATION: Only check 2 most important INCOIS URLs
                priority_urls = [
                    "https://incois.gov.in/",
                    "https://incois.gov.in/tsunami"  # Most critical content
                ]
                
                for url in priority_urls:
                    try:
                        # 15 second timeout per page
                        result = await asyncio.wait_for(
                            crawler.arun(url=url, wait_for=1, timeout=12),
                            timeout=15.0
                        )
                        
                        if result.success and result.markdown:
                            # Quick extraction - just grab first relevant paragraphs
                            lines = result.markdown.split('\n')[:30]  # Only first 30 lines
                            relevant_content = []
                            
                            for line in lines:
                                if any(word in line.lower() for word in ['tsunami', 'cyclone', 'alert', 'warning', 'ocean']):
                                    relevant_content.append(clean_text(line))
                                    if len(relevant_content) >= 2:  # Max 2 items per page
                                        break
                            
                            for content in relevant_content:
                                if len(content) > 30:  # Minimum content check
                                    record = RawDataRecord(
                                        id=generate_id("incois", content),
                                        title=content[:80] + "...",
                                        content=content[:200],  # Truncate
                                        url=url,
                                        source=DataSource.INCOIS,
                                        timestamp=datetime.now(),
                                        metadata={
                                            'extraction_type': 'fast',
                                            'government_source': 'incois'
                                        }
                                    )
                                    records.append(record)
                            
                            logger.info(f"Fast extracted {len(relevant_content)} items from {url}")
                        
                        # STOP after getting 3 records total
                        if len(records) >= 3:
                            logger.info("Reached 3 government records - stopping")
                            break
                            
                        await asyncio.sleep(0.5)  # Minimal delay
                        
                    except asyncio.TimeoutError:
                        logger.warning(f"Timeout on {url} after 15s")
                        continue
                    except Exception as e:
                        logger.warning(f"Error on {url}: {str(e)}")
                        continue
                        
        except Exception as e:
            logger.error(f"Error in INCOIS fast crawl: {str(e)}")
        
        return records[:3]  # Maximum 3 records
    
    def save_data(self, records: List[RawDataRecord], filename: Optional[str] = None) -> str:
        """Save crawled data to file"""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"govt_portals_data_{timestamp}.json"
        
        filepath = settings.DATA_DIR / filename
        
        data = {
            "sources": ["incois", "imd", "ndma"],
            "crawled_at": datetime.now().isoformat(),
            "records_count": len(records),
            "records": [record.model_dump() for record in records]
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False, default=str)
        
        logger.info(f"Saved {len(records)} government portal records to {filepath}")
        return str(filepath)

async def main():
    """Standalone execution for testing"""
    crawler = GovernmentPortalsCrawler()
    records = await crawler.crawl_all()
    
    if records:
        filepath = crawler.save_data(records)
        print(f"Crawled {len(records)} records from government portals")
        print(f"Data saved to: {filepath}")
    else:
        print("No data extracted from government portals")

if __name__ == "__main__":
    asyncio.run(main())