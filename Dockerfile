
FROM nginx:1.27-alpine

# Copy existing Space Science website
COPY space-science/upload/ /usr/share/nginx/html/

# Configure Nginx reverse proxy
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
