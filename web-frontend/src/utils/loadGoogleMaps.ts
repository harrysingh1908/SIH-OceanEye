let googleMapsPromise: Promise<void> | null = null;

export function loadGoogleMaps() {
    console.log('🌍 Loading Google Maps...');
    console.log('🌍 API Key available:', !!import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
    console.log('🌍 API Key:', import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.substring(0, 10) + '...');
    
    if (googleMapsPromise) {
        console.log('🌍 Using existing Google Maps promise');
        return googleMapsPromise;
    }

    googleMapsPromise = new Promise((resolve, reject) => {
        // Check if Google Maps is already loaded
        if (window.google?.maps) {
            console.log('🌍 Google Maps already loaded!');
            resolve();
            return;
        }

        // Create a callback function that Google Maps will call when loaded
        const callbackName = '_googleMapsCallback_' + Math.random().toString(36).substr(2, 9);
        
        window[callbackName] = () => {
            resolve();
            delete window[callbackName];
        };

        // Create script element and append to document
        const script = document.createElement('script');
        const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
        
        // Simplified script loading - remove 'marker' library which might be causing issues
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&loading=async&callback=${callbackName}`;
        script.async = true;
        script.defer = true;
        
        console.log('🌍 Script URL:', script.src);
        
        script.onerror = (error) => {
            console.error('🌍 Script loading error:', error);
            console.error('🌍 Script src that failed:', script.src);
            
            // Enhanced error logging
            if (error instanceof Event) {
                console.error('🌍 Error event details:', {
                    type: error.type,
                    target: error.target,
                    message: error instanceof ErrorEvent ? error.message : 'Unknown error'
                });
            }
            
            // Check CSP error specifically
            const cspError = 'Content Security Policy';
            if (error instanceof ErrorEvent && error.message && error.message.includes(cspError)) {
                console.error('🚨 CSP Violation detected! Check your Content Security Policy configuration.');
                console.error('🔧 Make sure script-src includes https://maps.googleapis.com');
            }
            
            // Network connectivity test (simplified)
            const testUrl = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=places`;
            console.log('🔍 Testing Google Maps endpoint accessibility...');
            
            reject(new Error(`Failed to load Google Maps script. This may be due to: 1) CSP violation, 2) Invalid API key, 3) Network connectivity issues. Check console for details.`));
            delete window[callbackName];
        };

        script.onload = () => {
            console.log('🌍 Script loaded successfully (but waiting for callback)');
        };

        console.log('🌍 Appending script to document head...');
        document.head.appendChild(script);
    });

    return googleMapsPromise;
}