FROM nginx:1.27-alpine

COPY space-science/upload/ /usr/share/nginx/html/

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
