'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const WeatherContext = createContext();

export function WeatherProvider({ children }) {
    const [weather, setWeather] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchWeather = useCallback(async (force = false) => {
        // Check cache validity (30 minutes)
        const cached = localStorage.getItem('weather_cache');
        if (!force && cached) {
            const { data, timestamp } = JSON.parse(cached);
            const now = Date.now();
            if (now - timestamp < 30 * 60 * 1000) { // 30 minutes
                setWeather(data);
                setLoading(false);
                return data;
            }
        }

        setLoading(true);
        try {
            if (!('geolocation' in navigator)) {
                throw new Error('Geolocation not supported');
            }

            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject);
            });

            const { latitude, longitude } = position.coords;
            const res = await fetch(`/api/weather?lat=${latitude}&lon=${longitude}`);

            if (!res.ok) throw new Error('Failed to fetch weather');

            const data = await res.json();

            // Cache the result
            localStorage.setItem('weather_cache', JSON.stringify({
                data,
                timestamp: Date.now()
            }));

            setWeather(data);
            setError(null);
            return data;
        } catch (err) {
            console.error('Weather fetch error:', err);

            let errorMessage = 'Failed to fetch weather data';

            // Handle Geolocation errors specifically
            if (err.code) {
                switch (err.code) {
                    case 1: // PERMISSION_DENIED
                        errorMessage = 'Location permission denied. Please enable location services.';
                        break;
                    case 2: // POSITION_UNAVAILABLE
                        errorMessage = 'Location information is unavailable.';
                        break;
                    case 3: // TIMEOUT
                        errorMessage = 'Location request timed out.';
                        break;
                    default:
                        errorMessage = err.message || errorMessage;
                }
            } else if (err.message) {
                errorMessage = err.message;
            }

            setError(errorMessage);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    // Initial fetch on mount
    useEffect(() => {
        fetchWeather();
    }, [fetchWeather]);

    return (
        <WeatherContext.Provider value={{ weather, loading, error, fetchWeather }}>
            {children}
        </WeatherContext.Provider>
    );
}

export function useWeather() {
    const context = useContext(WeatherContext);
    if (!context) {
        throw new Error('useWeather must be used within a WeatherProvider');
    }
    return context;
}
