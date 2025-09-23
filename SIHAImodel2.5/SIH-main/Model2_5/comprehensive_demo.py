#!/usr/bin/env python3
"""
Ocean Eye - Comprehensive System Demo
Showcases the complete marine hazard detection pipeline
"""

import asyncio
import time
import json
from datetime import datetime
from pathlib import Path

# Import Ocean Eye components
from crawlers.adaptive_parallel_crawler import AdaptiveParallelCrawler
from processors.lightweight_processor import LightweightNLPProcessor
from utils.models import HazardType, SeverityLevel, DataSource

async def run_comprehensive_demo():
    """Run a comprehensive Ocean Eye system demonstration"""
    
    print("🌊" + "="*70)
    print("🌊 OCEAN EYE - MARINE HAZARD DETECTION SYSTEM")
    print("🌊 Comprehensive Pipeline Demonstration")
    print("🌊" + "="*70)
    print()
    
    start_time = time.time()
    
    # Initialize components
    print("🔧 Initializing Ocean Eye components...")
    crawler = AdaptiveParallelCrawler()
    processor = LightweightNLPProcessor()
    
    # Define comprehensive data sources
    data_sources = {
        "🏛️ Government Sources": [
            "https://incois.gov.in/",
            "https://mausam.imd.gov.in/",
            "https://sachet.ndma.gov.in/"
        ],
        "📰 News Sources": [
            "https://www.ndtv.com",
            "https://timesofindia.indiatimes.com",
            "https://indianexpress.com"
        ],
        "🚨 Emergency Sources": [
            "https://sachet.ndma.gov.in/",
            "https://ndma.gov.in/"
        ]
    }
    
    all_results = []
    total_matches = 0
    
    # Process each source category
    for category, urls in data_sources.items():
        print(f"\n{category}")
        print("-" * 50)
        
        category_start = time.time()
        
        # Use your exact parallel processing pattern
        query = "cyclone tsunami storm surge flooding earthquake marine hazard warning alert"
        tasks = [crawler.adaptive_digest(url, query) for url in urls]
        results = await asyncio.gather(*tasks)
        
        category_time = time.time() - category_start
        category_matches = 0
        
        # Process results
        for i, result in enumerate(results):
            if result and isinstance(result, list) and len(result) > 0:
                url = urls[i]
                record_count = len(result)
                category_matches += record_count
                
                print(f"  ✅ {url}")
                print(f"     📊 Records: {record_count}")
                
                # Process with lightweight NLP (convert dict results to RawDataRecord format)
                for article_data in result[:3]:  # Process first 3 for demo
                    try:
                        # Create a simple RawDataRecord for processing
                        from utils.models import RawDataRecord
                        record = RawDataRecord(
                            id=f"demo_{len(all_results)}",
                            source=DataSource.NEWS if "news" in category.lower() else DataSource.INCOIS,
                            title=article_data.get('title', 'Untitled'),
                            content=article_data.get('content', article_data.get('text', '')),
                            url=url,
                            timestamp=datetime.now(),
                            metadata={
                                'location_keywords': [],  # Add empty location keywords
                                'article_data': article_data
                            }
                        )
                        
                        processed = processor.process_raw_record(record)
                        print(f"     🧠 {processed.type.value} | {processed.severity.value}")
                        all_results.append({
                            'url': url,
                            'hazard': processed.type.value,
                            'severity': processed.severity.value,
                            'confidence': processed.confidence_score,
                            'timestamp': processed.timestamp,
                            'category': category,
                            'title': article_data.get('title', 'Untitled')[:100]
                        })
                    except Exception as e:
                        print(f"     ⚠️ Processing error: {str(e)[:50]}...")
            else:
                print(f"  ❌ {urls[i]} - No data extracted")
        
        total_matches += category_matches
        print(f"  📈 {category}: {category_matches} records in {category_time:.1f}s")
    
    # Generate comprehensive output
    total_time = time.time() - start_time
    
    print("\n🌊" + "="*70)
    print("🌊 OCEAN EYE COMPREHENSIVE RESULTS")
    print("🌊" + "="*70)
    
    print(f"\n📊 Performance Metrics:")
    print(f"   ⏱️ Total Time: {total_time:.1f} seconds")
    print(f"   🎯 Total Records: {total_matches}")
    print(f"   🚀 Processing Speed: {total_matches/total_time:.1f} records/sec")
    print(f"   ✅ Target Achievement: {'SUCCESS' if total_time < 60 else 'EXCEEDED'} (under 60s)")
    
    print(f"\n🧠 NLP Analysis Summary:")
    hazard_counts = {}
    severity_counts = {}
    
    for result in all_results:
        hazard_counts[result['hazard']] = hazard_counts.get(result['hazard'], 0) + 1
        severity_counts[result['severity']] = severity_counts.get(result['severity'], 0) + 1
    
    print("   🌪️ Hazard Types Detected:")
    for hazard, count in sorted(hazard_counts.items(), key=lambda x: x[1], reverse=True):
        print(f"      {hazard}: {count} occurrences")
    
    print("   ⚠️ Severity Levels:")
    for severity, count in sorted(severity_counts.items(), key=lambda x: x[1], reverse=True):
        print(f"      {severity}: {count} occurrences")
    
    # Save results to file
    output_dir = Path("outputs")
    output_dir.mkdir(exist_ok=True)
    
    output_file = output_dir / f"ocean_eye_demo_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    
    demo_output = {
        'timestamp': datetime.now().isoformat(),
        'performance': {
            'total_time_seconds': total_time,
            'total_records': total_matches,
            'processing_speed': total_matches/total_time,
            'under_60s_target': total_time < 60
        },
        'analysis': {
            'hazard_distribution': hazard_counts,
            'severity_distribution': severity_counts
        },
        'detailed_results': all_results,
        'data_sources': data_sources
    }
    
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(demo_output, f, indent=2, ensure_ascii=False, default=str)
    
    print(f"\n💾 Results saved to: {output_file}")
    
    print(f"\n🎉 Ocean Eye demonstration completed successfully!")
    print(f"🚀 System ready for deployment and real-time marine hazard detection!")
    
    return demo_output

if __name__ == "__main__":
    asyncio.run(run_comprehensive_demo())