#!/usr/bin/env python3
"""
YouTube Crawler
Extracts comments and metadata from YouTube videos related to ocean hazards
"""

import asyncio
import json
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.models import RawDataRecord, DataSource
from utils.helpers import generate_id, clean_text, extract_location_keywords
from utils.logging_config import get_logger
from config.settings import settings

logger = get_logger("youtube_crawler")

class YouTubeCrawler:
    """Crawler for YouTube videos and comments related to ocean hazards"""
    
    def __init__(self):
        self.api_key = settings.YOUTUBE_API_KEY
        self.youtube = None
        self.search_terms = settings.SOURCES["youtube"]["search_terms"]
        
        if self.api_key:
            try:
                self.youtube = build('youtube', 'v3', developerKey=self.api_key)
                logger.info("YouTube API client initialized")
            except Exception as e:
                logger.error(f"Failed to initialize YouTube API: {str(e)}")
        else:
            logger.warning("YouTube API key not configured")
    
    def search_videos(self, query: str, max_results: int = 10) -> List[Dict[str, Any]]:
        """Search for videos related to ocean hazards"""
        if not self.youtube:
            logger.error("YouTube API not available")
            return []
        
        try:
            # Search for videos published in the last 7 days
            published_after = (datetime.now() - timedelta(days=7)).isoformat() + 'Z'
            
            search_response = self.youtube.search().list(
                q=query,
                part='id,snippet',
                maxResults=max_results,
                order='relevance',
                type='video',
                publishedAfter=published_after,
                regionCode='IN',  # Focus on Indian content
                relevanceLanguage='en'
            ).execute()
            
            videos = []
            for item in search_response.get('items', []):
                video_data = {
                    'video_id': item['id']['videoId'],
                    'title': item['snippet']['title'],
                    'description': item['snippet']['description'],
                    'channel_title': item['snippet']['channelTitle'],
                    'published_at': item['snippet']['publishedAt'],
                    'thumbnail': item['snippet']['thumbnails']['default']['url']
                }
                videos.append(video_data)
            
            logger.info(f"Found {len(videos)} videos for query: {query}")
            return videos
            
        except HttpError as e:
            logger.error(f"YouTube API error for query '{query}': {str(e)}")
            return []
        except Exception as e:
            logger.error(f"Error searching YouTube for '{query}': {str(e)}")
            return []
    
    def get_video_comments(self, video_id: str, max_results: int = 20) -> List[Dict[str, Any]]:
        """Get comments from a specific video"""
        if not self.youtube:
            return []
        
        try:
            comments_response = self.youtube.commentThreads().list(
                videoId=video_id,
                part='snippet',
                maxResults=max_results,
                order='relevance'
            ).execute()
            
            comments = []
            for item in comments_response.get('items', []):
                comment_data = {
                    'comment_id': item['id'],
                    'text': item['snippet']['topLevelComment']['snippet']['textDisplay'],
                    'author': item['snippet']['topLevelComment']['snippet']['authorDisplayName'],
                    'published_at': item['snippet']['topLevelComment']['snippet']['publishedAt'],
                    'like_count': item['snippet']['topLevelComment']['snippet']['likeCount']
                }
                comments.append(comment_data)
            
            return comments
            
        except HttpError as e:
            # Comments might be disabled
            logger.warning(f"Could not get comments for video {video_id}: {str(e)}")
            return []
        except Exception as e:
            logger.error(f"Error getting comments for video {video_id}: {str(e)}")
            return []
    
    def get_video_details(self, video_id: str) -> Dict[str, Any]:
        """Get detailed information about a video"""
        if not self.youtube:
            return {}
        
        try:
            video_response = self.youtube.videos().list(
                id=video_id,
                part='snippet,statistics,contentDetails'
            ).execute()
            
            if video_response['items']:
                item = video_response['items'][0]
                return {
                    'view_count': item['statistics'].get('viewCount', 0),
                    'like_count': item['statistics'].get('likeCount', 0),
                    'comment_count': item['statistics'].get('commentCount', 0),
                    'duration': item['contentDetails']['duration'],
                    'tags': item['snippet'].get('tags', [])
                }
            
        except Exception as e:
            logger.error(f"Error getting video details for {video_id}: {str(e)}")
        
        return {}
    
    def _create_video_record(self, video: Dict[str, Any], details: Dict[str, Any]) -> RawDataRecord:
        """Create a data record from video metadata"""
        title = video['title']
        description = video['description']
        
        # Combine title and description
        content = f"{title}. {description}"
        
        metadata = {
            'video_id': video['video_id'],
            'channel_title': video['channel_title'],
            'published_at': video['published_at'],
            'view_count': details.get('view_count', 0),
            'like_count': details.get('like_count', 0),
            'comment_count': details.get('comment_count', 0),
            'tags': details.get('tags', []),
            'locations': extract_location_keywords(content),
            'content_type': 'video_metadata'
        }
        
        return RawDataRecord(
            id=generate_id("youtube_video", video['video_id']),
            source=DataSource.YOUTUBE,
            url=f"https://youtube.com/watch?v={video['video_id']}",
            title=title,
            content=clean_text(content),
            timestamp=datetime.now(),
            metadata=metadata
        )
    
    def _create_comment_record(self, comment: Dict[str, Any], video: Dict[str, Any]) -> RawDataRecord:
        """Create a data record from comment"""
        content = comment['text']
        
        metadata = {
            'comment_id': comment['comment_id'],
            'video_id': video['video_id'],
            'video_title': video['title'],
            'author': comment['author'],
            'published_at': comment['published_at'],
            'like_count': comment['like_count'],
            'locations': extract_location_keywords(content),
            'content_type': 'comment'
        }
        
        return RawDataRecord(
            id=generate_id("youtube_comment", comment['comment_id']),
            source=DataSource.YOUTUBE,
            url=f"https://youtube.com/watch?v={video['video_id']}",
            title=f"Comment on: {video['title'][:50]}...",
            content=clean_text(content),
            timestamp=datetime.now(),
            metadata=metadata
        )
    
    def _filter_relevant_content(self, content: str) -> bool:
        """Filter content to keep only hazard-related items"""
        content_lower = content.lower()
        
        # Ocean hazard keywords
        hazard_keywords = [
            'tsunami', 'cyclone', 'storm', 'flood', 'wave', 'surge',
            'earthquake', 'warning', 'alert', 'emergency', 'disaster',
            'evacuation', 'coastal', 'sea', 'ocean', 'monsoon', 'rain'
        ]
        
        # Location keywords for India
        location_keywords = [
            'india', 'indian', 'coast', 'kerala', 'tamil nadu', 'andhra',
            'odisha', 'bengal', 'mumbai', 'chennai', 'kolkata', 'kochi'
        ]
        
        has_hazard = any(keyword in content_lower for keyword in hazard_keywords)
        has_location = any(keyword in content_lower for keyword in location_keywords)
        
        return has_hazard and (has_location or len(content) > 50)
    
    async def crawl(self) -> List[RawDataRecord]:
        """Main crawl method"""
        if not self.youtube:
            logger.warning("YouTube API not available - skipping YouTube data collection")
            return []
        
        logger.info("Starting YouTube crawl")
        all_records = []
        
        # Search for videos using different search terms
        for search_term in self.search_terms:
            try:
                videos = self.search_videos(search_term, max_results=5)
                
                for video in videos:
                    # Get video details
                    details = self.get_video_details(video['video_id'])
                    
                    # Create video record if relevant
                    video_content = f"{video['title']} {video['description']}"
                    if self._filter_relevant_content(video_content):
                        video_record = self._create_video_record(video, details)
                        all_records.append(video_record)
                    
                    # Get comments
                    comments = self.get_video_comments(video['video_id'], max_results=10)
                    
                    for comment in comments:
                        if self._filter_relevant_content(comment['text']):
                            comment_record = self._create_comment_record(comment, video)
                            all_records.append(comment_record)
                
                # Add small delay to respect API limits
                await asyncio.sleep(1)
                
            except Exception as e:
                logger.error(f"Error processing search term '{search_term}': {str(e)}")
                continue
        
        logger.info(f"YouTube crawl completed: {len(all_records)} records extracted")
        return all_records
    
    def save_data(self, records: List[RawDataRecord], filename: Optional[str] = None) -> str:
        """Save crawled data to file"""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"youtube_data_{timestamp}.json"
        
        filepath = settings.DATA_DIR / filename
        
        data = {
            "source": "youtube",
            "crawled_at": datetime.now().isoformat(),
            "records_count": len(records),
            "api_available": self.youtube is not None,
            "records": [record.dict() for record in records]
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False, default=str)
        
        logger.info(f"Saved {len(records)} YouTube records to {filepath}")
        return str(filepath)

async def main():
    """Standalone execution for testing"""
    crawler = YouTubeCrawler()
    records = await crawler.crawl()
    
    if records:
        filepath = crawler.save_data(records)
        print(f"Crawled {len(records)} records from YouTube")
        print(f"Data saved to: {filepath}")
    else:
        print("No data extracted from YouTube")

if __name__ == "__main__":
    asyncio.run(main())