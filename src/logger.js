const isProduction = true; // import.meta.env?.MODE === 'production' || process.env.NODE_ENV === 'production';
const searchParams = new URLSearchParams(window.location.search);
const isDebugMode = searchParams.has('debug');
  
const formatMessage = (level, message) => {
  const timestamp = new Date().toISOString();
  return `[${timestamp}] [${level.toUpperCase()}]: ${message}`;
};

export const logger = {
  info: (message, ...args) => {
    if (!isProduction || isDebugMode) {
      console.info(formatMessage('info', message), ...args);
    }
  },

  warn: (message, ...args) => {
    if (!isProduction || isDebugMode) {
      console.warn(formatMessage('warn', message), ...args);
    }
  },

  error: (message, ...args) => {
    console.error(formatMessage('error', message), ...args);
  },
};

export default logger;