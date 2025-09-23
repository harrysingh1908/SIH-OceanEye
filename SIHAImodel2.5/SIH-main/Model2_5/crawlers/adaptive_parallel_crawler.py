#!/usr/bin/env python3
"""
Enhanced Parallel Crawler
Implements adaptive parallel processing for Ocean Eye crawlers
"""

import asyncio
import time
from typing import List, Dict, Any, Optional
from datetime import datetime
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from crawl4ai import AsyncWebCrawler
from utils.models import RawDataRecord, DataSource
from utils.helpers import generate_id, clean_text, extract_location_keywords
from utils.logging_config import get_logger
from utils.browser_config import get_chrome_crawler_kwargs
from config.settings import settings

logger = get_logger(__name__)

class AdaptiveParallelCrawler:
    """Enhanced crawler with adaptive parallel processing"""
    
    def __init__(self):
        self.hazard_keywords = [
            'cyclone', 'tsunami', 'storm', 'flood', 'wave', 'surge',
            'weather warning', 'alert', 'evacuation', 'coastal',
            'IMD', 'INCOIS', 'NDMA', 'disaster', 'emergency',
            'rain', 'monsoon', 'wind', 'depression', 'pressure',
            'sea', 'ocean', 'bay of bengal', 'arabian sea',
            'fishermen', 'vessels', 'ports', 'harbors'
        ]
        
        # Define start points for parallel processing
        self.start_urls = {
            "news": [
                "https://timesofindia.indiatimes.com",
                "https://www.hindustantimes.com", 
                "https://indianexpress.com",
                "https://www.ndtv.com",
                "https://zeenews.india.com"
            ],
            "government": [
                "https://incois.gov.in/",
                "https://mausam.imd.gov.in/",
                "https://ndma.gov.in/"
            ],
            "emergency": [
                "https://sachet.ndma.gov.in/"
            ]
        }
        
        # Specialized queries for each domain
        self.domain_queries = {
            "news": "marine hazards cyclone tsunami storm surge flooding weather alerts",
            "government": "official weather warnings cyclone bulletins tsunami alerts",
            "emergency": "emergency alerts disaster warnings evacuation notices"
        }
    
    async def adaptive_digest(self, url: str, query: str, max_retries: int = 3) -> List[Dict[str, Any]]:
        """Adaptive crawler that adjusts strategy based on content"""
        for attempt in range(max_retries):
            try:
                async with AsyncWebCrawler(**get_chrome_crawler_kwargs(verbose=True)) as crawler:
                    # Primary extraction attempt
                    result = await crawler.arun(
                        url=url,
                        wait_for=3,
                        bypass_cache=True
                    )
                    
                    if result.success and result.markdown:
                        articles = self._extract_adaptive_content(result.markdown, query)
                        if articles:
                            logger.info(f"✅ Successfully extracted {len(articles)} items from {url}")
                            return articles
                    
                    # Adaptive retry with different strategy
                    if attempt < max_retries - 1:
                        wait_time = 2 ** attempt  # Exponential backoff
                        logger.warning(f"⚠️ Retrying {url} in {wait_time}s (attempt {attempt + 1}/{max_retries})")
                        await asyncio.sleep(wait_time)
                        
            except Exception as e:
                logger.error(f"❌ Error crawling {url} (attempt {attempt + 1}): {str(e)}")
                if attempt < max_retries - 1:
                    await asyncio.sleep(2 ** attempt)
        
        logger.warning(f"🚫 Failed to extract data from {url} after {max_retries} attempts")
        return []
    
    def _extract_adaptive_content(self, markdown: str, query: str) -> List[Dict[str, Any]]:
        """Extract content adaptively based on query and content structure"""
        articles = []
        lines = markdown.split('\n')
        query_terms = query.lower().split()
        
        current_article = {}
        content_lines = []
        
        for line in lines:
            line = line.strip()
            
            # Skip empty lines and navigation
            if not line or line.startswith('[') or line.startswith('http'):
                continue
            
            # Adaptive headline detection based on query relevance
            relevance_score = sum(1 for term in query_terms if term in line.lower())
            is_headline = (
                line.startswith('#') or
                (len(line) < 200 and relevance_score >= 2) or
                any(keyword in line.lower() for keyword in self.hazard_keywords)
            )
            
            if is_headline:
                # Save previous article if it exists and is relevant
                if current_article.get('title') and content_lines:
                    current_article['content'] = ' '.join(content_lines)
                    current_article['relevance_score'] = relevance_score
                    if self._is_adaptive_relevant(current_article, query_terms):
                        articles.append(current_article.copy())
                
                # Start new article
                current_article = {
                    'title': clean_text(line.replace('#', '').strip()),
                    'date': str(datetime.now().date()),
                    'url': '',
                    'relevance_score': relevance_score
                }
                content_lines = []
            
            # Collect content lines with relevance filtering
            elif len(line) > 30 and current_article.get('title'):
                line_relevance = sum(1 for term in query_terms if term in line.lower())
                if line_relevance > 0 or any(keyword in line.lower() for keyword in self.hazard_keywords):
                    content_lines.append(clean_text(line))
        
        # Process final article
        if current_article.get('title') and content_lines:
            current_article['content'] = ' '.join(content_lines)
            if self._is_adaptive_relevant(current_article, query_terms):
                articles.append(current_article)
        
        return articles
    
    def _is_adaptive_relevant(self, article: Dict[str, Any], query_terms: List[str]) -> bool:
        """Adaptive relevance scoring"""
        title = article.get('title', '').lower()
        content = article.get('content', '').lower()
        full_text = f"{title} {content}"
        
        # Query term matching
        query_matches = sum(1 for term in query_terms if term in full_text)
        
        # Hazard keyword matching
        hazard_matches = sum(1 for keyword in self.hazard_keywords if keyword in full_text)
        
        # Location relevance
        location_keywords = ['india', 'indian', 'coast', 'state', 'district', 'bay of bengal', 'arabian sea']
        location_matches = sum(1 for keyword in location_keywords if keyword in full_text)
        
        # Adaptive scoring
        relevance_score = (query_matches * 2) + (hazard_matches * 3) + location_matches
        content_quality = len(full_text.strip()) > 100
        
        return relevance_score >= 3 and content_quality
    
    async def parallel_crawl(self, domain: str = "all") -> List[RawDataRecord]:
        """Execute parallel crawling with adaptive processing"""
        logger.info(f"🚀 Starting adaptive parallel crawl for domain: {domain}")
        start_time = time.time()
        
        all_records = []
        
        # Determine which domains to crawl
        domains_to_crawl = [domain] if domain != "all" else ["news", "government", "emergency"]
        
        for domain_name in domains_to_crawl:
            if domain_name not in self.start_urls:
                logger.warning(f"⚠️ Unknown domain: {domain_name}")
                continue
                
            urls = self.start_urls[domain_name]
            query = self.domain_queries[domain_name]
            
            logger.info(f"📡 Processing {domain_name} domain with {len(urls)} URLs")
            
            # Parallel processing as per your code snippet
            tasks = [
                self.adaptive_digest(url, query)
                for url in urls
            ]
            
            try:
                results = await asyncio.gather(*tasks, return_exceptions=True)
                
                # Process results
                domain_records = []
                for i, result in enumerate(results):
                    if isinstance(result, Exception):
                        logger.error(f"❌ Task failed for {urls[i]}: {str(result)}")
                    else:
                        # Convert to RawDataRecord format
                        for article in result:
                            record = RawDataRecord(
                                id=generate_id(urls[i], article.get('content', '')[:100]),
                                source=DataSource.NEWS if domain_name == "news" else 
                                      DataSource.GOVERNMENT if domain_name == "government" else 
                                      DataSource.EMERGENCY,
                                url=urls[i],
                                title=article.get('title', ''),
                                content=article.get('content', ''),
                                timestamp=datetime.now(),
                                location_keywords=extract_location_keywords(
                                    f"{article.get('title', '')} {article.get('content', '')}"
                                ),
                                metadata={
                                    'domain': domain_name,
                                    'relevance_score': article.get('relevance_score', 0),
                                    'source_url': urls[i]
                                }
                            )
                            domain_records.append(record)
                
                all_records.extend(domain_records)
                logger.info(f"✅ {domain_name}: {len(domain_records)} records extracted")
                
            except Exception as e:
                logger.error(f"❌ Domain {domain_name} crawl failed: {str(e)}")
        
        elapsed_time = time.time() - start_time
        logger.info(f"🏁 Parallel crawl completed: {len(all_records)} total records in {elapsed_time:.2f}s")
        
        return all_records
    
    def save_adaptive_results(self, records: List[RawDataRecord], domain: str = "adaptive") -> str:
        """Save adaptive crawl results"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"adaptive_{domain}_data_{timestamp}.json"
        filepath = settings.DATA_DIR / filename
        
        # Group by domain for analysis
        domain_stats = {}
        for record in records:
            domain_type = record.metadata.get('domain', 'unknown')
            domain_stats[domain_type] = domain_stats.get(domain_type, 0) + 1
        
        data = {
            "crawl_type": "adaptive_parallel",
            "timestamp": timestamp,
            "total_records": len(records),
            "domain_breakdown": domain_stats,
            "performance_metrics": {
                "parallel_processing": True,
                "adaptive_extraction": True,
                "relevance_scoring": True
            },
            "records": [record.model_dump() for record in records]
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            import json
            json.dump(data, f, indent=2, ensure_ascii=False, default=str)
        
        logger.info(f"💾 Saved {len(records)} adaptive records to {filepath}")
        return str(filepath)

async def main():
    """Test the adaptive parallel crawler"""
    crawler = AdaptiveParallelCrawler()
    
    # Test different domains
    test_domains = ["news", "government", "emergency", "all"]
    
    for domain in test_domains:
        print(f"\n🧪 Testing adaptive crawl for domain: {domain}")
        records = await crawler.parallel_crawl(domain)
        
        if records:
            filepath = crawler.save_adaptive_results(records, domain)
            print(f"✅ Results saved to: {filepath}")
        else:
            print(f"❌ No records extracted for domain: {domain}")
        
        # Add delay between domain tests
        await asyncio.sleep(3)

if __name__ == "__main__":
    asyncio.run(main())