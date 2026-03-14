# Standalone Crash Game container
FROM nginx:alpine

# Copy game files
COPY index.html /usr/share/nginx/html/
COPY game.js /usr/share/nginx/html/
COPY styles.css /usr/share/nginx/html/
COPY sounds/ /usr/share/nginx/html/sounds/

# Copy shared libraries
COPY shared/gdk-client.js /usr/share/nginx/html/shared/gdk-client.js
COPY shared/asset-registry.js /usr/share/nginx/html/shared/asset-registry.js

# Custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO /dev/null http://localhost/ || exit 1
