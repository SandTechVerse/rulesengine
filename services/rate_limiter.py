import time
from collections import defaultdict
from threading import Lock

class RateLimiter:
    """
    Token bucket rate limiter for API requests.
    Tracks requests per API key and enforces rate limits.
    """
    
    def __init__(self):
        # Storage: key_id -> {'tokens': float, 'last_update': float, 'initialized': bool}
        self._buckets = {}
        self._lock = Lock()
    
    def check_rate_limit(self, key_id, rate_limit, burst_limit):
        """
        Check if request is allowed under rate limits.
        
        Args:
            key_id: API key ID
            rate_limit: Requests per minute
            burst_limit: Maximum burst size
            
        Returns:
            tuple: (allowed: bool, remaining: int, reset_time: int, retry_after: int)
        """
        with self._lock:
            now = time.time()
            
            # Initialize bucket on first use with full tokens
            if key_id not in self._buckets:
                self._buckets[key_id] = {
                    'tokens': burst_limit,
                    'last_update': now
                }
            
            bucket = self._buckets[key_id]
            
            # Calculate time elapsed since last update
            time_elapsed = now - bucket['last_update']
            
            # Refill tokens based on rate (tokens per second)
            tokens_per_second = rate_limit / 60.0
            bucket['tokens'] = min(
                burst_limit,
                bucket['tokens'] + (time_elapsed * tokens_per_second)
            )
            bucket['last_update'] = now
            
            # Check if we have at least 1 token
            if bucket['tokens'] >= 1:
                bucket['tokens'] -= 1
                remaining = int(bucket['tokens'])
                
                # Calculate reset time (when bucket will be full)
                seconds_to_full = (burst_limit - bucket['tokens']) / tokens_per_second
                reset_time = int(now + seconds_to_full)
                
                return True, remaining, reset_time, 0
            else:
                # Not enough tokens, calculate retry time
                tokens_needed = 1 - bucket['tokens']
                retry_after = int(tokens_needed / tokens_per_second) + 1
                reset_time = int(now + retry_after)
                
                return False, 0, reset_time, retry_after

# Global rate limiter instance
rate_limiter = RateLimiter()

