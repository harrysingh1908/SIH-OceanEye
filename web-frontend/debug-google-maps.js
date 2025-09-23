// Google Maps API Key Tester
// Run this in browser console to test your API key

const API_KEY = 'AIzaSyAJIgfC0qDO1YjX-ZtmL4fp58NQBsEmZPg';

console.log('🧪 Testing Google Maps API Key...');

// Test 1: Basic API availability
const testUrl = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}`;
console.log('🔗 Test URL:', testUrl);

fetch(testUrl)
  .then(response => {
    console.log('✅ Response status:', response.status);
    console.log('✅ Response headers:', [...response.headers.entries()]);
    
    if (response.ok) {
      console.log('✅ API key appears to be working!');
    } else {
      console.error('❌ API key issue:', response.status, response.statusText);
    }
    
    return response.text();
  })
  .then(text => {
    console.log('📄 Response preview:', text.substring(0, 200) + '...');
    
    if (text.includes('Google Maps JavaScript API')) {
      console.log('✅ Google Maps script loaded successfully');
    } else if (text.includes('API key')) {
      console.error('❌ API key related error in response');
    } else if (text.includes('quota')) {
      console.error('❌ API quota exceeded');
    } else if (text.includes('billing')) {
      console.error('❌ Billing not enabled');
    }
  })
  .catch(error => {
    console.error('❌ Network error:', error);
  });

// Test 2: Check if Maps JavaScript API is enabled
console.log('💡 Common issues:');
console.log('1. API key not enabled for Maps JavaScript API');
console.log('2. Billing not enabled on Google Cloud project');
console.log('3. API key has domain restrictions');
console.log('4. API key quota exceeded');
console.log('5. Network firewall blocking Google APIs');

// Test 3: Domain restrictions check
console.log('🌐 Current domain:', window.location.hostname);
console.log('🌐 Current protocol:', window.location.protocol);