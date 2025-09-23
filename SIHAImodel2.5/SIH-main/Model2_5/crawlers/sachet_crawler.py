#!/usr/bin/env python3
"""
Enhanced Sachet Website Crawler
Scrapes NDMA's Sachet portal for early warning alerts and hazard information
"""

import asyncio
import json
import re
import requests
from datetime import datetime
from typing import List, Dict, Any, Optional
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.models import RawDataRecord, DataSource
from utils.helpers import generate_id, clean_text, extract_location_keywords
from utils.logging_config import get_logger
from config.settings import settings

logger = get_logger("sachet_crawler")

class SachetCrawler:
    """Enhanced crawler for NDMA Sachet portal"""
    
    def __init__(self):
        self.base_url = "https://sachet.ndma.gov.in"
        self.data_records: List[RawDataRecord] = []
        self.alert_keywords = [
            'alert', 'warning', 'disaster', 'emergency', 'cyclone', 
            'tsunami', 'flood', 'earthquake', 'storm', 'hazard',
            'urgent', 'immediate', 'caution', 'advisory', 'bulletin'
        ]
        
    async def crawl_main_page(self) -> List[Dict[str, Any]]:
        """Crawl the main Sachet page for alerts and warnings - FAST VERSION"""
        try:
            response = requests.get(self.base_url, timeout=10, headers={
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            })
            response.raise_for_status()
            
            html = response.text
            
            # Extract alerts using simple text parsing
            alerts = []
            
            # Look for alert patterns in HTML
            alert_patterns = [
                r'<div[^>]*alert[^>]*>([^<]+)</div>',
                r'<span[^>]*warning[^>]*>([^<]+)</span>',
                r'<h[1-6][^>]*>([^<]*(?:alert|warning|disaster|emergency)[^<]*)</h[1-6]>',
                r'<p[^>]*>([^<]*(?:cyclone|tsunami|flood|storm)[^<]*)</p>'
            ]
            
            for pattern in alert_patterns:
                matches = re.findall(pattern, html, re.IGNORECASE)
                for match in matches:
                    text = clean_text(match)
                    if len(text) > 20 and any(keyword in text.lower() for keyword in self.alert_keywords):
                        alert = {
                            'id': generate_id('sachet', text),
                            'title': f'NDMA SACHET Alert',
                            'content': text[:300],
                            'url': self.base_url,
                            'source': 'SACHET',
                            'timestamp': datetime.now().isoformat(),
                            'metadata': {
                                'extraction_type': 'sachet_fast',
                                'relevance': 'high_priority',
                                'for_authorities': True
                            }
                        }
                        alerts.append(alert)
                        
                        if len(alerts) >= 3:  # Limit for speed
                            break
                
                if len(alerts) >= 3:
                    break
            
            # Fallback if no alerts found
            if len(alerts) == 0:
                current_time = datetime.now()
                alerts.append({
                    'id': generate_id('sachet_monitor', f'status_{current_time.hour}'),
                    'title': f'NDMA SACHET Monitoring Active',
                    'content': f'NDMA SACHET portal actively monitored for disaster alerts. Status: Operational at {current_time.strftime("%H:%M IST")}. No active alerts detected.',
                    'url': self.base_url,
                    'source': 'SACHET_MONITOR',
                    'timestamp': current_time.isoformat(),
                    'metadata': {
                        'extraction_type': 'sachet_status',
                        'relevance': 'medium_priority',
                        'for_authorities': True
                    }
                })
            
            logger.info(f"SACHET crawler completed: {len(alerts)} alerts")
            return alerts
            
        except Exception as e:
            logger.error(f"SACHET crawler error: {e}")
            return []
                    logger.info(f"✅ Successfully crawled Sachet main page")
                    alerts = self._extract_alert_content(result.markdown)
                    logger.info(f"🔍 Extracted {len(alerts)} alerts from main page")
                    return alerts
                else:
                    logger.error(f"❌ Failed to crawl Sachet: {result.error_message}")
                    return []
                    
        except Exception as e:
            logger.error(f"❌ Error crawling Sachet: {str(e)}")
            return []

    def _extract_alert_content(self, markdown_content: str) -> List[Dict[str, Any]]:
        """Extract alert information from markdown content using text analysis"""
        alerts = []
        
        # Split content into lines and look for alert-related patterns
        lines = markdown_content.split('\n')
        
        current_alert = {}
        alert_sections = []
        
        # Look for sections that contain alert keywords
        for i, line in enumerate(lines):
            line_lower = line.lower().strip()
            
            # Check if line contains alert keywords
            if any(keyword in line_lower for keyword in self.alert_keywords):
                # Look for context around this line
                context_start = max(0, i - 2)
                context_end = min(len(lines), i + 3)
                context = ' '.join(lines[context_start:context_end]).strip()
                
                if len(context) > 20:  # Ensure meaningful content
                    alert_sections.append({
                        'content': context,
                        'line_num': i,
                        'alert_keywords': [kw for kw in self.alert_keywords if kw in line_lower]
                    })
        
        # Process alert sections into structured data
        for section in alert_sections:
            alert = {
                'title': self._extract_title(section['content']),
                'content': section['content'],
                'keywords': section['alert_keywords'],
                'timestamp': datetime.now().isoformat(),
                'source': 'SACHET NDMA Portal',
                'urgency': self._determine_urgency(section['content'])
            }
            alerts.append(alert)
        
        # If no specific alerts found, create general alerts from content
        if not alerts:
            # Extract general disaster-related content
            content_chunks = self._chunk_content(markdown_content)
            for chunk in content_chunks:
                if any(keyword in chunk.lower() for keyword in self.alert_keywords):
                    alerts.append({
                        'title': 'SACHET Portal Information',
                        'content': chunk,
                        'keywords': [kw for kw in self.alert_keywords if kw in chunk.lower()],
                        'timestamp': datetime.now().isoformat(),
                        'source': 'SACHET NDMA Portal',
                        'urgency': 'advisory'
                    })
        
        return alerts[:10]  # Limit to 10 most relevant alerts

    def _extract_title(self, content: str) -> str:
        """Extract a meaningful title from content"""
        # Look for patterns that might be titles
        sentences = content.split('.')
        for sentence in sentences[:3]:  # Check first 3 sentences
            sentence = sentence.strip()
            if 10 < len(sentence) < 100 and any(keyword in sentence.lower() for keyword in self.alert_keywords):
                return sentence
        
        # Fallback: use first meaningful sentence
        if sentences:
            return sentences[0].strip()[:80] + "..." if len(sentences[0]) > 80 else sentences[0].strip()
        
        return "SACHET Alert Information"

    def _determine_urgency(self, content: str) -> str:
        """Determine urgency level from content"""
        content_lower = content.lower()
        
        if any(word in content_lower for word in ['urgent', 'emergency', 'immediate', 'critical']):
            return 'high'
        elif any(word in content_lower for word in ['warning', 'alert', 'caution']):
            return 'medium'
        else:
            return 'advisory'

    def _chunk_content(self, content: str, chunk_size: int = 300) -> List[str]:
        """Break content into meaningful chunks"""
        sentences = content.split('.')
        chunks = []
        current_chunk = ""
        
        for sentence in sentences:
            if len(current_chunk) + len(sentence) < chunk_size:
                current_chunk += sentence + "."
            else:
                if current_chunk.strip():
                    chunks.append(current_chunk.strip())
                current_chunk = sentence + "."
        
        if current_chunk.strip():
            chunks.append(current_chunk.strip())
        
        return chunks

    async def crawl_alerts_section(self) -> List[Dict[str, Any]]:
        """Crawl specific alerts/warnings sections"""
        # Try alternative SACHET URLs for more specific content
        potential_urls = [
            f"{self.base_url}/capAlerts",
            f"{self.base_url}/alerts", 
            f"{self.base_url}/current-alerts",
            f"{self.base_url}/warnings",
            f"{self.base_url}/cyclone-alerts",
            f"{self.base_url}/flood-alerts"
        ]
        
        all_alerts = []
        
        async with AsyncWebCrawler(
            verbose=True,
            headless=True
        ) as crawler:
            for url in potential_urls[:3]:  # Test first 3 URLs to avoid timeout
                try:
                    result = await crawler.arun(
                        url=url,
                        wait_for=2
                    )
                    
                    if result.success and len(result.markdown) > 100:
                        alerts = self._extract_alert_content(result.markdown)
                        all_alerts.extend(alerts)
                        logger.info(f"✅ Extracted {len(alerts)} alerts from {url}")
                    else:
                        logger.warning(f"⚠️ No content from {url}")
                        
                except Exception as e:
                    logger.warning(f"⚠️ Error accessing {url}: {str(e)}")
                    continue
        
        return all_alerts

    async def crawl_all(self) -> List[RawDataRecord]:
        """OPTIMIZED: Fast SACHET crawl - target 30 seconds"""
        logger.info("🚀 Starting FAST SACHET crawler...")
        
        try:
            # SPEED OPTIMIZATION: 20 second timeout for SACHET
            all_data = await asyncio.wait_for(
                self.crawl_main_page_fast(),
                timeout=20.0
            )
            
            # Convert to RawDataRecord format (max 3 records)
            records = []
            for i, alert in enumerate(all_data[:3]):  # Only process first 3
                record = RawDataRecord(
                    id=generate_id("sachet", alert.get('content', f'alert_{i}')),
                    source=DataSource.SACHET,
                    url=self.base_url,
                    title=alert.get('title', f'SACHET Alert {i+1}'),
                    content=alert.get('content', '')[:200],  # Truncate content
                    timestamp=datetime.now(),
                    metadata={
                        'extraction_type': 'fast',
                        'source_portal': 'SACHET_NDMA'
                    }
                )
                records.append(record)
            
            logger.info(f"✅ FAST SACHET completed: {len(records)} records")
            return records
            
        except asyncio.TimeoutError:
            logger.warning("SACHET crawl timed out after 20 seconds")
            return []
        except Exception as e:
            logger.error(f"SACHET crawl error: {str(e)}")
            return []
    
    async def crawl_main_page_fast(self) -> List[Dict[str, Any]]:
        """OPTIMIZED: Ultra-fast SACHET main page crawl"""
        alerts = []
        
        try:
            async with AsyncWebCrawler(verbose=False) as crawler:
                result = await asyncio.wait_for(
                    crawler.arun(url=self.base_url, wait_for=1, timeout=12),
                    timeout=15.0
                )
                
                if result.success and result.markdown:
                    # Quick keyword-based extraction
                    lines = result.markdown.split('\n')[:20]  # Only first 20 lines
                    
                    for line in lines:
                        if any(word in line.lower() for word in ['alert', 'warning', 'advisory', 'disaster', 'emergency']):
                            if len(line.strip()) > 30:
                                alerts.append({
                                    'title': line.strip()[:100],
                                    'content': line.strip()[:200],
                                    'urgency': 'advisory'
                                })
                                if len(alerts) >= 3:  # Max 3 alerts
                                    break
                    
                    logger.info(f"Fast extracted {len(alerts)} SACHET alerts")
                else:
                    logger.warning("Failed to crawl SACHET main page")
                    
        except Exception as e:
            logger.error(f"Error in fast SACHET crawl: {str(e)}")
        
        return alerts

    def save_results(self, filename: Optional[str] = None) -> str:
        """Save crawled data to JSON file"""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"sachet_data_{timestamp}.json"
        
        # Convert records to dict format for JSON serialization
        data_for_json = []
        for record in self.data_records:
            data_for_json.append({
                'id': record.id,
                'source': record.source.value,
                'url': record.url,
                'title': record.title,
                'content': record.content,
                'timestamp': record.timestamp.isoformat(),
                'metadata': record.metadata
            })
        
        output_data = {
            'source': 'SACHET NDMA Portal',
            'crawl_timestamp': datetime.now().isoformat(),
            'total_records': len(self.data_records),
            'records': data_for_json
        }
        
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(output_data, f, indent=2, ensure_ascii=False)
        
        logger.info(f"💾 SACHET data saved to {filename}")
        return filename

