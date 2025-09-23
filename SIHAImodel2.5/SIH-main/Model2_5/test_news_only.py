#!/usr/bin/env python3
"""
Test News Crawler Output - Just Google News
"""

import asyncio
import sys
import os
import json
from datetime import datetime

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from crawlers.news_crawler import NewsCrawler
from utils.logging_config import get_logger

logger = get_logger("news_test")

async def test_news_crawler():
    """Test just the news crawler and show raw output"""
    print("🌐 Testing News Crawler - Raw Output")
    print("=" * 50)
    
    crawler = NewsCrawler()
    
    # Get raw results
    results = await crawler.crawl_all()
    
    print(f"\n📊 TOTAL ARTICLES FOUND: {len(results)}")
    print("=" * 50)
    
    for i, article in enumerate(results, 1):
        print(f"\n🔸 ARTICLE {i}:")
        print(f"ID: {article.get('id', 'N/A')}")
        print(f"SOURCE: {article.get('source', 'N/A')}")
        print(f"TITLE: {article.get('title', 'N/A')}")
        print(f"CONTENT: {article.get('content', 'N/A')[:200]}...")
        print(f"URL: {article.get('url', 'N/A')}")
        print(f"TIMESTAMP: {article.get('timestamp', 'N/A')}")
        
        if 'metadata' in article:
            print(f"METADATA: {json.dumps(article['metadata'], indent=2)}")
        
        print("-" * 40)
    
    # Save to file for inspection
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"news_crawler_output_{timestamp}.json"
    
    with open(filename, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2, ensure_ascii=False, default=str)
    
    print(f"\n💾 Raw output saved to: {filename}")
    print(f"📁 You can inspect this file for detailed analysis")
    
    return results

if __name__ == "__main__":
    print("🚀 Starting News Crawler Test...")
    results = asyncio.run(test_news_crawler())
    print(f"\n✅ Test completed! Found {len(results)} articles")