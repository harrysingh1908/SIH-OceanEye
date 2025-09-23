#!/usr/bin/env python3
"""
Browser Configuration Utilities for Ocean Eye Crawlers
Configures browsers to use system Chrome instead of Playwright's Chromium
"""

from crawl4ai.async_configs import BrowserConfig

def get_chrome_config(headless: bool = True, verbose: bool = False) -> BrowserConfig:
    """Get browser configuration using system Chrome"""
    return BrowserConfig(
        headless=headless,
        browser_type="chromium",
        chrome_channel="chrome",  # Use system Chrome
        viewport_width=1920,
        viewport_height=1080,
        ignore_https_errors=True,
        enable_stealth=False,  # Disable stealth to avoid dependencies
        user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        verbose=verbose
    )

def get_chrome_crawler_kwargs(**kwargs):
    """Get AsyncWebCrawler kwargs with Chrome configuration"""
    config = get_chrome_config(verbose=kwargs.get('verbose', False))
    return {
        'config': config,
        'verbose': kwargs.get('verbose', False)
    }