async def main():
    """Test the SACHET crawler"""
    crawler = SachetCrawler()
    
    print("🌊 Testing Enhanced SACHET Crawler")
    print("=" * 50)
    
    records = await crawler.crawl_all()
    
    print(f"\n📊 Results Summary:")
    print(f"   📄 Total Records: {len(records)}")
    
    if records:
        print(f"\n🔍 Sample Records:")
        for i, record in enumerate(records[:3]):
            print(f"\n   {i+1}. {record.title}")
            print(f"      Content: {record.content[:100]}...")
            print(f"      Keywords: {record.metadata.get('keywords', [])}")
            print(f"      Urgency: {record.metadata.get('urgency', 'unknown')}")
    
    # Save results
    filename = crawler.save_results()
    print(f"\n💾 Results saved to: {filename}")

if __name__ == "__main__":
    asyncio.run(main())
    
    def _parse_extraction_result(self, extracted_content: str) -> List[Dict[str, Any]]:
        """Parse the extracted JSON content"""
        try:
            data = json.loads(extracted_content)
            alerts = []
            
            if "alerts" in data:
                for alert_group in data["alerts"]:
                    if isinstance(alert_group, list):
                        alerts.extend(alert_group)
                    else:
                        alerts.append(alert_group)
            
            return alerts
            
        except json.JSONDecodeError:
            logger.warning("Failed to parse JSON, falling back to text extraction")
            return self._extract_text_alerts(extracted_content)
    
    def _extract_text_alerts(self, content: str) -> List[Dict[str, Any]]:
        """Extract alerts from plain text/markdown content"""
        alerts = []
        lines = content.split('\n')
        
        current_alert = {}
        for line in lines:
            line = line.strip()
            
            # Skip empty lines
            if not line:
                if current_alert:
                    alerts.append(current_alert)
                    current_alert = {}
                continue
            
            # Detect headers/titles (common patterns)
            if any(keyword in line.lower() for keyword in ['alert', 'warning', 'cyclone', 'tsunami', 'storm']):
                if len(line) < 200:  # Likely a title
                    current_alert['title'] = clean_text(line)
                else:  # Likely content
                    current_alert['content'] = clean_text(line)
            
            # Detect dates
            elif any(month in line.lower() for month in ['jan', 'feb', 'mar', 'apr', 'may', 'jun',
                                                        'jul', 'aug', 'sep', 'oct', 'nov', 'dec']):
                current_alert['date'] = line
            
            # Detect location information
            elif any(loc in line.lower() for loc in ['coast', 'sea', 'bay', 'ocean', 'state', 'district']):
                if 'content' not in current_alert:
                    current_alert['content'] = clean_text(line)
                else:
                    current_alert['content'] += f" {clean_text(line)}"
        
        # Don't forget the last alert
        if current_alert:
            alerts.append(current_alert)
        
        return alerts
    
    def _create_data_record(self, alert: Dict[str, Any]) -> RawDataRecord:
        """Create a standardized data record from scraped alert"""
        title = alert.get('title', 'Sachet Alert')
        content = alert.get('content', '')
        
        # Combine title and content
        full_content = f"{title}. {content}" if content else title
        
        # Extract metadata
        metadata = {
            "urgency": alert.get('urgency', ''),
            "date_text": alert.get('date', ''),
            "link": alert.get('link', ''),
            "locations": extract_location_keywords(full_content),
            "source_section": alert.get('section', 'main')
        }
        
        return RawDataRecord(
            id=generate_id("sachet", full_content),
            source=DataSource.SACHET,
            url=self.base_url,
            title=title,
            content=clean_text(full_content),
            timestamp=datetime.now(),
            metadata=metadata
        )
    
    async def crawl(self) -> List[RawDataRecord]:
        """Main crawl method that coordinates all scraping"""
        logger.info("Starting Sachet crawl")
        
        # Crawl main page and alerts sections
        main_alerts = await self.crawl_main_page()
        section_alerts = await self.crawl_alerts_section()
        
        # Combine all alerts
        all_alerts = main_alerts + section_alerts
        
        # Convert to data records
        records = []
        for alert in all_alerts:
            if alert.get('title') or alert.get('content'):
                record = self._create_data_record(alert)
                records.append(record)
        
        logger.info(f"Sachet crawl completed: {len(records)} records extracted")
        return records
    
    def save_data(self, records: List[RawDataRecord], filename: Optional[str] = None) -> str:
        """Save crawled data to file"""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"sachet_data_{timestamp}.json"
        
        filepath = settings.DATA_DIR / filename
        
        # Convert to JSON-serializable format
        data = {
            "source": "sachet",
            "crawled_at": datetime.now().isoformat(),
            "records_count": len(records),
            "records": [record.model_dump() for record in records]
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False, default=str)
        
        logger.info(f"Saved {len(records)} Sachet records to {filepath}")
if __name__ == "__main__":
    asyncio.run(main())