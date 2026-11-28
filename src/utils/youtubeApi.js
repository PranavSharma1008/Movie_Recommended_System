let ytApiPromise = null;

/**
 * Loads the YouTube IFrame Player API script once and resolves with window.YT.
 */
export const loadYouTubeIframeApi = () => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      ytApiPromise = null;
      reject(new Error('YouTube Player API load timeout'));
    }, 7000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeoutId);
      if (typeof prevReady === 'function') prevReady();
      resolve(window.YT);
    };

    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        clearTimeout(timeoutId);
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube Player API'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
};
