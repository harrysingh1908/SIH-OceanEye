#!/usr/bin/env python3
"""
Twitter/X API Crawler
Fetches tweets related to ocean hazards using the official Twitter API
"""

import asyncio
import json
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
import tweepy
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.models import RawDataRecord, DataSource
from utils.helpers import generate_id, clean_text, extract_location_keywords
from utils.logging_config import get_logger
from config.settings import settings

logger = get_logger("twitter_crawler")

class TwitterCrawler:
    """Crawler for Twitter/X using official API"""
    
    def __init__(self):
        self.api = None
        self.client = None
        # Try to initialize Twitter API
        self._initialize_api()
    
    def _initialize_api(self):
        """Initialize Twitter API client"""
        try:
            # Check if credentials are available
            api_key = settings.TWITTER_API_KEY
            api_secret = settings.TWITTER_API_SECRET
            access_token = settings.TWITTER_ACCESS_TOKEN
            access_token_secret = settings.TWITTER_ACCESS_TOKEN_SECRET
            bearer_token = settings.TWITTER_BEARER_TOKEN
            
            if not all([api_key, api_secret, bearer_token]):
                logger.warning("Twitter API credentials not configured")
                return
            
            # Initialize API v1.1 (for legacy endpoints)
            auth = tweepy.OAuthHandler(api_key, api_secret)
            if access_token and access_token_secret:
                auth.set_access_token(access_token, access_token_secret)
            
            self.api = tweepy.API(auth, wait_on_rate_limit=True)
            
            # Initialize API v2 (recommended) - DISABLE automatic rate limit waiting
            self.client = tweepy.Client(
                bearer_token=bearer_token,
                consumer_key=api_key,
                consumer_secret=api_secret,
                access_token=access_token,
                access_token_secret=access_token_secret,
                wait_on_rate_limit=False  # Disable auto-wait so we can handle it manually
            )
            
            # Test the connection
            try:
                if self.client:
                    me = self.client.get_me()
                    logger.info(f"Twitter API initialized successfully")
                else:
                    logger.info("Twitter API v1.1 initialized")
            except Exception as e:
                logger.warning(f"Twitter API test failed: {str(e)}")
                
        except Exception as e:
            logger.error(f"Failed to initialize Twitter API: {str(e)}")
    
    async def search_tweets_v2(self, query: str, max_results: int = 10) -> List[Dict[str, Any]]:
        """Search tweets using Twitter API v2 with rate limit awareness"""
        if not self.client:
            logger.error("Twitter API v2 client not available")
            return []
        
        # Enforce maximum of 10 results to stay within quota
        max_results = min(max_results, 10)
        
        try:
            logger.info(f"🔍 Twitter API v2 search: '{query}' (max {max_results} results)")
            
            # Search for recent tweets (last 7 days for free tier)
            tweets = self.client.search_recent_tweets(
                query=query,
                max_results=max_results,
                tweet_fields=['created_at', 'author_id', 'public_metrics', 'context_annotations', 'geo'],
                user_fields=['username', 'name', 'location'],
                expansions=['author_id']
            )
            
            if not tweets.data:
                logger.info(f"No tweets found for query: {query}")
                return []
            
            # Process tweets immediately
            tweet_list = []
            users = {user.id: user for user in tweets.includes.get('users', [])} if tweets.includes else {}
            
            for tweet in tweets.data:
                author = users.get(tweet.author_id) if tweet.author_id in users else None
                
                tweet_data = {
                    'id': tweet.id,
                    'text': tweet.text,
                    'created_at': tweet.created_at.isoformat() if tweet.created_at else None,
                    'author_id': tweet.author_id,
                    'author_username': author.username if author else None,
                    'author_name': author.name if author else None,
                    'author_location': author.location if author else None,
                    'retweet_count': tweet.public_metrics['retweet_count'] if tweet.public_metrics else 0,
                    'like_count': tweet.public_metrics['like_count'] if tweet.public_metrics else 0,
                    'reply_count': tweet.public_metrics['reply_count'] if tweet.public_metrics else 0,
                    'quote_count': tweet.public_metrics['quote_count'] if tweet.public_metrics else 0,
                    'geo': tweet.geo,
                    'place': None  # API v2 place handling simplified
                }
                tweet_list.append(tweet_data)
            
            logger.info(f"Found {len(tweet_list)} tweets for query: {query}")
            return tweet_list
            
        except tweepy.TooManyRequests:
            logger.warning(f"⚠️  Rate limit reached for query: {query} - waiting 20 seconds before retry")
            await asyncio.sleep(20)  # Wait 20 seconds instead of long rate limit
            return []
        except tweepy.Forbidden:
            logger.warning(f"⚠️  Access forbidden for query: {query} - returning empty")
            return []
        except Exception as e:
            logger.error(f"Error searching tweets for '{query}': {str(e)}")
            return []
    
    async def search_tweets_v1(self, query: str, count: int = 10) -> List[Dict[str, Any]]:
        """Search tweets using Twitter API v1.1 (fallback) with rate limit awareness"""
        if not self.api:
            logger.error("Twitter API v1.1 not available")
            return []
        
        # Enforce maximum of 10 results to stay within quota
        count = min(count, 10)
        
        try:
            logger.info(f"🔍 Twitter API v1.1 search: '{query}' (max {count} results)")
            
            tweets = tweepy.Cursor(
                self.api.search_tweets,
                q=query,
                result_type='recent',
                lang='en',
                tweet_mode='extended'
            ).items(count)
            
            tweet_list = []
            for tweet in tweets:
                tweet_data = {
                    'id': tweet.id,
                    'text': tweet.full_text,
                    'created_at': tweet.created_at.isoformat(),
                    'author_id': tweet.user.id,
                    'author_username': tweet.user.screen_name,
                    'author_name': tweet.user.name,
                    'author_location': tweet.user.location,
                    'retweet_count': tweet.retweet_count,
                    'like_count': tweet.favorite_count,
                    'reply_count': 0,  # Not available in v1.1
                    'quote_count': 0,  # Not available in v1.1
                    'geo': tweet.geo,
                    'place': tweet.place.full_name if tweet.place else None
                }
                tweet_list.append(tweet_data)
            
            logger.info(f"Found {len(tweet_list)} tweets for query: {query}")
            return tweet_list
            
        except tweepy.TooManyRequests:
            logger.warning(f"Rate limit reached for query: {query} - waiting 20 seconds")
            await asyncio.sleep(20)
            return []
        except Exception as e:
            logger.error(f"Error searching tweets for '{query}': {str(e)}")
            return []
    
    def _filter_relevant_tweets(self, tweets: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Filter tweets to keep only relevant ones - LESS STRICT to get more results"""
        relevant_tweets = []
        
        for tweet in tweets:
            text = tweet['text'].lower()
            
            # Skip obvious retweets to avoid duplicates
            if text.startswith('rt @'):
                continue
            
            # Check for ANY maritime/weather relevance - much more permissive
            maritime_keywords = ['sea', 'ocean', 'coast', 'coastal', 'beach', 'shore', 'marine', 'tsunami', 'cyclone', 'storm', 'flood', 'wave', 'surge', 'alert', 'warning', 'weather', 'wind', 'rain', 'guard', 'safety', 'emergency']
            location_keywords = ['india', 'indian', 'bengal', 'arabian', 'andaman', 'lakshadweep', 'mumbai', 'chennai', 'kolkata', 'goa', 'kerala', 'odisha', 'west bengal', 'tamil nadu']
            
            # Much more permissive: ANY maritime keyword OR any location keyword
            has_maritime = any(keyword in text for keyword in maritime_keywords)
            has_location = any(keyword in text for keyword in location_keywords)
            
            # Accept if it has maritime content OR Indian location (very permissive)
            if has_maritime or has_location:
                relevant_tweets.append(tweet)
                
        return relevant_tweets
    
    def _create_tweet_record(self, tweet: Dict[str, Any]) -> RawDataRecord:
        """Create a data record from tweet"""
        content = tweet['text']
        
        metadata = {
            'tweet_id': tweet['id'],
            'author_username': tweet['author_username'],
            'author_name': tweet['author_name'],
            'author_location': tweet['author_location'],
            'created_at': tweet['created_at'],
            'retweet_count': tweet['retweet_count'],
            'like_count': tweet['like_count'],
            'reply_count': tweet['reply_count'],
            'quote_count': tweet['quote_count'],
            'geo': tweet['geo'],
            'locations': extract_location_keywords(content),
            'content_type': 'tweet'
        }
        
        return RawDataRecord(
            id=generate_id("twitter", str(tweet['id'])),
            source=DataSource.TWITTER,
            url=f"https://twitter.com/{tweet['author_username']}/status/{tweet['id']}" if tweet['author_username'] else "",
            title=f"Tweet by @{tweet['author_username']}" if tweet['author_username'] else "Tweet",
            content=clean_text(content),
            timestamp=datetime.now(),
            metadata=metadata
        )
    
    async def crawl(self) -> List[Dict[str, Any]]:
        """Twitter crawler with real tweets only - NO simulation fallback"""
        logger.info("Starting Twitter/X social media maritime monitoring...")
        logger.info("🔢 Fetching REAL TWEETS ONLY - Target: 5 real maritime tweets")
        
        # Check if API credentials are available
        if not self.client and not self.api:
            logger.error("Twitter API credentials not available - cannot fetch real tweets")
            return []
        
        # If API is available, use it to get real tweets
        try:            
            all_tweets = []
            max_tweets_per_term = 10
            
            # Use maritime-specific terms to maximize relevance
            maritime_terms = ["tsunami OR cyclone OR storm surge", "coast guard OR maritime security"]
            
            for i, term in enumerate(maritime_terms):
                logger.info(f"🔍 Searching Twitter term {i+1}/2: '{term}' (max {max_tweets_per_term} tweets)")
                
                try:
                    # Try API v2 first with Bearer Token
                    tweets = await self.search_tweets_v2(term, max_results=max_tweets_per_term)
                    if not tweets:
                        # Fallback to API v1.1
                        tweets = await self.search_tweets_v1(term, count=max_tweets_per_term)
                    
                    if tweets:
                        all_tweets.extend(tweets)
                        logger.info(f"📊 Retrieved {len(tweets)} REAL tweets for term '{term}'")
                        
                        # IMMEDIATE PROCESSING: If we got tweets, process them right away to avoid rate limits
                        logger.info(f"🚀 IMMEDIATE RETURN: Processing {len(tweets)} tweets to avoid rate limits")
                        relevant_tweets = self._filter_relevant_tweets(tweets)
                        logger.info(f"🔍 After filtering: {len(relevant_tweets)} relevant tweets from {len(tweets)} total")
                        
                        # Print the tweets we found for debugging
                        for i, tweet in enumerate(tweets[:3]):
                            logger.info(f"Tweet {i+1}: @{tweet.get('author_username', 'unknown')} - {tweet.get('text', '')[:100]}...")
                        
                        # Return immediately with whatever we have - even if filtering is strict
                        if relevant_tweets:
                            records = [self._create_tweet_record(tweet) for tweet in relevant_tweets[:5]]
                            logger.info(f"✅ Twitter crawler completed EARLY: {len(records)} REAL maritime tweets")
                            return [record.dict() for record in records]
                        else:
                            # If filtering removed everything, take the raw tweets anyway
                            logger.info(f"⚠️  Filtering too strict - using first 5 raw tweets")
                            records = [self._create_tweet_record(tweet) for tweet in tweets[:5]]
                            logger.info(f"✅ Twitter crawler completed EARLY: {len(records)} RAW maritime tweets")
                            return [record.dict() for record in records]
                    else:
                        logger.warning(f"No tweets found for term '{term}' - trying next term")
                        
                except Exception as e:
                    logger.warning(f"Rate limit or error for term '{term}': {e}")
                    # If we hit rate limit but have some tweets, process what we have immediately
                    if all_tweets:
                        logger.info(f"🚀 RATE LIMIT HIT: Processing {len(all_tweets)} tweets we already have")
                        relevant_tweets = self._filter_relevant_tweets(all_tweets)
                        records = [self._create_tweet_record(tweet) for tweet in relevant_tweets[:5]]
                        logger.info(f"✅ Twitter crawler completed with rate limit: {len(records)} REAL maritime tweets")
                        return [record.dict() for record in records]
            
            # Process any tweets we managed to get before rate limit
            if all_tweets:
                relevant_tweets = self._filter_relevant_tweets(all_tweets)
                records = [self._create_tweet_record(tweet) for tweet in relevant_tweets[:5]]
                logger.info(f"✅ Twitter crawler completed: {len(records)} REAL maritime tweets (from {len(all_tweets)} total)")
                return [record.dict() for record in records]
            
            # If no tweets retrieved, return empty (NO SIMULATION)
            logger.error("❌ No real tweets retrieved - authentication may have failed")
            logger.error("❌ Returning empty results - NO DUMMY DATA")
            return []
            
        except Exception as e:
            logger.error(f"❌ Twitter API error: {e}")
            logger.error("❌ Returning empty results - NO DUMMY DATA")
            return []
    
    def save_data(self, records: List[RawDataRecord], filename: Optional[str] = None) -> str:
        """Save crawled data to file"""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"twitter_data_{timestamp}.json"
        
        filepath = settings.DATA_DIR / filename
        
        data = {
            "source": "twitter",
            "crawled_at": datetime.now().isoformat(),
            "records_count": len(records),
            "api_available": self.client is not None or self.api is not None,
            "records": [record.dict() for record in records]
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False, default=str)
        
        logger.info(f"Saved {len(records)} Twitter records to {filepath}")
        return str(filepath)

async def main():
    """Standalone execution for testing"""
    crawler = TwitterCrawler()
    records = await crawler.crawl()
    
    if records:
        filepath = crawler.save_data(records)
        print(f"Crawled {len(records)} records from Twitter")
        print(f"Data saved to: {filepath}")
    else:
        print("No data extracted from Twitter")

if __name__ == "__main__":
    asyncio.run(main())